import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import puppeteer from 'puppeteer-core'
import { createServer } from 'vite'

const output = path.resolve('artifacts/glass/control-panel')
await fs.mkdir(output, { recursive: true })
let server, browser
const errors = []
try {
  server = await createServer({
    logLevel: 'error',
    cacheDir: 'node_modules/.tmp/panel-ui-cache',
    server: { host: '127.0.0.1', port: 5201, strictPort: true, open: false },
  })
  await server.listen()
  browser = await puppeteer.launch({
    executablePath:
      process.env.CHROME_PATH ||
      (process.platform === 'win32'
        ? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
        : '/usr/bin/google-chrome'),
    headless: true,
    args: ['--no-sandbox', '--disable-extensions'],
  })
  const page = await browser.newPage()
  page.on('pageerror', (error) => errors.push(error.message))
  await page.setViewport({ width: 1440, height: 1000 })
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  await page.goto('http://127.0.0.1:5201/tests/fixtures/control-panel.html', {
    waitUntil: 'networkidle0',
  })
  await page.waitForSelector('.panel-data tbody tr')
  await page.click('.os-window__btn[aria-label="最大化"]')
  await page.waitForSelector('.os-window--maximized')
  await page.waitForFunction(() =>
    [...document.querySelectorAll('.panel-navigation img, .panel-account__avatar')].every(
      (img) => img.complete && img.naturalWidth > 0,
    ),
  )
  const icons = await page.$$eval('.panel-navigation button img', (images) =>
    images.map((img) => img.getAttribute('src')),
  )
  assert.equal(icons.length, 9)
  assert.ok(icons.every((src) => src.includes('/assets/controlPanel/')))
  const avatar = '.panel-account__avatar'
  const fallbackAvatar = await page.evaluate(
    async () => (await import('/src/assets/icons/user.svg')).default,
  )
  assert.ok(await page.$eval(avatar, (el) => el.src.includes('/controlPanel/user.png')))
  for (const value of ['data:image/png;base64,broken', '', '/src/assets/controlPanel/about.png']) {
    await page.evaluate(async (value) => {
      const { useUserInfoStore } = await import('/src/stores/userInfo.ts')
      useUserInfoStore().data.user.avatar = value
    }, value)
    await page.waitForFunction(
      (selector, fallback) => {
        const img = document.querySelector(selector)
        return (
          img.complete &&
          img.naturalWidth > 0 &&
          (fallback ? img.src === fallback : img.src.includes('/controlPanel/about.png'))
        )
      },
      {},
      avatar,
      !value || value.includes('broken') ? fallbackAvatar : '',
    )
  }
  await page.evaluate(async () => {
    const { useUserInfoStore } = await import('/src/stores/userInfo.ts')
    useUserInfoStore().data.user.avatar = '/src/assets/controlPanel/user.png'
  })
  const modules = [
    ['users', '用户管理', '.users'],
    ['system', '系统监控', '.system-monitor'],
    ['books', '图书管理', '.content-manager'],
    ['music', '音乐管理', '.content-manager'],
    ['gallery/albums', '图集管理', '.content-manager'],
    ['gallery/media', '媒体管理', '.content-manager'],
    ['about', '关于页面', '.about-editor-form'],
    ['navigation/categories', '导航分类', '.content-manager'],
    ['navigation/sites', '网站管理', '.content-manager'],
  ]
  const selectModule = async (name) => {
    await page.evaluate(
      (name) =>
        [...document.querySelectorAll('.panel-navigation button')]
          .find((button) => button.textContent.trim() === name)
          .click(),
      name,
    )
  }
  for (const theme of ['light', 'dark']) {
    await page.evaluate(async (theme) => {
      document.documentElement.dataset.theme = theme
      const { publicStore } = await import('/src/stores/public.ts')
      publicStore().switchTheme(theme)
    }, theme)
    for (const [id, name, selector] of modules) {
      await selectModule(name)
      await page.waitForSelector(selector)
      if (id === 'about') await page.waitForSelector('.about-editor input')
      else if (id === 'system')
        await page.waitForFunction(() =>
          document.querySelector('.metric-card strong')?.textContent.includes('24.5'),
        )
      else await page.waitForSelector('.panel-data tbody tr')
      assert.equal(
        await page.$eval('.panel-main', (el) => el.scrollWidth <= el.clientWidth + 1),
        true,
        name + ' horizontal overflow',
      )
      await page.screenshot({
        path: path.join(output, id.replaceAll('/', '-') + '-' + theme + '-1440.png'),
      })
    }
  }
  await selectModule('用户管理')
  await page.waitForSelector('.users tbody tr')
  await page.click('.users__header button')
  await page.waitForSelector('dialog[open]')
  await page.click('.dialog-close')
  assert.equal(await page.$('dialog[open]'), null)
  for (const width of [768, 375]) {
    await page.setViewport({ width, height: 900 })
    await page.waitForFunction(
      () => document.querySelector('.panel-shell').clientWidth <= innerWidth,
    )
    for (const [id, name, selector] of modules) {
      await page.select('.panel-mobile-nav select', id)
      await page.waitForSelector(selector)
      if (id === 'about') await page.waitForSelector('.about-editor input')
      else if (id !== 'system') await page.waitForSelector('.panel-data tbody tr')
      assert.equal(
        await page.$eval('.panel-main', (el) => el.scrollWidth <= el.clientWidth + 1),
        true,
        name + ' mobile overflow ' + width,
      )
      const scroll = await page.$eval('.panel-main > :last-child', (el) => {
        el.scrollTop = el.scrollHeight
        const okay = el.scrollHeight <= el.clientHeight || el.scrollTop > 0
        el.scrollTop = 0
        return okay
      })
      assert.ok(scroll, name + ' scroll inaccessible')
      await page.screenshot({
        path: path.join(output, id.replaceAll('/', '-') + '-dark-' + width + '.png'),
      })
    }
  }
  await page.setViewport({ width: 960, height: 720 })
  for (const [label, selector] of [
    ['空数据', '.users__empty[role="status"]'],
    ['加载失败', '.users__empty[role="alert"]'],
    ['加载中', '.app-skeleton'],
  ]) {
    await page.evaluate(
      (label) =>
        [...document.querySelectorAll('.fixture-controls button')]
          .find((el) => el.textContent === label)
          .click(),
      label,
    )
    await page.waitForSelector(selector)
  }
  assert.deepEqual(errors, [])
  console.log(
    'Control panel UI passed: nine resource icons and modules, actual/missing/broken/changed avatar, light/dark, mobile navigation, scrolling, dialogs and empty/error/loading states.',
  )
  console.log('Screenshots: ' + output)
} finally {
  await browser?.close()
  await server?.close()
}

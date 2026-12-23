import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'
import puppeteer from 'puppeteer-core'
import { createServer } from 'vite'

const output = path.resolve('artifacts/glass/settings')
await fs.mkdir(output, { recursive: true })
let server, browser
const errors = []
try {
  server = await createServer({
    logLevel: 'error',
    cacheDir: 'node_modules/.tmp/settings-ui-cache',
    server: { host: '127.0.0.1', port: 5202, strictPort: true, open: false },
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
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  const selectMenu = async (name) =>
    page.evaluate(
      (name) =>
        [...document.querySelectorAll('.window-sidebar__item')]
          .find((el) => el.textContent.trim() === name)
          .click(),
      name,
    )
  const fits = async (label) => {
    const overflow = await page.$$eval(
      '.settings-window .os-window__content, .setting-content, .account-form, .index-personalozation__view',
      (nodes) =>
        nodes.filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.className),
    )
    assert.deepEqual(overflow, [], label + ' horizontal overflow')
    assert.ok(
      await page.$eval('.setting-content', (el) => {
        el.scrollTop = el.scrollHeight
        const okay = el.scrollHeight <= el.clientHeight || el.scrollTop > 0
        el.scrollTop = 0
        return okay
      }),
      label + ' scroll',
    )
  }
  const setAvatar = async (width, height) => {
    await page.evaluate(
      async ({ width, height }) => {
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        ctx.fillStyle = '#dde7ff'
        ctx.fillRect(0, 0, width, height)
        const unit = Math.min(width, height) / 3
        for (const [color, x, y] of [
          ['#ff0000', 0, 0],
          ['#00ff00', width - unit, 0],
          ['#0000ff', 0, height - unit],
          ['#ff00ff', width - unit, height - unit],
        ]) {
          ctx.fillStyle = color
          ctx.fillRect(x, y, unit, unit)
        }
        const { useUserInfoStore } = await import('/src/stores/userInfo.ts')
        useUserInfoStore().data.user.avatar = canvas.toDataURL()
      },
      { width, height },
    )
    await page.waitForFunction(
      (width, height) =>
        [
          ...document.querySelectorAll(
            '.setting-account__avatar img, .account-profile__avatar img',
          ),
        ].every(
          (img) => img.complete && img.naturalWidth === width && img.naturalHeight === height,
        ),
      {},
      width,
      height,
    )
  }
  const verifyAvatar = async (selector) => {
    const style = await page.$eval(selector, (img) => ({
      fit: getComputedStyle(img).objectFit,
      radius: getComputedStyle(img).borderRadius,
      parentOverflow: getComputedStyle(img.parentElement).overflow,
    }))
    assert.equal(style.fit, 'contain')
    assert.equal(style.radius, '0px')
    assert.notEqual(style.parentOverflow, 'hidden')
    const element = await page.$(selector)
    const { data, info } = await sharp(await element.screenshot())
      .raw()
      .toBuffer({ resolveWithObject: true })
    const colors = new Set()
    for (let i = 0; i < data.length; i += info.channels) {
      const [r, g, b] = data.subarray(i, i + 3)
      if (r > 220 && g < 35 && b < 35) colors.add('red')
      if (r < 35 && g > 220 && b < 35) colors.add('green')
      if (r < 35 && g < 35 && b > 220) colors.add('blue')
      if (r > 220 && g < 35 && b > 220) colors.add('magenta')
    }
    assert.equal(colors.size, 4, selector + ': all four image corners remain visible')
  }
  for (const [theme, width] of [
    ['light', 1440],
    ['dark', 1440],
    ['light', 960],
    ['dark', 768],
    ['light', 375],
    ['dark', 375],
  ]) {
    await page.setViewport({ width, height: 1000 })
    await page.goto('http://127.0.0.1:5202/tests/fixtures/glass.html?app=Setting&theme=' + theme, {
      waitUntil: 'networkidle0',
    })
    await page.waitForSelector('.theme-option')
    await page.evaluate(async () => {
      const { useWallpaperStore } = await import('/src/stores/wallpaper.ts')
      const { wallpapers } = await import('/src/config/wallpapers.ts')
      const store = useWallpaperStore()
      store.setDefaultWallpaper(wallpapers[0].full)
      store.history = [wallpapers[2].full, wallpapers[4].full]
    })
    await page.click('.item:nth-child(2)')
    await page.waitForSelector('.item:nth-child(2)[aria-pressed="true"]')
    for (const value of ['system', 'dark', 'light', theme]) {
      await page.click('.theme-option[data-mode="' + value + '"]')
      assert.equal(await page.$eval('input[name="theme-mode"]:checked', (el) => el.value), value)
    }
    await fits('personalization ' + theme + width)
    await page.$eval('.settings-window', (el) => el.scrollIntoView())
    await (
      await page.$('.settings-window')
    ).screenshot({ path: path.join(output, 'personalization-' + theme + '-' + width + '.png') })
    await page.evaluate(async () => {
      const { useUserInfoStore } = await import('/src/stores/userInfo.ts')
      useUserInfoStore().setUserInfo({
        token: 'fixture-settings-only',
        user: {
          _id: 'settings-preview',
          userName: 'Mix',
          email: 'mix@example.test',
          role: 'user',
          status: 'active',
          desc: '记录生活，保持热爱。',
          sex: '',
          birthday: '1998-06-18',
          isLogin: true,
        },
      })
    })
    await page.waitForSelector('.account-form')
    for (const [w, h] of [
      [240, 120],
      [120, 240],
      [160, 160],
    ]) {
      await setAvatar(w, h)
      await verifyAvatar('.setting-account__avatar img')
      await verifyAvatar('.account-profile__avatar img')
    }
    await page.evaluate(async () => {
      const { useUserInfoStore } = await import('/src/stores/userInfo.ts')
      useUserInfoStore().data.user.avatar = '/src/assets/icons/user.svg'
    })
    await page.waitForFunction(() =>
      [
        ...document.querySelectorAll('.setting-account__avatar img, .account-profile__avatar img'),
      ].every((img) => img.complete && img.naturalWidth > 0 && !img.src.startsWith('data:')),
    )
    await fits('account ' + theme + width)
    await (
      await page.$('.settings-window')
    ).screenshot({ path: path.join(output, 'account-' + theme + '-' + width + '.png') })
    await page.evaluate(async () => {
      const { useUserInfoStore } = await import('/src/stores/userInfo.ts')
      useUserInfoStore().data.user.avatar = 'data:image/png;base64,broken'
    })
    await page.waitForFunction(() =>
      [
        ...document.querySelectorAll('.setting-account__avatar img, .account-profile__avatar img'),
      ].every((img) => img.complete && img.naturalWidth > 0 && !img.src.includes('broken')),
    )
    await selectMenu('个性化')
    await page.waitForSelector('.theme-options')
    await selectMenu('账户')
    await page.waitForSelector('.account-form')
  }
  const upload = await sharp({
    create: { width: 300, height: 120, channels: 3, background: '#4c63d9' },
  })
    .png()
    .toBuffer()
  const file = path.join(output, 'wide-avatar.png')
  await fs.writeFile(file, upload)
  await (await page.$('.account-profile input[type="file"]')).uploadFile(file)
  await page.waitForFunction(() =>
    document.querySelector('.account-profile__avatar img').src.startsWith('blob:'),
  )
  assert.equal(
    await page.$eval('.account-profile__avatar img', (el) => getComputedStyle(el).objectFit),
    'contain',
  )
  await page.evaluate(() =>
    [...document.querySelectorAll('.account-profile button')]
      .find((el) => el.textContent.trim() === '移除')
      .click(),
  )
  await page.waitForFunction(
    () => !document.querySelector('.account-profile__avatar img').src.startsWith('blob:'),
  )
  await page.evaluate(async () => {
    const { useUserInfoStore } = await import('/src/stores/userInfo.ts')
    useUserInfoStore().removeUserInfo()
  })
  await page.waitForSelector('.theme-options')
  await page.click('.setting-account')
  await page.waitForSelector('.login-modal__card-wrapper')
  assert.deepEqual(errors, [])
  console.log(
    'Settings UI passed: light/dark, four viewport widths, navigation, theme and wallpaper selection, scrolling, three avatar aspect ratios with all four corners visible, fallback, upload preview/removal and guest login.',
  )
  console.log('Screenshots: ' + output)
} finally {
  await browser?.close()
  await server?.close()
}

import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import puppeteer from 'puppeteer-core'
import { createServer } from 'vite'

const output = path.resolve('artifacts/glass')
await fs.mkdir(output, { recursive: true })
const frontend = await createServer({
  logLevel: 'error',
  cacheDir: 'node_modules/.tmp/glass-ui-cache',
  server: { host: '127.0.0.1', port: 5193, strictPort: true, open: false },
})
let browser
const errors = []
try {
  await frontend.listen()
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
  const open = async (app, theme, width = 1440, extra = '') => {
    await page.setViewport({ width, height: 1000, deviceScaleFactor: 1 })
    await page.goto(
      `http://127.0.0.1:5193/tests/fixtures/glass.html?app=${app}&theme=${theme}${extra}`,
      { waitUntil: 'networkidle0' },
    )
    await page.waitForSelector('.os-window')
    await page.evaluate(() => document.fonts.ready)
  }
  for (const app of ['Setting', 'Music', 'Gallery', 'Books', 'Language', 'TV', 'Navigation']) {
    for (const theme of ['light', 'dark']) {
      await open(app, theme)
      const material = await page.$eval('.os-window', (element) => {
        const style = getComputedStyle(element)
        return { filter: style.backdropFilter, background: style.backgroundColor }
      })
      assert.match(material.filter, /blur\(30px\)/, `${app} ${theme}: missing window material`)
      assert.match(material.background, /rgba\(/, `${app} ${theme}: opaque window`)
      assert.equal(
        await page.$eval(
          '.os-window__content',
          (element) => element.scrollWidth <= element.clientWidth + 1,
        ),
        true,
      )
      // Only the shell and Dock blur; inner scrolling cards share the same backdrop.
      assert.equal(
        await page.$$eval(
          '.os-window *',
          (nodes) =>
            nodes.filter((node) => getComputedStyle(node).backdropFilter !== 'none').length,
        ),
        0,
        app,
      )
      await page.screenshot({ path: path.join(output, `${app.toLowerCase()}-${theme}.png`) })
    }
  }
  for (const width of [375, 768, 1024]) {
    await open('Setting', 'light', width)
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      true,
    )
    await page.screenshot({ path: path.join(output, `setting-${width}.png`) })
  }
  for (const [theme, width] of [
    ['light', 1440],
    ['dark', 375],
    ['dark', 1440],
  ]) {
    await open('Setting', theme, width, '&login=1')
    await page.waitForSelector('.login-modal__card-wrapper')
    assert.match(
      await page.$eval('.login-modal__overlay', (node) => getComputedStyle(node).backdropFilter),
      /blur\(36px\)/,
    )
    assert.equal(
      await page.$eval(
        '.login-modal__card-wrapper',
        (node) => getComputedStyle(node).backdropFilter,
      ),
      'none',
    )
    assert.equal(
      await page.$eval('.login-modal__card-wrapper', (node) => getComputedStyle(node).filter),
      'none',
    )
    await page.locator('.login-modal__card-wrapper input[type="email"]').fill('glass@example.test')
    assert.equal(
      await page.$eval('.login-modal__card-wrapper input[type="email"]', (node) => node.value),
      'glass@example.test',
    )
    assert.equal(
      await page.$eval(
        '.login-modal__card-wrapper',
        (node) => node.scrollWidth <= node.clientWidth + 1,
      ),
      true,
    )
    await page.screenshot({
      path: path.join(
        output,
        width === 1440 ? `login-${theme}.png` : `login-${theme}-${width}.png`,
      ),
    })
    await page.click('.login-modal__close')
    await page.waitForSelector('.login-modal__overlay', { hidden: true })
  }
  await page.click('.os-window__btn[aria-label="最大化"]')
  await page.waitForSelector('.os-window--maximized')
  await page.click('.os-window__btn[aria-label="还原"]')
  await page.waitForSelector('.os-window:not(.os-window--maximized)')
  const session = await page.createCDPSession()
  for (const feature of ['prefers-reduced-transparency', 'prefers-contrast']) {
    await session.send('Emulation.setEmulatedMedia', {
      features: [{ name: feature, value: feature === 'prefers-contrast' ? 'more' : 'reduce' }],
    })
    for (const theme of ['light', 'dark']) {
      await open('Setting', theme, 1440, '&login=1')
      assert.equal(
        await page.$eval('.os-window', (node) => getComputedStyle(node).backdropFilter),
        'none',
      )
      assert.equal(
        await page.$eval('.desktop-sidebar', (node) => getComputedStyle(node).backdropFilter),
        'none',
      )
      assert.equal(
        await page.$eval('.login-modal__overlay', (node) => getComputedStyle(node).backdropFilter),
        'none',
      )
      assert.match(
        await page.$eval('.os-window', (node) => getComputedStyle(node).backgroundColor),
        /^rgb\(/,
      )
    }
  }
  await page.screenshot({ path: path.join(output, 'opaque-dark.png') })
  assert.deepEqual(errors, [])
  console.log(
    'Verified seven apps in light/dark, three narrow widths, one backdrop per window, strong full-page login blur with sharp editable form in light/dark/mobile, login close, maximize/restore, reduced transparency and increased contrast; no page errors.',
  )
} finally {
  await browser?.close()
  await frontend.close()
}

import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import puppeteer from 'puppeteer-core'
import { createServer } from 'vite'

const output = path.resolve('artifacts/glass/error-pages')
await fs.mkdir(output, { recursive: true })
let server, browser
const errors = []
try {
  server = await createServer({
    logLevel: 'error',
    server: { host: '127.0.0.1', port: 5198, strictPort: true, open: false },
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
  const requests = []
  for (const [theme, width] of [
    ['light', 1440],
    ['dark', 1440],
    ['light', 375],
    ['dark', 375],
  ]) {
    const page = await browser.newPage()
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('request', (request) => {
      if (request.resourceType() !== 'script' && /\.(lottie|wasm)([?]|$)/.test(request.url()))
        requests.push(request.url())
    })
    await page.setViewport({ width, height: 900, deviceScaleFactor: 2 })
    await page.emulateMediaFeatures([
      { name: 'prefers-reduced-motion', value: theme === 'dark' ? 'reduce' : 'no-preference' },
    ])
    await page.goto('http://127.0.0.1:5198/missing-page/for-test', {
      waitUntil: 'domcontentloaded',
    })
    await page.waitForSelector('.not-found-animation')
    const before = await page.$eval('.error-page__card', (node) => node.offsetHeight)
    await page.waitForSelector('.not-found-animation[data-ready="true"]', { timeout: 20000 })
    assert.equal(new URL(page.url()).pathname, '/404', '不存在的地址进入 404')
    await page.evaluate(
      async (value) => (await import('/src/stores/public.ts')).publicStore().switchTheme(value),
      theme,
    )
    assert.match(await page.$eval('#error-title', (node) => node.textContent), /404.*页面不存在/)
    assert.ok(
      await page.$eval('.not-found-animation canvas', (canvas) => {
        const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data
        return pixels.some((value, index) => index % 4 === 3 && value > 0)
      }),
      '404 资源实际绘制到画布',
    )
    assert.equal(
      await page.$eval('.not-found-animation', (node) => node.dataset.playing),
      theme === 'dark' ? 'false' : 'true',
    )
    assert.equal(
      await page.$eval('.error-page__card', (node) => node.offsetHeight),
      before,
      '动画加载前后布局稳定',
    )
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      true,
    )
    await page.screenshot({ path: path.join(output, `404-${theme}-${width}.png`) })
    await page.click('.error-page__home')
    await page.waitForSelector('.home')
    assert.equal(new URL(page.url()).pathname, '/')
    await page.close()
  }
  assert.ok(requests.some((url) => url.includes('/lottie/404/error404page.lottie')))
  assert.ok(
    requests.every((url) => url.startsWith('http://127.0.0.1:5198/')),
    '动画和 WASM 从本站加载',
  )
  const page = await browser.newPage()
  page.on('pageerror', (error) => errors.push(error.message))
  for (const code of [403, 500]) {
    await page.goto(`http://127.0.0.1:5198/${code}`, { waitUntil: 'networkidle0' })
    assert.equal(await page.$('.not-found-animation'), null)
    assert.equal(await page.$eval('.error-page__code', (node) => node.textContent), String(code))
  }
  await page.evaluate(async () =>
    (await import('/src/router/index.ts')).default.push('/missing-after-500'),
  )
  await page.waitForSelector('.not-found-animation[data-ready="true"]')
  await page.click('.error-page__actions button')
  await page.waitForFunction(() => location.pathname === '/500')
  assert.equal(await page.$('.not-found-animation'), null, '返回上一页卸载动画')
  await page.close()
  const failed = await browser.newPage()
  await failed.setRequestInterception(true)
  failed.on('request', (request) => {
    if (request.resourceType() !== 'script' && request.url().includes('error404page.lottie'))
      void request.abort()
    else void request.continue()
  })
  await failed.goto('http://127.0.0.1:5198/404', { waitUntil: 'networkidle0' })
  await failed.waitForSelector('.not-found-animation[data-failed="true"]')
  assert.equal(
    await failed.$eval('.not-found-animation__fallback', (node) => node.textContent),
    '404',
  )
  await failed.click('.error-page__home')
  await failed.waitForSelector('.home')
  await failed.close()
  assert.deepEqual(errors, [])
  console.log(
    'Error UI: unknown routes, local 404 animation rendering, stable layout, light/dark/mobile, reduced motion, home/back navigation and failure fallback passed; 403/500 preserved.',
  )
} finally {
  await browser?.close()
  await server?.close()
}

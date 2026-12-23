import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import puppeteer from 'puppeteer-core'
import { createServer } from 'vite'

const output = path.resolve('artifacts/glass/branding')
await fs.mkdir(output, { recursive: true })
let server, browser
try {
  server = await createServer({
    logLevel: 'error',
    server: { host: '127.0.0.1', port: 5197, strictPort: true, open: false },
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
  const results = []
  for (const [width, height, scale, random] of [
    [1440, 1000, 1, 0],
    [1440, 1000, 2, 0.99999],
    [768, 600, 2, 0],
    [375, 812, 2, 0],
  ]) {
    const page = await browser.newPage()
    await page.setViewport({ width, height, deviceScaleFactor: scale })
    await page.evaluateOnNewDocument((value) => {
      Math.random = () => value
      window.loginSizes = []
      const sample = () => {
        const dialog = document.querySelector('.login-modal__card-wrapper')
        if (dialog && window.loginSizes.length < 150) {
          const canvas = dialog.querySelector('canvas')
          window.loginSizes.push({
            height: dialog.offsetHeight,
            content: dialog.scrollHeight,
            canvas: canvas?.clientHeight,
            pixels: canvas?.height,
          })
        }
        if (window.loginSizes.length < 150) requestAnimationFrame(sample)
      }
      requestAnimationFrame(sample)
    }, random)
    await page.goto('http://127.0.0.1:5197/login', { waitUntil: 'domcontentloaded' })
    await page.waitForFunction(() => window.loginSizes.length >= 150, { timeout: 20000 })
    const sizes = await page.evaluate(() => window.loginSizes)
    const heights = sizes.map((size) => size.height)
    const contents = sizes.map((size) => size.content)
    const result = {
      width,
      height,
      scale,
      first: sizes[0],
      last: sizes.at(-1),
      heightRange: Math.max(...heights) - Math.min(...heights),
      contentRange: Math.max(...contents) - Math.min(...contents),
    }
    results.push(result)
    console.log(JSON.stringify(result))
    await fs.writeFile(
      path.join(output, `login-layout-${width}-${scale}.json`),
      JSON.stringify(sizes, null, 2),
    )
    assert.ok(
      result.heightRange <= 1 && result.contentRange <= 1,
      '登录弹窗从首次布局起保持稳定，画布加载和逐帧播放不持续撑高容器',
    )
    // The initial autofocus must not turn a background click into a required-field error.
    const beforeClick = await page.$eval('.login-modal__card-wrapper', (node) => node.offsetHeight)
    await page.mouse.click(6, 6)
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    )
    const afterClick = await page.$eval('.login-modal__card-wrapper', (node) => node.offsetHeight)
    const messages = await page.$$eval('.login-input__error', (nodes) =>
      nodes.map((node) => node.textContent.trim()),
    )
    console.log(JSON.stringify({ width, beforeClick, afterClick, messages }))
    assert.deepEqual(messages, [], '未编辑表单时点击背景不触发必填错误')
    assert.ok(Math.abs(afterClick - beforeClick) <= 1, '首次点击背景不会撑高登录弹窗')
    await page.click('input[type="password"]')
    await page.click('.auth-form-brand')
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    )
    assert.equal(
      await page.$eval('.login-modal__card-wrapper', (node) => node.offsetHeight),
      beforeClick,
      '未编辑密码时点击 Logo 同样不撑高',
    )
    assert.equal(await page.$('.login-input__error'), null)
    await page.click('input[type="email"]')
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    assert.equal(await page.$('.login-input__error'), null, '键盘切换未编辑字段不触发错误')
    await page.close()
  }
  console.log(`Login opening layout stable in ${results.length} viewport/DPR cases.`)
} finally {
  await browser?.close()
  await server?.close()
}

import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'
import puppeteer from 'puppeteer-core'
import { createServer } from 'vite'

const output = path.resolve('artifacts/glass/branding')
await fs.mkdir(output, { recursive: true })
const ico = await fs.readFile(new URL('../public/favicon.ico', import.meta.url))
assert.equal(ico.readUInt16LE(0), 0)
assert.equal(ico.readUInt16LE(2), 1)
const count = ico.readUInt16LE(4)
assert.equal(count, 6)
for (let index = 0; index < count; index++) {
  const entry = 6 + index * 16
  const size = ico[entry] || 256
  const length = ico.readUInt32LE(entry + 8)
  const offset = ico.readUInt32LE(entry + 12)
  assert.ok(offset + length <= ico.length)
  const image = await sharp(ico.subarray(offset, offset + length)).metadata()
  assert.equal(image.format, 'png')
  assert.equal(image.width, size)
  assert.equal(image.height, size)
}

let server, browser
const errors = []
try {
  server = await createServer({
    logLevel: 'error',
    cacheDir: 'node_modules/.tmp/branding-ui-cache',
    server: { host: '127.0.0.1', port: 5195, strictPort: true, open: false },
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
  const animationRequests = []
  const page = await browser.newPage()
  page.on('request', (request) => {
    if (request.resourceType() !== 'script' && /\.(lottie|wasm)([?]|$)/.test(request.url()))
      animationRequests.push(request.url())
  })
  page.on('pageerror', (error) => errors.push(error.message))
  const verifyLogos = async (theme) => {
    await page.waitForFunction(
      (value) =>
        Array.from(document.querySelectorAll('.brand-logo')).every(
          (logo) =>
            logo.complete && logo.naturalWidth > 0 && logo.src.includes(`logo-${value}.png`),
        ),
      {},
      theme,
    )
    const logos = await page.$$eval('.brand-logo', (nodes) =>
      nodes
        .filter((node) => node.getBoundingClientRect().width > 0)
        .map((node) => ({
          alt: node.alt,
          objectFit: getComputedStyle(node).objectFit,
          width: node.getBoundingClientRect().width,
          height: node.getBoundingClientRect().height,
        })),
    )
    assert.ok(logos.length > 0)
    for (const logo of logos) {
      assert.equal(logo.alt, 'MIX OS')
      assert.equal(logo.objectFit, 'contain')
      assert.ok(Math.abs(logo.width / logo.height - 1.44) < 0.05)
    }
  }
  for (const [theme, width] of [
    ['light', 1440],
    ['dark', 1440],
    ['light', 375],
    ['dark', 375],
  ]) {
    await page.setViewport({ width, height: 1000 })
    await page.emulateMediaFeatures([
      { name: 'prefers-reduced-motion', value: theme === 'dark' ? 'reduce' : 'no-preference' },
    ])
    const requestStart = animationRequests.length
    await page.goto(
      `http://127.0.0.1:5195/tests/fixtures/glass.html?app=Setting&theme=${theme}&login=1`,
      { waitUntil: 'networkidle0' },
    )
    await page.waitForSelector('.auth-form-brand .brand-logo')
    await verifyLogos(theme)
    assert.equal(
      await page.$eval('.auth-form-brand', (node) => node.textContent.trim()),
      '',
      '表单顶部只有品牌 Logo',
    )
    assert.equal(
      await page.$('.auth-heading, .auth-form-note, .mini-desktop'),
      null,
      '移除多余文案和旧插画',
    )
    if (width > 680) {
      await page.waitForSelector('.login-animation canvas[data-ready="true"]', { timeout: 20000 })
      assert.equal(await page.$eval('.auth-story', (node) => node.textContent.trim()), '')
      assert.equal(
        await page.$eval('.login-animation canvas', (canvas) => canvas.dataset.playing),
        theme === 'dark' ? 'false' : 'true',
      )
      assert.ok(
        await page.$eval('.login-animation canvas', (canvas) => {
          const data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data
          return data.some((value, index) => index % 4 === 3 && value > 0)
        }),
        '动画实际绘制到画布',
      )
    } else {
      assert.equal(await page.$('.login-animation canvas'), null)
      assert.equal(animationRequests.length, requestStart, '小屏隐藏插画时不下载动画或 WASM')
    }
    assert.equal(
      await page.$eval(
        '.login-modal__card-wrapper',
        (node) => node.scrollWidth <= node.clientWidth + 1,
      ),
      true,
    )
    const border = await page.$eval('.login-modal__frame', (node) => {
      const style = getComputedStyle(node, '::after')
      return {
        animation: style.animationName,
        pointerEvents: style.pointerEvents,
        angle: style.getPropertyValue('--auth-border-angle'),
        height: node.offsetHeight,
      }
    })
    assert.equal(border.pointerEvents, 'none', '边框光效不拦截输入与关闭操作')
    if (theme === 'light') {
      assert.match(border.animation, /^auth-border-flow/)
      await page.waitForFunction(
        (angle) =>
          getComputedStyle(
            document.querySelector('.login-modal__frame'),
            '::after',
          ).getPropertyValue('--auth-border-angle') !== angle,
        {},
        border.angle,
      )
    } else assert.equal(border.animation, 'none', '减少动态效果时使用静态边框高光')
    assert.equal(
      await page.$eval('.login-modal__frame', (node) => node.offsetHeight),
      border.height,
      '边框动画不会改变弹窗高度',
    )
    await page.screenshot({ path: path.join(output, `login-${theme}-${width}.png`) })
    await page.click('.login-form__register')
    await verifyLogos(theme)
    await page.locator('input[type="email"]').fill('brand@example.test')
    await page.$eval('.login-form__submit', (button) => button.scrollIntoView({ block: 'center' }))
    assert.equal(
      await page.$eval('.login-form__submit', (button) => {
        const bounds = button.getBoundingClientRect()
        return bounds.top >= 0 && bounds.bottom <= innerHeight
      }),
      true,
    )
    await page.screenshot({ path: path.join(output, `register-${theme}-${width}.png`) })
  }
  await page.setViewport({ width: 768, height: 420 })
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }])
  await page.goto(
    'http://127.0.0.1:5195/tests/fixtures/glass.html?app=Setting&theme=dark&login=1',
    { waitUntil: 'networkidle0' },
  )
  await page.click('.login-form__register')
  const frameBefore = await page.$eval('.login-modal__frame', (node) => {
    const r = node.getBoundingClientRect()
    return { top: r.top, height: r.height }
  })
  await page.$eval('.login-form__submit', (button) => button.scrollIntoView({ block: 'center' }))
  assert.ok(
    await page.$eval('.login-modal__card-wrapper', (node) => node.scrollTop > 0),
    '低窗口注册表单可在流光边框内滚动',
  )
  const frameAfter = await page.$eval('.login-modal__frame', (node) => {
    const r = node.getBoundingClientRect()
    return { top: r.top, height: r.height }
  })
  assert.deepEqual(frameAfter, frameBefore, '边框固定在弹窗外沿，不随表单内容滚走')
  await page.screenshot({ path: path.join(output, 'register-border-short-dark.png') })
  const selected = new Set()
  for (const random of [0, 0.999999]) {
    const sample = await browser.newPage()
    await sample.setViewport({ width: 1440, height: 1000 })
    await sample.evaluateOnNewDocument((value) => {
      Math.random = () => value
    }, random)
    await sample.goto('http://127.0.0.1:5195/tests/fixtures/glass.html?app=Setting&login=1', {
      waitUntil: 'networkidle0',
    })
    await sample.waitForSelector('.login-animation canvas[data-ready="true"]', { timeout: 20000 })
    const src = await sample.$eval(
      '.login-animation canvas',
      (canvas) => canvas.dataset.animationSrc,
    )
    assert.match(src, /lottie\/login\/(catPlayingAnimation|danceCat)\.lottie/)
    selected.add(src)
    await sample.click('.login-form__register')
    assert.equal(
      await sample.$eval('.login-animation canvas', (canvas) => canvas.dataset.animationSrc),
      src,
      '切换注册不重新选择动画',
    )
    await sample.click('.login-modal__close')
    assert.equal(await sample.$('.login-animation canvas'), null, '关闭登录销毁动画画布')
    await sample.close()
  }
  assert.equal(selected.size, 2, '两份登录动画都能被随机选中并播放')
  assert.ok(
    animationRequests.every((url) => url.startsWith('http://127.0.0.1:5195/')),
    '动画和 WASM 均由本站提供',
  )
  await page.setViewport({ width: 1440, height: 1000 })
  await page.goto('http://127.0.0.1:5195/', { waitUntil: 'networkidle0' })
  await page.waitForSelector('.desktop-intro .brand-logo')
  await page.evaluate(async () =>
    (await import('/src/stores/public.ts')).publicStore().switchTheme('light'),
  )
  await verifyLogos('light')
  assert.ok(
    await page.$eval('link[rel="icon"]', async (link) => {
      const response = await fetch(link.href)
      const bytes = new Uint8Array(await response.arrayBuffer())
      const image = new Image()
      image.src = link.href
      await image.decode()
      return response.ok && bytes[0] === 0 && bytes[2] === 1 && image.naturalWidth > 0
    }),
  )
  await page.screenshot({ path: path.join(output, 'desktop-light.png') })
  await page.evaluate(async () =>
    (await import('/src/stores/public.ts')).publicStore().switchTheme('dark'),
  )
  await verifyLogos('dark')
  await page.screenshot({ path: path.join(output, 'desktop-dark.png') })
  await page.goto('http://127.0.0.1:5195/login', { waitUntil: 'networkidle0' })
  await page.waitForSelector('.auth-form-brand .brand-logo')
  await verifyLogos('dark')
  await page.goto('http://127.0.0.1:5195/tests/fixtures/control-panel.html', {
    waitUntil: 'networkidle0',
  })
  await page.waitForSelector('.panel-brand .brand-logo')
  await page.evaluate(async () => {
    ;(await import('/src/stores/public.ts')).publicStore().switchTheme('light')
    document.documentElement.dataset.theme = 'light'
  })
  await verifyLogos('light')
  await page.screenshot({ path: path.join(output, 'control-panel-light.png') })
  await page.evaluate(async () => {
    ;(await import('/src/stores/public.ts')).publicStore().switchTheme('dark')
    document.documentElement.dataset.theme = 'dark'
  })
  await verifyLogos('dark')
  await page.screenshot({ path: path.join(output, 'control-panel-dark.png') })
  assert.deepEqual(errors, [])
  console.log(
    'Branding UI: desktop, login/register, standalone login, control panel, live theme switching and six-frame ICO decoding passed.',
  )
} finally {
  await browser?.close()
  await server?.close()
}

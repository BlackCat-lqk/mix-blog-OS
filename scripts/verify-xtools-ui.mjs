import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import puppeteer from 'puppeteer-core'
import { createServer } from 'vite'

const output = path.resolve('artifacts/glass/xtools')
await fs.mkdir(output, { recursive: true })
let server, browser
const errors = []
try {
  server = await createServer({
    logLevel: 'error',
    server: { host: '127.0.0.1', port: 5194, strictPort: true, open: false },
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
  const clickText = async (selector, text) => {
    const clicked = await page.$$eval(
      selector,
      (nodes, label) => {
        const node = nodes.find((item) => item.textContent.trim().includes(label))
        node?.click()
        return !!node
      },
      text,
    )
    assert.equal(clicked, true, `找到并点击 ${text}`)
  }
  const upload = async (name, contents, type = 'text/plain') => {
    await page.evaluate(
      (filename, content, mime) => {
        const input = document.querySelector('.converter-input')
        const transfer = new DataTransfer()
        transfer.items.add(new File([content], filename, { type: mime }))
        input.files = transfer.files
        input.dispatchEvent(new Event('change', { bubbles: true }))
      },
      name,
      contents,
      type,
    )
  }
  const convert = async () => {
    await page.click('.converter-submit')
    await page.waitForSelector('.converter-result a')
    return page.$eval('.converter-result a', async (link) => {
      const blob = await (await fetch(link.href)).blob()
      return { name: link.download, type: blob.type, text: await blob.text() }
    })
  }
  const noOverflow = async () => {
    const overflow = await page.$$eval(
      '.xtools-page, .os-window__content, .xtools-sidebar, .converter-workspace',
      (nodes) =>
        nodes
          .filter((node) => node.scrollWidth > node.clientWidth + 1)
          .map((node) => node.className),
    )
    assert.deepEqual(overflow, [])
  }
  const canScroll = async () => {
    const viewport = await page.$('.os-window__content')
    const bounds = await viewport.boundingBox()
    await page.$eval('.xtools-page', (node) => {
      node.scrollTop = 0
    })
    const needsScroll = await page.$eval(
      '.xtools-page',
      (node) => node.scrollHeight > node.clientHeight + 1,
    )
    assert.equal(needsScroll, true, '窄窗口的长内容必须有独立的滚动区域')
    await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2)
    await page.mouse.wheel({ deltaY: 1800 })
    await page.waitForFunction(() => document.querySelector('.xtools-page').scrollTop > 0, {
      timeout: 2000,
    })
    await page.$eval('.xtools-page', (node) => {
      node.scrollTop = 0
    })
  }
  // Verify the actual desktop registration before using the isolated visual fixture.
  await page.setViewport({ width: 1440, height: 1050 })
  await page.goto('http://127.0.0.1:5194/', { waitUntil: 'networkidle0' })
  await clickText('.app-item', 'xTools')
  await page.waitForSelector('.xtools-page')
  assert.equal(await page.$eval('.xtools-intro h1', (node) => node.textContent), '小工具，大用处。')

  await page.goto('http://127.0.0.1:5194/tests/fixtures/glass.html?app=XTools', {
    waitUntil: 'networkidle0',
  })
  await page.type('#xtools-search', 'PNG')
  assert.equal(
    await page.$eval('.xtools-group h2', (node) => node.textContent.trim()),
    '搜索结果 1',
  )
  await page.click('[aria-label="清除搜索"]')
  await page.type('#xtools-search', '不存在的工具')
  assert.equal(await page.$('.tool-card'), null)
  await page.click('[aria-label="清除搜索"]')
  await page.click('.tool-card__favorite')
  await clickText('.xtools-sidebar nav button', '我的收藏')
  assert.equal((await page.$$('.tool-card')).length, 1)
  await page.click('.tool-card__open')
  await page.waitForSelector('.converter')
  await upload('notes.txt', '第一行\n第二行')
  await page.waitForSelector('.converter-error')
  await clickText('.converter-tabs button', '数据与文本')
  await upload('notes.txt', '第一行\n第二行')
  const json = await convert()
  assert.equal(json.name, 'notes.json')
  assert.equal(JSON.parse(json.text), '第一行\n第二行')
  await page.select('#converter-format', 'csv')
  const csv = await convert()
  assert.equal(csv.name, 'notes.csv')
  assert.match(csv.text, /text\r\n第一行\r\n第二行/)
  await upload('broken.json', '{bad')
  await page.select('#converter-format', 'txt')
  await page.click('.converter-submit')
  await page.waitForSelector('.converter-error')
  assert.equal(await page.$('.converter-result'), null)
  await upload('data.csv', '姓名,说明\r\n小明,"你好,世界"')
  await page.select('#converter-format', 'json')
  assert.deepEqual(JSON.parse((await convert()).text), [{ 姓名: '小明', 说明: '你好,世界' }])
  await clickText('.converter-tabs button', '图片转换')
  await page.evaluate(async () => {
    const canvas = document.createElement('canvas')
    canvas.width = 20
    canvas.height = 10
    const context = canvas.getContext('2d')
    context.fillStyle = '#f00'
    context.fillRect(0, 0, 10, 10)
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
    const transfer = new DataTransfer()
    transfer.items.add(new File([blob], 'transparent.png', { type: 'image/png' }))
    const input = document.querySelector('.converter-input')
    input.files = transfer.files
    input.dispatchEvent(new Event('change', { bubbles: true }))
  })
  for (const target of ['webp', 'jpeg', 'png']) {
    await page.select('#converter-format', target)
    await convert()
    const image = await page.$eval('.converter-result a', async (link) => {
      const blob = await (await fetch(link.href)).blob()
      const bitmap = await createImageBitmap(blob)
      const canvas = document.createElement('canvas')
      canvas.width = bitmap.width
      canvas.height = bitmap.height
      const context = canvas.getContext('2d')
      context.drawImage(bitmap, 0, 0)
      const pixel = Array.from(context.getImageData(19, 5, 1, 1).data)
      const info = { type: blob.type, width: bitmap.width, height: bitmap.height, pixel }
      bitmap.close()
      return info
    })
    assert.equal(image.type, `image/${target}`)
    assert.equal(image.width, 20)
    assert.equal(image.height, 10)
    if (target === 'jpeg') assert.ok(image.pixel.slice(0, 3).every((channel) => channel > 245))
    else assert.equal(image.pixel[3], 0)
  }
  await noOverflow()
  await page.screenshot({ path: path.join(output, 'converter-light.png') })
  await clickText('.xtools-breadcrumb button', '返回工具列表')
  await clickText('.xtools-sidebar nav button', '常用工具')
  assert.equal((await page.$$('.tool-card')).length, 1)
  await page.reload({ waitUntil: 'networkidle0' })
  await clickText('.xtools-sidebar nav button', '我的收藏')
  assert.equal((await page.$$('.tool-card')).length, 1)
  await page.click('.tool-card__favorite')
  assert.equal((await page.$$('.tool-card')).length, 0)
  await page.reload({ waitUntil: 'networkidle0' })
  await clickText('.xtools-sidebar nav button', '我的收藏')
  assert.equal((await page.$$('.tool-card')).length, 0)
  for (const [theme, width, height] of [
    ['light', 1440, 1050],
    ['dark', 1440, 1050],
    ['light', 768, 1024],
    ['light', 375, 812],
    ['dark', 812, 375],
  ]) {
    await page.setViewport({ width, height })
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
    await page.goto(`http://127.0.0.1:5194/tests/fixtures/glass.html?app=XTools&theme=${theme}`, {
      waitUntil: 'networkidle0',
    })
    await noOverflow()
    if (width === 375) await canScroll()
    await page.screenshot({ path: path.join(output, `home-${theme}-${width}.png`) })
    await page.click('.tool-card__open')
    await page.waitForSelector('.converter')
    await noOverflow()
    assert.equal(
      await page.$eval('.xtools-page', (node) => node.scrollTop),
      0,
      '打开工具时回到内容顶部',
    )
    if (width === 375) {
      await canScroll()
      await page.$eval('.converter-submit', (button) => button.scrollIntoView({ block: 'center' }))
      assert.equal(
        await page.$eval('.converter-submit', (button) => {
          const rect = button.getBoundingClientRect()
          const viewport = document.querySelector('.os-window__content').getBoundingClientRect()
          return rect.top >= viewport.top && rect.bottom <= viewport.bottom
        }),
        true,
        '滚动后可以完整看到底部转换按钮',
      )
      await page.$eval('.xtools-page', (node) => {
        node.scrollTop = 0
      })
    }
    await page.screenshot({ path: path.join(output, `converter-${theme}-${width}.png`) })
  }
  assert.deepEqual(errors, [])
  console.log(
    'xTools UI: desktop launch, search, favorites, frequent tools, state persistence, text/image conversion, light/dark and narrow layouts passed.',
  )
} finally {
  await browser?.close()
  await server?.close()
}

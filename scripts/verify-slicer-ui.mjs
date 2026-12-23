import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import { unzipSync } from 'fflate'
import puppeteer from 'puppeteer-core'
import { createServer } from 'vite'

const output = path.resolve('artifacts/glass/xtools')
await fs.mkdir(output, { recursive: true })
let server, browser
const errors = []
try {
  server = await createServer({
    logLevel: 'error',
    cacheDir: 'node_modules/.tmp/slicer-ui-cache',
    server: { host: '127.0.0.1', port: 5199, strictPort: true, open: false },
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
  await page.evaluateOnNewDocument(() => {
    window.liveUrls = new Set()
    const create = URL.createObjectURL.bind(URL),
      revoke = URL.revokeObjectURL.bind(URL)
    URL.createObjectURL = (blob) => {
      const url = create(blob)
      window.liveUrls.add(url)
      return url
    }
    URL.revokeObjectURL = (url) => {
      window.liveUrls.delete(url)
      revoke(url)
    }
  })
  const open = async (theme, width) => {
    await page.setViewport({ width, height: 1000 })
    await page.goto(`http://127.0.0.1:5199/tests/fixtures/glass.html?app=XTools&theme=${theme}`, {
      waitUntil: 'networkidle0',
    })
    const images = await page.$$eval('.tool-card__icon img', (nodes) =>
      nodes.map((node) => ({ src: node.src, loaded: node.complete && node.naturalWidth > 0 })),
    )
    assert.equal(images.length, 2)
    assert.ok(images.every((image) => image.loaded))
    assert.ok(images.some((image) => image.src.includes('/xTools/FormatConversion.png')))
    assert.ok(images.some((image) => image.src.includes('/xTools/Slicing.png')))
    await page.screenshot({ path: path.join(output, `tools-assets-${theme}-${width}.png`) })
    await page.click('[data-tool-id="image-slicer"] .tool-card__open')
    await page.waitForSelector('.slicer')
  }
  const upload = async (width = 11, height = 7) => {
    await page.evaluate(
      async (w, h) => {
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const context = canvas.getContext('2d')
        const pixels = context.createImageData(w, h)
        for (let y = 0; y < h; y++)
          for (let x = 0; x < w; x++) {
            const index = (y * w + x) * 4
            if (x < w - 2) {
              pixels.data[index] = (x * 17) % 256
              pixels.data[index + 1] = (y * 31) % 256
              pixels.data[index + 2] = ((x + y) * 11) % 256
              pixels.data[index + 3] = 255
            }
          }
        context.putImageData(pixels, 0, 0)
        window.originalPixels = Array.from(pixels.data)
        const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
        const transfer = new DataTransfer()
        transfer.items.add(new File([blob], '测试图片.png', { type: 'image/png' }))
        const input = document.querySelector('.slicer-input')
        input.files = transfer.files
        input.dispatchEvent(new Event('change', { bubbles: true }))
      },
      width,
      height,
    )
    await page.waitForSelector('.slicer-image')
  }
  const fill = async (selector, value) => {
    await page.locator(selector).fill(String(value))
  }
  const generate = async (count) => {
    await page.click('.slicer-generate')
    await page.waitForFunction(
      (expected) => document.querySelectorAll('.slicer-tile').length === expected,
      {},
      count,
    )
  }
  await open('light', 1440)
  await upload()
  assert.equal((await page.$$('.slicer-grid > span')).length, 9)
  await generate(9)
  const reconstructed = await page.evaluate(async () => {
    const canvas = document.createElement('canvas')
    canvas.width = 11
    canvas.height = 7
    const context = canvas.getContext('2d')
    const names = []
    for (const [index, link] of Array.from(document.querySelectorAll('.slicer-tile a')).entries()) {
      const blob = await (await fetch(link.href)).blob()
      const bitmap = await createImageBitmap(blob)
      const column = index % 3,
        row = Math.floor(index / 3)
      const x = Math.floor((column * 11) / 3),
        y = Math.floor((row * 7) / 3)
      if (
        bitmap.width !== Math.floor(((column + 1) * 11) / 3) - x ||
        bitmap.height !== Math.floor(((row + 1) * 7) / 3) - y
      )
        throw new Error('切片像素尺寸不符')
      context.drawImage(bitmap, x, y)
      bitmap.close()
      names.push(link.download)
    }
    return {
      names,
      actual: Array.from(context.getImageData(0, 0, 11, 7).data),
      expected: window.originalPixels,
    }
  })
  assert.deepEqual(
    reconstructed.actual,
    reconstructed.expected,
    '非整除图片切片后拼合，逐像素含透明区域完全一致',
  )
  assert.equal(new Set(reconstructed.names).size, 9)
  await page.evaluate(() =>
    document.addEventListener(
      'click',
      (event) => {
        const link = event.target.closest('a[download]')
        if (link?.download.endsWith('.zip')) {
          event.preventDefault()
          window.zipUrl = link.href
          window.zipName = link.download
        }
      },
      true,
    ),
  )
  await page.click('.slicer-zip')
  await page.waitForFunction(() => window.zipUrl)
  const archive = await page.evaluate(async () =>
    Array.from(new Uint8Array(await (await fetch(window.zipUrl)).arrayBuffer())),
  )
  const unpacked = unzipSync(new Uint8Array(archive))
  assert.deepEqual(Object.keys(unpacked), reconstructed.names)
  const originals = await page.$$eval('.slicer-tile a', async (links) =>
    Promise.all(
      links.map(async (link) => ({
        name: link.download,
        bytes: Array.from(new Uint8Array(await (await fetch(link.href)).arrayBuffer())),
      })),
    ),
  )
  for (const tile of originals)
    assert.deepEqual(Array.from(unpacked[tile.name]), tile.bytes, 'ZIP 中的 PNG 与下载切片一致')
  await page.screenshot({ path: path.join(output, 'slicer-results-light.png') })
  await fill('#slicer-rows', 2)
  assert.equal(await page.$('.slicer-results'), null, '设置改变清除旧切片')
  assert.equal(
    await page.evaluate(() => window.liveUrls.size),
    1,
    '清理所有切片和 ZIP URL，仅保留原图预览',
  )
  await fill('#slicer-rows', 0)
  assert.equal(await page.$eval('.slicer-generate', (node) => node.disabled), true)
  await fill('#slicer-rows', 2)
  await fill('#slicer-columns', 2)
  await generate(4)
  await page.click('.xtools-breadcrumb button')
  assert.equal(
    await page.evaluate(() => window.liveUrls.size),
    0,
    '离开工具释放原图、切片与 ZIP URL',
  )
  await page.click('[data-tool-id="image-slicer"] .tool-card__open')
  await page.waitForSelector('.slicer')
  await page.evaluate(() => {
    const transfer = new DataTransfer()
    transfer.items.add(new File(['invalid'], 'broken.png', { type: 'image/png' }))
    const input = document.querySelector('.slicer-input')
    input.files = transfer.files
    input.dispatchEvent(new Event('change', { bubbles: true }))
  })
  await page.waitForSelector('.slicer-error')
  assert.equal(await page.$eval('.slicer-generate', (node) => node.disabled), true)
  for (const [theme, width] of [
    ['dark', 1440],
    ['light', 375],
    ['dark', 768],
  ]) {
    await open(theme, width)
    await upload(100, 80)
    await page.$$eval('.slicer-presets button', (nodes) =>
      nodes.find((node) => node.textContent === '四宫格').click(),
    )
    await generate(4)
    assert.equal(
      await page.$eval('.xtools-page', (node) => node.scrollWidth <= node.clientWidth + 1),
      true,
    )
    await page.screenshot({ path: path.join(output, `slicer-${theme}-${width}.png`) })
  }
  assert.deepEqual(errors, [])
  console.log(
    'Slicer UI: resource icons, real image slicing/reassembly, transparency, ZIP contents, input validation, stale result clearing, URL disposal and responsive themes passed.',
  )
} finally {
  await browser?.close()
  await server?.close()
}

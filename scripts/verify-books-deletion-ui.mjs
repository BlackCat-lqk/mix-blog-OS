import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import puppeteer from 'puppeteer-core'
import { createServer } from 'vite'
import { createMobiFixture, sampleMobiImage } from '../tests/fixtures/create-mobi.mjs'
const output = path.resolve('artifacts/glass/books-deletion')
await fs.mkdir(output, { recursive: true })
const txt = path.join(output, 'delete-test.txt'),
  mobi = path.join(output, 'delete-test.mobi')
await fs.writeFile(txt, '本地删除测试。'.repeat(300))
await fs.writeFile(
  mobi,
  createMobiFixture({
    title: '本地图文删除测试',
    images: [sampleMobiImage],
    coverOffset: 0,
    rawText:
      '<html><body><p>原创图文内容</p><img recindex="1" alt="插图"><p>尾声</p></body></html>',
  }),
)
let server, browser
try {
  server = await createServer({
    logLevel: 'error',
    cacheDir: 'node_modules/.tmp/books-deletion-cache',
    server: { host: '127.0.0.1', port: 5205, strictPort: true, open: false },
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
  const page = await browser.newPage(),
    errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.setViewport({ width: 1440, height: 1000 })
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  const url = 'http://127.0.0.1:5205/tests/fixtures/glass.html?app=Books'
  await page.goto(url, { waitUntil: 'networkidle0' })
  await page.waitForSelector('.books-empty')
  const stored = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem('mix-os-books-v1') || '[]'))
  const importBook = async (file) => {
    await (await page.$('input[aria-label="选择 TXT 或 MOBI 图书"]')).uploadFile(file)
    await page.waitForSelector('.delete-book-button')
  }
  const openDelete = async () => {
    await page.click('.delete-book-button')
    await page.waitForSelector('.book-delete-dialog[open]')
  }
  const confirm = async () => page.click('.book-delete-confirm')
  await importBook(txt)
  const id = (await stored()).find((book) => book.source === 'local').id
  await openDelete()
  assert.match(await page.$eval('.book-delete-dialog', (el) => el.textContent), /delete-test/)
  await page.evaluate(() =>
    [...document.querySelectorAll('.book-delete-dialog button')]
      .find((el) => el.textContent === '取消')
      .click(),
  )
  await page.waitForSelector('.book-delete-dialog[open]', { hidden: true })
  assert.ok((await stored()).some((book) => book.id === id))
  await openDelete()
  await page.keyboard.press('Escape')
  await page.waitForSelector('.book-delete-dialog[open]', { hidden: true })
  assert.ok((await stored()).some((book) => book.id === id))
  await page.evaluate(() => {
    const original = Storage.prototype.setItem
    window.restoreBookStorage = () => {
      Storage.prototype.setItem = original
    }
    Storage.prototype.setItem = function (key, value) {
      if (key === 'mix-os-books-v1') throw new DOMException('Test quota', 'QuotaExceededError')
      return original.call(this, key, value)
    }
  })
  await openDelete()
  await confirm()
  await page.waitForSelector('.book-delete-error')
  assert.ok((await stored()).some((book) => book.id === id))
  assert.ok(await page.$('.library-book'))
  await page.evaluate(() => window.restoreBookStorage())
  await confirm()
  await page.waitForSelector('.book-delete-dialog[open]', { hidden: true })
  assert.equal(
    (await stored()).some((book) => book.id === id),
    false,
  )
  await page.reload({ waitUntil: 'networkidle0' })
  await page.waitForSelector('.books-empty')
  assert.equal(await page.$('.library-book'), null)
  await importBook(mobi)
  const mobiBook = (await stored()).find((book) => book.source === 'local')
  const imageCount = (id) =>
    page.evaluate(async (id) => {
      const { loadBookImages } = await import('/src/views/Books/bookImages.ts')
      return Object.keys(await loadBookImages(id)).length
    }, id)
  assert.ok((await imageCount(mobiBook.id)) > 0)
  // Keep an unrelated image record to prove cleanup only touches the selected book.
  await page.evaluate(async () => {
    const { saveBookImages } = await import('/src/views/Books/bookImages.ts')
    await saveBookImages('unrelated-local-book', [{ id: 'record-1', blob: new Blob(['retained']) }])
  })
  await page.click('button[aria-label="列表视图"]')
  await openDelete()
  await page.screenshot({ path: path.join(output, 'confirm-light-desktop.png') })
  await page.evaluate(() => {
    const original = IDBDatabase.prototype.transaction
    window.restoreBookDatabase = () => {
      IDBDatabase.prototype.transaction = original
    }
    IDBDatabase.prototype.transaction = function (stores, mode, ...rest) {
      if (
        mode === 'readwrite' &&
        (stores === 'books' || (Array.isArray(stores) && stores.includes('books')))
      )
        throw new DOMException('Test blocked write', 'UnknownError')
      return original.call(this, stores, mode, ...rest)
    }
  })
  await confirm()
  await page.waitForSelector('.book-delete-error')
  assert.equal(
    (await stored()).some((book) => book.id === mobiBook.id),
    false,
  )
  assert.match(await page.$eval('.book-delete-confirm', (el) => el.textContent), /重试清理/)
  assert.ok((await imageCount(mobiBook.id)) > 0)
  await page.evaluate(() => window.restoreBookDatabase())
  await confirm()
  await page.waitForSelector('.book-delete-dialog[open]', { hidden: true })
  assert.equal(await imageCount(mobiBook.id), 0)
  assert.equal(await imageCount('unrelated-local-book'), 1)
  await page.reload({ waitUntil: 'networkidle0' })
  assert.equal(await page.$('.library-book'), null)
  await importBook(txt)
  await page.evaluate(async () => {
    const { publicStore } = await import('/src/stores/public.ts')
    publicStore().switchTheme('dark')
  })
  await page.setViewport({ width: 375, height: 900 })
  await openDelete()
  assert.ok(
    await page.$eval(
      '.book-delete-dialog',
      (el) =>
        el.scrollWidth <= el.clientWidth + 1 && el.getBoundingClientRect().width <= innerWidth,
    ),
  )
  await page.screenshot({ path: path.join(output, 'confirm-dark-mobile.png') })
  await confirm()
  await page.waitForSelector('.book-delete-dialog[open]', { hidden: true })
  assert.deepEqual(await stored(), [])
  await page.evaluate(async () => {
    const { removeBookImages } = await import('/src/views/Books/bookImages.ts')
    await removeBookImages('unrelated-local-book')
  })
  assert.deepEqual(errors, [])
  console.log(
    'Local book deletion passed: TXT/MOBI import, cancel/Escape, persistence failure preserves book, deletion survives reload, targeted image cleanup, cleanup retry, list/grid and dark mobile dialog.',
  )
  console.log('Screenshots: ' + output)
} finally {
  await browser?.close()
  await server?.close()
}

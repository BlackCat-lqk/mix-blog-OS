import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import { tmpdir } from 'node:os'
import { once } from 'node:events'
import { pathToFileURL } from 'node:url'
import puppeteer from 'puppeteer-core'
import { createServer } from 'vite'
import { createMobiFixture, sampleMobiImage } from '../tests/fixtures/create-mobi.mjs'

const backend = path.resolve(process.argv[2] ?? '../mix-blog-server')
const { createApp } = await import(pathToFileURL(path.join(backend, 'src/app.js')))
const { loadConfig } = await import(pathToFileURL(path.join(backend, 'src/config.js')))
const { tokenHash } = await import(pathToFileURL(path.join(backend, 'src/security.js')))
const temporary = await fs.mkdtemp(path.join(tmpdir(), 'mix-books-ui-'))
const output = path.resolve('artifacts/glass/books-online')
await fs.mkdir(output, { recursive: true })
const previousTarget = process.env.API_PROXY_TARGET
let service, apiServer, frontend, browser
const errors = []
try {
  service = await createApp({
    ...loadConfig({}),
    databasePath: ':memory:',
    corsOrigins: ['http://127.0.0.1:5204'],
    uploadDir: path.join(temporary, 'uploads'),
  })
  const now = new Date().toISOString(),
    token = 'e'.repeat(64)
  service.db
    .prepare(
      'INSERT INTO users (id,email,password_hash,user_name,role,created_at,updated_at) VALUES (?,?,?,?,?,?,?)',
    )
    .run('books-admin', 'books@example.test', 'fixture-only', '图书管理员', 'admin', now, now)
  service.db
    .prepare('INSERT INTO sessions (token_hash,user_id,expires_at) VALUES (?,?,?)')
    .run(tokenHash(token), 'books-admin', Date.now() + 3600000)
  apiServer = service.app.listen(0, '127.0.0.1')
  await once(apiServer, 'listening')
  const apiBase = 'http://127.0.0.1:' + apiServer.address().port
  process.env.API_PROXY_TARGET = apiBase
  frontend = await createServer({
    logLevel: 'error',
    cacheDir: 'node_modules/.tmp/books-online-ui-cache',
    server: { host: '127.0.0.1', port: 5204, strictPort: true, open: false },
  })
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
  await page.setViewport({ width: 1440, height: 1000 })
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  await page.evaluateOnNewDocument(
    (session) => {
      window.__booksTestSession = session
    },
    {
      token,
      user: {
        _id: 'books-admin',
        userName: '图书管理员',
        email: 'books@example.test',
        role: 'admin',
        status: 'active',
        isLogin: true,
      },
    },
  )
  const url = 'http://127.0.0.1:5204/tests/fixtures/books-online.html'
  await page.goto(url, { waitUntil: 'networkidle0' })
  await page.waitForFunction(() =>
    document.querySelector('.books-empty h3')?.textContent.includes('暂无图书'),
  )
  assert.equal(await page.$('.editorial-feature'), null)
  assert.equal(await page.$$('.library-book').then((items) => items.length), 0)
  const switchApp = async (text) =>
    page.evaluate(
      (text) =>
        [...document.querySelectorAll('.fixture-controls button')]
          .find((el) => el.textContent === text)
          .click(),
      text,
    )
  const menu = async (text) =>
    page.evaluate(
      (text) =>
        [...document.querySelectorAll('.panel-navigation button')]
          .find((el) => el.textContent.trim() === text)
          .click(),
      text,
    )
  const bookNav = async (text) =>
    page.evaluate(
      (text) =>
        [...document.querySelectorAll('.books-nav button')]
          .find((el) => el.querySelector('span')?.textContent === text)
          .click(),
      text,
    )
  const api = async (endpoint, options = {}) => {
    const response = await fetch(apiBase + '/api/' + endpoint, {
      ...options,
      headers: { Authorization: 'Bearer ' + token, ...options.headers },
    })
    const result = await response.json()
    assert.equal(response.status, 200, result.data.message)
    return result.data.data
  }
  await switchApp('管理图书')
  await menu('图书管理')
  await page.waitForSelector('.content-manager[aria-label="图书管理"]')
  assert.ok(
    await page.$eval('.panel-navigation button[aria-current="page"] img', (img) =>
      img.src.includes('books.png'),
    ),
  )
  const txt = path.join(temporary, 'book.txt'),
    cover = path.join(temporary, 'cover.png'),
    mobi = path.join(temporary, 'book.mobi')
  await fs.writeFile(
    txt,
    '第一章\n\n' + '原创在线正文，验证分页与阅读记录。'.repeat(240) + '\n\n结尾。',
  )
  await fs.writeFile(cover, sampleMobiImage)
  await fs.writeFile(
    mobi,
    createMobiFixture({
      images: [sampleMobiImage],
      coverOffset: 0,
      rawText:
        '<html><body><h1>在线图文</h1><p>图文前言</p><img recindex="1" alt="测试插图"><p>图文结尾</p></body></html>',
    }),
  )
  const create = async (title, format, file) => {
    await page.click('.content-manager .manager-header .primary')
    await page.waitForSelector('.manager-dialog[open]')
    await page.type('.manager-dialog input[name="title"]', title)
    await page.type('.manager-dialog input[name="author"]', '原创作者')
    await page.type('.manager-dialog input[name="category"]', '文学')
    await page.select('.manager-dialog select[name="format"]', format)
    await (await page.$('.manager-dialog input[type="file"][name="book"]')).uploadFile(file)
    await (await page.$('.manager-dialog input[type="file"][name="cover"]')).uploadFile(cover)
    await page.click('.manager-dialog button[type="submit"]')
    await page.waitForFunction(
      () =>
        !document.querySelector('.manager-dialog[open]') ||
        document.querySelector('.manager-dialog .manager-error')?.textContent.trim(),
    )
    const formError = await page.$eval(
      '.manager-dialog',
      (el) => el.querySelector('.manager-error')?.textContent.trim() || '',
    )
    assert.equal(formError, '', title + ': ' + formError)
    await page.waitForSelector('.manager-dialog[open]', { hidden: true })
    await page.waitForFunction(
      (title) => document.querySelector('.manager-table')?.textContent.includes(title),
      {},
      title,
    )
  }
  await create('原创在线书', 'txt', txt)
  await create('在线图文书', 'mobi', mobi)
  let list = (await api('books')).list
  assert.equal(list.length, 2)
  const txtItem = list.find((item) => item.format === 'txt'),
    mobiItem = list.find((item) => item.format === 'mobi')
  await switchApp('图书应用')
  await page.waitForFunction(() => document.querySelectorAll('.library-book').length === 2)
  await page.waitForFunction(() =>
    [...document.querySelectorAll('.cover-image')].every(
      (img) => img.complete && img.naturalWidth > 0,
    ),
  )
  const open = async (title) => {
    await page.evaluate(
      (title) =>
        [...document.querySelectorAll('.book-title')]
          .find((el) => el.textContent.trim() === title)
          .click(),
      title,
    )
    await page.waitForSelector('.book-reader')
  }
  await open('原创在线书')
  assert.match(await page.$eval('.reader-article', (el) => el.textContent), /原创在线正文/)
  await page.evaluate(() =>
    [...document.querySelectorAll('.reader-footer button')]
      .find((el) => el.textContent.trim() === '下一页')
      .click(),
  )
  await page.waitForFunction(() =>
    JSON.parse(localStorage.getItem('mix-os-books-v1')).some(
      (book) => book.source === 'online' && book.page === 1,
    ),
  )
  await page.click('.back-button')
  await page.click('.library-book .want-button')
  await page.reload({ waitUntil: 'networkidle0' })
  await page.waitForSelector('.library-book')
  await open('原创在线书')
  assert.match(await page.$eval('.reader-footer', (el) => el.textContent), /2/)
  await page.click('.back-button')
  await open('在线图文书')
  await page.waitForFunction(() =>
    [...document.querySelectorAll('.reader-image img')].some(
      (img) => img.complete && img.naturalWidth > 0,
    ),
  )
  assert.match(await page.$eval('.reader-article', (el) => el.textContent), /图文结尾/)
  await page.click('.reader-end button')
  await page.click('.back-button')
  await bookNav('已读完')
  assert.equal(await page.$$('.library-book').then((items) => items.length), 1)
  await bookNav('在线图书')
  for (const [theme, width] of [
    ['light', 1440],
    ['dark', 1440],
    ['light', 375],
    ['dark', 375],
  ]) {
    await page.setViewport({ width, height: 1000 })
    await page.evaluate(async (theme) => {
      const { publicStore } = await import('/src/stores/public.ts')
      publicStore().switchTheme(theme)
    }, theme)
    assert.ok(await page.$eval('.books-main', (el) => el.scrollWidth <= el.clientWidth + 1))
    assert.ok(
      await page.$$eval('.books-nav button > span', (nodes) =>
        nodes.every((node) => node.getBoundingClientRect().height < 30),
      ),
      'navigation labels stay on one line',
    )
    assert.ok(
      await page.$eval(
        '.import-button',
        (node) =>
          node.getBoundingClientRect().height < 52 && node.getBoundingClientRect().width > 80,
      ),
      'import button is readable',
    )
    await page.$eval('.books-scroll', (el) => {
      el.scrollTop = el.scrollHeight
      if (el.scrollHeight > el.clientHeight && el.scrollTop === 0)
        throw Error('scroll inaccessible')
      el.scrollTop = 0
    })
    await page.screenshot({ path: path.join(output, 'books-' + theme + '-' + width + '.png') })
    await switchApp('管理图书')
    await menu('图书管理')
    await page.waitForSelector('.manager-table tbody tr')
    assert.ok(await page.$eval('.panel-main', (el) => el.scrollWidth <= el.clientWidth + 1))
    await page.screenshot({ path: path.join(output, 'manager-' + theme + '-' + width + '.png') })
    await switchApp('图书应用')
  }
  await page.setViewport({ width: 1440, height: 1000 })
  await switchApp('管理图书')
  const edit = async (title) => {
    await page.evaluate(
      (title) =>
        [...document.querySelectorAll('.manager-table tbody tr')]
          .find((row) => row.textContent.includes(title))
          .querySelector('.manager-actions button')
          .click(),
      title,
    )
    await page.waitForSelector('.manager-dialog[open]')
  }
  await edit('原创在线书')
  await page.select('.manager-dialog select[name="status"]', 'disabled')
  await page.click('.manager-dialog button[type="submit"]')
  await page.waitForSelector('.manager-dialog[open]', { hidden: true })
  await switchApp('图书应用')
  await bookNav('在线图书')
  await page.waitForFunction(() => document.querySelectorAll('.library-book').length === 1)
  await switchApp('管理图书')
  await edit('原创在线书')
  await page.select('.manager-dialog select[name="status"]', 'active')
  await page.click('.manager-dialog button[type="submit"]')
  await page.waitForSelector('.manager-dialog[open]', { hidden: true })
  await switchApp('图书应用')
  await page.waitForFunction(() => document.querySelectorAll('.library-book').length === 2)
  await open('原创在线书')
  await page.click('.back-button')
  await switchApp('管理图书')
  await page.evaluate(() =>
    [...document.querySelectorAll('.manager-table tbody tr')]
      .find((row) => row.textContent.includes('原创在线书'))
      .querySelector('.danger-text')
      .click(),
  )
  await page.waitForSelector('.manager-dialog[open]')
  await page.click('.manager-dialog button[type="submit"]')
  await page.waitForSelector('.manager-dialog[open]', { hidden: true })
  assert.equal((await fetch(apiBase + txtItem.url)).status, 404)
  await switchApp('图书应用')
  await page.waitForFunction(() => document.querySelectorAll('.library-book').length === 1)
  let fail = true
  await page.setRequestInterception(true)
  page.on('request', (request) => {
    if (fail && new URL(request.url()).pathname === '/api/books')
      void request.respond({
        status: 503,
        contentType: 'application/json',
        body: JSON.stringify({ data: { code: 503, message: '测试：图书服务暂不可用' } }),
      })
    else void request.continue()
  })
  await page.click('.refresh-button')
  await page.waitForSelector('.books-online-error')
  fail = false
  await page.click('.books-online-error button')
  await page.waitForSelector('.books-online-error', { hidden: true })
  await api('admin/books/' + mobiItem.id, { method: 'DELETE' })
  await page.click('.refresh-button')
  await page.waitForFunction(() =>
    document.querySelector('.books-empty h3')?.textContent.includes('暂无图书'),
  )
  assert.deepEqual(errors, [])
  console.log(
    'Online books UI passed: empty library, admin TXT/MOBI+cover uploads, real public catalog, reading/chapters/images, persisted progress, bookmarks, finish, status changes, deletion cleanup, error retry and light/dark/mobile layouts.',
  )
  console.log('Screenshots: ' + output)
} finally {
  await browser?.close()
  await frontend?.close()
  if (apiServer) await new Promise((done) => apiServer.close(done))
  service?.close()
  if (previousTarget === undefined) delete process.env.API_PROXY_TARGET
  else process.env.API_PROXY_TARGET = previousTarget
  assert.ok(
    path.resolve(temporary).startsWith(path.resolve(tmpdir())) &&
      temporary.includes('mix-books-ui-'),
  )
  await fs.rm(temporary, { recursive: true, force: true })
}

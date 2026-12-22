import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import { tmpdir } from 'node:os'
import { once } from 'node:events'
import { pathToFileURL } from 'node:url'
import puppeteer from 'puppeteer-core'
import { createServer } from 'vite'

const backend = path.resolve(process.argv[2] ?? '../mix-blog-server')
const { createApp } = await import(pathToFileURL(path.join(backend, 'src/app.js')))
const { loadConfig } = await import(pathToFileURL(path.join(backend, 'src/config.js')))
const { tokenHash } = await import(pathToFileURL(path.join(backend, 'src/security.js')))
const temporary = await fs.mkdtemp(path.join(tmpdir(), 'mix-about-ui-'))
const output = path.resolve('artifacts/about')
await fs.mkdir(output, { recursive: true })
let service, apiServer, frontend, browser
const previousTarget = process.env.API_PROXY_TARGET
const failures = []
try {
  service = await createApp({
    ...loadConfig({}),
    databasePath: ':memory:',
    uploadDir: path.join(temporary, 'uploads'),
    corsOrigins: ['http://127.0.0.1:5192'],
  })
  const now = new Date().toISOString()
  const token = 'a'.repeat(64)
  service.db
    .prepare(
      'INSERT INTO users (id, email, password_hash, user_name, role, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    )
    .run(
      'fixture-admin',
      'fixture@example.com',
      'fixture-only-not-a-password-hash',
      '测试管理员',
      'admin',
      now,
      now,
    )
  service.db
    .prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)')
    .run(tokenHash(token), 'fixture-admin', Date.now() + 3600000)
  apiServer = service.app.listen(0, '127.0.0.1')
  await once(apiServer, 'listening')
  const api = `http://127.0.0.1:${apiServer.address().port}`
  process.env.API_PROXY_TARGET = api
  frontend = await createServer({
    logLevel: 'error',
    cacheDir: 'node_modules/.tmp/about-ui-cache',
    server: { host: '127.0.0.1', port: 5192, strictPort: true, open: false },
  })
  await frontend.listen()
  const executablePath =
    process.env.CHROME_PATH ||
    (process.platform === 'win32'
      ? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
      : '/usr/bin/google-chrome')
  browser = await puppeteer.launch({
    executablePath,
    headless: true,
    args: ['--no-sandbox', '--disable-extensions'],
  })
  const page = await browser.newPage()
  page.on('pageerror', (error) => failures.push(error.message))
  const open = async (mode, theme = 'light', width = 1440) => {
    await page.setViewport({ width, height: 1050, deviceScaleFactor: 1 })
    await page.goto(`http://127.0.0.1:5192/tests/fixtures/about.html?mode=${mode}&theme=${theme}`, {
      waitUntil: 'networkidle0',
    })
    if (mode !== 'editor') await page.waitForSelector('.about-hero h1')
    if (mode !== 'public') {
      await page.waitForSelector('.panel-navigation')
      await page.$$eval('.panel-navigation button', (nodes) =>
        nodes.find((node) => node.textContent.trim() === '关于页面').click(),
      )
      await page.waitForSelector('.about-editor-form')
    }
    await page.evaluate(() => document.fonts.ready)
  }
  for (const [theme, width] of [
    ['light', 1440],
    ['dark', 1440],
    ['light', 375],
    ['light', 768],
    ['light', 1024],
  ]) {
    await open('public', theme, width)
    assert.equal(
      await page.$eval('.about-page', (element) => element.scrollWidth <= element.clientWidth + 1),
      true,
    )
    assert.equal(
      await page.$$eval('.about-page img', (images) =>
        images.every((image) => image.complete && image.naturalWidth > 0),
      ),
      true,
    )
    await page.screenshot({ path: path.join(output, `about-${theme}-${width}.png`) })
  }
  await open('editor')
  await page.screenshot({ path: path.join(output, 'about-editor.png') })
  await open('editor', 'dark', 390)
  assert.equal(
    await page.$eval(
      '.control-panel-window .os-window__btn img',
      (element) => getComputedStyle(element).filter,
    ),
    'none',
  )
  assert.equal(
    await page.$eval('.about-editor', (element) => element.scrollWidth <= element.clientWidth + 1),
    true,
  )
  await page.screenshot({ path: path.join(output, 'about-editor-dark-390.png') })
  await open('both', 'light', 1700)
  const inputSelector = '.about-editor-section[aria-label="个人与介绍"] label input'
  await page.locator(inputSelector).fill('Published from editor')
  const pngPath = path.join(temporary, 'cover.png')
  await fs.writeFile(
    pngPath,
    Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aM9sAAAAASUVORK5CYII=',
      'base64',
    ),
  )
  const upload = await page.$('.about-editor-section[aria-label="个人与介绍"] input[type="file"]')
  await upload.uploadFile(pngPath)
  await page.click('.about-editor-primary')
  await page.waitForFunction(() =>
    document.querySelector('.about-editor-feedback').textContent.includes('已保存，'),
  )
  const saved = (await fetch(`${api}/api/about`).then((response) => response.json())).data.data
  assert.equal(saved.content.profile.name, 'Published from editor')
  await page.waitForFunction(
    () =>
      document.querySelector('.about-person strong').textContent.trim() === 'Published from editor',
  )
  assert.match(saved.content.profile.coverUrl, /^\/uploads\/about\//)
  await page.locator(inputSelector).fill('Unsaved local name')
  saved.content.profile.name = 'Another admin'
  assert.equal(
    (
      await fetch(`${api}/api/admin/about`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(saved),
      })
    ).status,
    200,
  )
  await page.click('.about-editor-primary')
  await page.waitForFunction(() =>
    document.querySelector('.about-editor-error')?.textContent.includes('其他管理员'),
  )
  assert.equal(await page.$eval(inputSelector, (element) => element.value), 'Unsaved local name')
  assert.deepEqual(failures, [])
  console.log(
    'Verified: light/dark/narrow layouts, images, admin navigation, upload, save, live public refresh and conflict preservation; no page errors',
  )
  console.log(`Screenshots: ${output}`)
} finally {
  await browser?.close()
  await frontend?.close()
  if (apiServer) await new Promise((resolve) => apiServer.close(resolve))
  service?.close()
  if (previousTarget === undefined) delete process.env.API_PROXY_TARGET
  else process.env.API_PROXY_TARGET = previousTarget
  assert.ok(
    temporary.startsWith(path.resolve(tmpdir())) &&
      path.basename(temporary).startsWith('mix-about-ui-'),
  )
  await fs.rm(temporary, { recursive: true, force: true })
}

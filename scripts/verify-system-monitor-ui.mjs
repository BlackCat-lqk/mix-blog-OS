import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import { tmpdir } from 'node:os'
import { pathToFileURL } from 'node:url'
import { once } from 'node:events'
import puppeteer from 'puppeteer-core'
import { createServer } from 'vite'

const backend = path.resolve(process.argv[2] ?? '../mix-blog-server')
const { createApp } = await import(pathToFileURL(path.join(backend, 'src/app.js')))
const { loadConfig } = await import(pathToFileURL(path.join(backend, 'src/config.js')))
const { tokenHash } = await import(pathToFileURL(path.join(backend, 'src/security.js')))
const temporary = await fs.mkdtemp(path.join(tmpdir(), 'mix-system-ui-'))
const output = path.resolve('artifacts/glass/system-monitor')
await fs.mkdir(output, { recursive: true })
let service, apiServer, frontend, browser
const previousTarget = process.env.API_PROXY_TARGET
const errors = []
try {
  service = await createApp({
    ...loadConfig({}),
    databasePath: ':memory:',
    uploadDir: path.join(temporary, 'uploads'),
  })
  const now = new Date().toISOString(),
    token = 'd'.repeat(64)
  service.db
    .prepare(
      'INSERT INTO users (id,email,password_hash,user_name,role,created_at,updated_at) VALUES (?,?,?,?,?,?,?)',
    )
    .run(
      'system-ui-admin',
      'metrics@example.test',
      'fixture-only',
      '指标测试管理员',
      'admin',
      now,
      now,
    )
  service.db
    .prepare('INSERT INTO sessions (token_hash,user_id,expires_at) VALUES (?,?,?)')
    .run(tokenHash(token), 'system-ui-admin', Date.now() + 3600000)
  apiServer = service.app.listen(0, '127.0.0.1')
  await once(apiServer, 'listening')
  process.env.API_PROXY_TARGET = `http://127.0.0.1:${apiServer.address().port}`
  frontend = await createServer({
    logLevel: 'error',
    cacheDir: 'node_modules/.tmp/system-ui-cache',
    server: { host: '127.0.0.1', port: 5200, strictPort: true, open: false },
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
  let mode = 'live',
    metrics,
    metricsRequests = 0
  await page.setRequestInterception(true)
  page.on('request', (request) => {
    if (!request.url().includes('/api/admin/system/metrics')) {
      void request.continue()
      return
    }
    metricsRequests++
    if (mode === 'error')
      void request.respond({
        status: 503,
        contentType: 'application/json',
        body: JSON.stringify({ data: { code: 503, message: '测试：暂时无法读取指标' } }),
      })
    else if (mode === 'partial')
      void request.respond({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            code: 200,
            data: {
              ...metrics,
              sampledAt: new Date().toISOString(),
              cpu: { ...metrics.cpu, usagePercent: null },
              memory: null,
              disks: [],
              warnings: ['测试：内存和磁盘暂不可用'],
            },
          },
        }),
      })
    else void request.continue()
  })
  const initialResponse = await fetch(process.env.API_PROXY_TARGET + '/api/admin/system/metrics', {
    headers: { Authorization: 'Bearer ' + token },
  })
  assert.equal(initialResponse.status, 200)
  metrics = (await initialResponse.json()).data.data
  await page.setViewport({ width: 1440, height: 1050 })
  await page.goto('http://127.0.0.1:5200/', { waitUntil: 'networkidle0' })
  assert.equal(metricsRequests, 0, '未打开系统看板时不采集')
  await page.evaluate(
    async (credential) => {
      const { useUserInfoStore } = await import('/src/stores/userInfo.ts')
      useUserInfoStore().setUserInfo(credential)
    },
    {
      token,
      user: {
        _id: 'system-ui-admin',
        email: 'metrics@example.test',
        userName: '指标测试管理员',
        role: 'admin',
        status: 'active',
        isLogin: true,
      },
    },
  )
  await page.$$eval('.app-item', (nodes) =>
    nodes.find((node) => node.textContent.trim() === '控制面板').click(),
  )
  await page.waitForSelector('.panel-navigation')
  assert.equal(metricsRequests, 0)
  await page.$$eval('.panel-navigation button', (nodes) =>
    nodes.find((node) => node.textContent.trim() === '系统监控').click(),
  )
  await page.waitForFunction(
    () =>
      document.querySelectorAll('.metric-card strong').length === 3 &&
      !document.querySelector('.metric-card strong').textContent.includes('—'),
    { timeout: 15000 },
  )
  assert.ok(metrics.cpu.usagePercent >= 0 && metrics.cpu.usagePercent <= 100)
  assert.ok(metrics.memory.totalBytes > 0)
  assert.ok(metrics.disks.length > 0)
  await page.click('.control-panel-window .os-window__btn[aria-label="最大化"]')
  await page.waitForSelector('.os-window--maximized')
  await page.waitForSelector('.system-monitor__plot polyline', { timeout: 14000 })
  await page.click('.system-monitor__toolbar input')
  await page.waitForFunction(() => !document.querySelector('.system-monitor__refresh').disabled)
  const previous = await page.$$eval('.metric-card strong', (nodes) =>
    nodes.map((node) => node.textContent),
  )
  mode = 'error'
  await page.click('.system-monitor__refresh')
  await page.waitForSelector('.system-monitor__error')
  assert.deepEqual(
    await page.$$eval('.metric-card strong', (nodes) => nodes.map((node) => node.textContent)),
    previous,
  )
  assert.match(
    await page.$eval('.system-monitor__error', (node) => node.textContent),
    /上次成功采样/,
  )
  mode = 'partial'
  await page.click('.system-monitor__refresh')
  await page.waitForSelector('.system-monitor__warnings')
  assert.ok(
    (
      await page.$$eval('.metric-card strong', (nodes) => nodes.map((node) => node.textContent))
    ).every((value) => value === '—'),
  )
  mode = 'live'
  await page.click('.system-monitor__refresh')
  await page.waitForFunction(
    () => !document.querySelector('.metric-card strong').textContent.includes('—'),
  )
  for (const [theme, width, height] of [
    ['light', 1440, 1050],
    ['dark', 1440, 1050],
    ['light', 768, 1024],
    ['dark', 375, 812],
  ]) {
    await page.setViewport({ width, height })
    await page.evaluate(
      async (value) => (await import('/src/stores/public.ts')).publicStore().switchTheme(value),
      theme,
    )
    await page.waitForFunction(() => {
      const window = document.querySelector('.os-window')
      const viewport = document.querySelector('.system-monitor')
      return (
        window.getBoundingClientRect().right <= innerWidth + 1 &&
        viewport.scrollWidth <= viewport.clientWidth + 1
      )
    })
    await page.evaluate(
      () =>
        new Promise((resolve) => {
          let previous = '',
            stable = 0
          const sample = () => {
            const colors = ['.os-window', '.os-window__content', '.system-monitor']
              .map((selector) => {
                const style = getComputedStyle(document.querySelector(selector))
                return style.backgroundColor + style.color
              })
              .join('|')
            stable = colors === previous ? stable + 1 : 0
            previous = colors
            if (stable >= 6) resolve()
            else requestAnimationFrame(sample)
          }
          sample()
        }),
    )
    await page.$eval('.system-monitor', (node) => {
      node.scrollTop = 0
    })
    await page.screenshot({ path: path.join(output, `system-${theme}-${width}.png`) })
    await page.$eval('.system-monitor__scope', (node) => node.scrollIntoView({ block: 'center' }))
    assert.equal(
      await page.$eval('.system-monitor', (node) =>
        node.scrollHeight > node.clientHeight ? node.scrollTop > 0 : true,
      ),
      true,
    )
  }
  await page.setViewport({ width: 1440, height: 1050 })
  await page.waitForFunction(
    () => document.querySelector('.panel-sidebar').getBoundingClientRect().width > 0,
  )
  await page.$$eval('.panel-navigation button', (nodes) =>
    nodes.find((node) => node.textContent.trim() === '用户管理').click(),
  )
  await page.waitForSelector('.users')
  assert.equal(await page.$('.system-monitor'), null)
  assert.deepEqual(errors, [])
  console.log(
    'System monitor UI: actual authenticated backend CPU/memory/disk, trend refresh, stale and partial states, light/dark, mobile scroll and navigation passed.',
  )
} finally {
  await browser?.close()
  await frontend?.close()
  if (apiServer) await new Promise((done) => apiServer.close(done))
  service?.close()
  if (previousTarget === undefined) delete process.env.API_PROXY_TARGET
  else process.env.API_PROXY_TARGET = previousTarget
  assert.ok(
    path.resolve(temporary).startsWith(path.resolve(tmpdir())) &&
      temporary.includes('mix-system-ui-'),
  )
  await fs.rm(temporary, { recursive: true, force: true })
}

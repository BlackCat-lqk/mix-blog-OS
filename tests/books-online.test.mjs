import test from 'node:test'
import assert from 'node:assert/strict'
import { loadProject } from './helpers/modules.mjs'
const library = loadProject('src/views/Books/library.ts')
const record = (extra = {}) => ({
  id: 'book-1',
  title: '在线图书',
  author: '作者',
  category: '文学',
  coverUrl: '',
  url: 'https://example.test/book.txt',
  format: 'txt',
  description: '',
  status: 'active',
  sortOrder: 0,
  createdAt: '2026-12-01T00:00:00Z',
  updatedAt: '2026-12-01T00:00:00Z',
  ...extra,
})
function fixture() {
  let item = record(),
    list = [item]
  const calls = [],
    removed = []
  const api = loadProject('src/views/Books/online.ts', {
    '@/utils/request': {
      __esModule: true,
      default: {
        get: async (path, options) => {
          calls.push({ path, options })
          return { data: { data: { item } } }
        },
      },
    },
    '@/server/content': {
      getAllContent: async (...args) => {
        calls.push(args)
        return list
      },
    },
    './library': library,
    './bookImages': { removeBookImages: async (id) => removed.push(id) },
  })
  return {
    api,
    calls,
    removed,
    setItem: (value) => {
      item = value
    },
    setList: (value) => {
      list = value
    },
  }
}
test('在线列表使用真实内容资源并拒绝无效格式或危险地址', async () => {
  const f = fixture()
  assert.equal((await f.api.loadOnlineBooks()).length, 1)
  assert.equal(f.calls[0][0], 'books')
  for (const patch of [
    { url: 'javascript:alert(1)' },
    { url: '//example.test/book.txt' },
    { format: 'epub' },
    { status: 'disabled' },
    { title: '' },
    { updatedAt: 'bad' },
    { createdAt: 'bad' },
    { url: 'https://user:pass@example.test/book.txt' },
  ])
    assert.equal(f.api.validOnlineBook(record(patch)), false)
  f.setList([record({ format: 'mobi' })])
  await assert.rejects(f.api.loadOnlineBooks(), /格式不正确/)
})
test('在线元数据更新保留个人进度；文件版本变化清理内存正文引用', () => {
  const f = fixture(),
    first = f.api.onlineBook(record())
  const saved = {
    ...first,
    text: '缓存正文',
    page: 4,
    pageCount: 10,
    started: true,
    want: true,
    imageKey: 'temporary',
  }
  assert.equal(f.api.onlineBook(record(), saved).text, '缓存正文')
  const changed = f.api.onlineBook(record({ updatedAt: '2026-12-02T00:00:00Z' }), saved)
  assert.equal(changed.text, '')
  assert.equal(changed.imageKey, undefined)
  assert.equal(changed.page, 4)
  assert.equal(changed.want, true)
})
test('按需读取先验证图书仍公开，下载受大小限制，不向文件站点发送凭证', async (t) => {
  const f = fixture(),
    calls = []
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push({ url, options })
    return new Response('第一章\n\n原创正文。', { headers: { 'content-type': 'text/plain' } })
  })
  const controller = new AbortController()
  const book = await f.api.readOnlineBook(
    { ...f.api.onlineBook(record()), page: 99 },
    controller.signal,
  )
  assert.equal(book.title, '在线图书')
  assert.equal(book.source, 'online')
  assert.equal(book.page, 0)
  assert.match(book.text, /原创正文/)
  assert.equal(calls[0].options.credentials, 'omit')
  assert.equal(calls[0].options.signal, controller.signal)
  assert.equal(f.calls[0].path, '/books/book-1')
  f.setItem(record({ id: 'other' }))
  await assert.rejects(f.api.readOnlineBook(book, controller.signal), /格式不正确/)
  assert.equal(calls.length, 1)
})
test('HTML 回退、HTTP 错误、超大头部和超大分块响应均不会当图书打开；取消后不下载', async (t) => {
  const f = fixture(),
    book = f.api.onlineBook(record()),
    controller = new AbortController()
  let response
  t.mock.method(globalThis, 'fetch', async () => response)
  response = new Response('<html></html>', { headers: { 'content-type': 'text/html' } })
  await assert.rejects(f.api.readOnlineBook(book, controller.signal), /返回了网页/)
  response = new Response('missing', { status: 404 })
  await assert.rejects(f.api.readOnlineBook(book, controller.signal), /404/)
  response = new Response('x', { headers: { 'content-length': String(512 * 1024 + 1) } })
  await assert.rejects(f.api.readOnlineBook(book, controller.signal), /大小限制/)
  response = new Response(new Uint8Array(512 * 1024 + 1))
  await assert.rejects(f.api.readOnlineBook(book, controller.signal), /大小限制/)
  controller.abort()
  await assert.rejects(f.api.readOnlineBook(book, controller.signal), { name: 'AbortError' })
})

test('图书管理表单按格式校验文件及地址，并保留未替换的本地资源', () => {
  const { contentPayload, fileRules, contentManagers } = loadProject(
    'src/views/ControlPanel/contentManagement.ts',
  )
  const values = {
    title: '图书',
    author: '作者',
    category: '',
    format: 'txt',
    url: '',
    coverUrl: '',
    description: '',
    status: 'active',
    sortOrder: '0',
  }
  const file = new File(['正文'], 'book.txt')
  const payload = contentPayload('books', values, { book: file })
  assert.ok(payload instanceof FormData)
  assert.equal(payload.get('book'), file)
  assert.equal(payload.get('format'), 'txt')
  const field = contentManagers.books.fields.find((field) => field.key === 'url')
  assert.deepEqual(fileRules('books', field, { format: 'mobi' }), { accept: '.mobi', limit: 20 })
  assert.throws(
    () => contentPayload('books', values, { book: new File(['x'], 'book.mobi') }),
    /格式不支持/,
  )
  assert.throws(
    () => contentPayload('books', { ...values, url: 'https://example.test/book.mobi' }, {}),
    /扩展名/,
  )
  const url = '/uploads/books/00000000-0000-4000-8000-000000000000.txt'
  assert.equal(contentPayload('books', { ...values, url }, {}, { url }).url, url)
})

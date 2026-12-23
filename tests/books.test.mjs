import { loadProject as load } from './helpers/modules.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'

import { testBooks } from './fixtures/book.mjs'
const library = load('src/views/Books/library.ts')
function storage(t, stored = null) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  let value = stored
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: () => value,
      setItem: (_key, next) => {
        value = next
      },
    },
  })
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous)
    else delete globalThis.localStorage
  })
  return () => value
}

test('长文本分页保留所有字符、段落和完整的 Unicode 字符', () => {
  const text = `${'春'.repeat(800)}\n\n${'🌿'.repeat(900)}\n\n最后一段`
  const pages = library.bookPages(text)
  assert(pages.length > 2)
  assert.equal(pages.join('').replace(/\s/g, ''), text.replace(/\s/g, ''))
  assert(pages.every((page) => !page.includes('\uFFFD') && !/[\uD800-\uDBFF]$/.test(page)))
  assert.deepEqual(library.bookPages(''), [''])
  assert.deepEqual(library.bookPages('甲\r\n\r\n乙'), ['甲\n\n乙'])
})

test('阅读进度没有预设值，只有明确标记读完才显示百分之百', () => {
  const book = { ...testBooks[0], text: '甲'.repeat(2500), page: 0 }
  assert.equal(library.bookProgress(book), 0)
  book.started = true
  book.page = 1
  assert(library.bookProgress(book) > 0 && library.bookProgress(book) < 100)
  book.finished = true
  assert.equal(library.bookProgress(book), 100)
})

test('空书库不附带试读；恢复本地书籍与进度，迁移时丢弃旧试读', (t) => {
  storage(t)
  assert.deepEqual(library.loadBooks().books, [])
  const local = {
    ...testBooks[0],
    text: '正文'.repeat(1500),
    page: 1,
    started: true,
    want: true,
    finished: false,
    lastRead: 123,
  }
  const legacy = { ...testBooks[1], id: 'moonlight', source: 'sample' }
  library.saveBooks([legacy, local])
  const restored = library.loadBooks()
  assert.equal(restored.books.length, 1)
  assert.equal(restored.books[0].id, local.id)
  assert.equal(restored.books[0].page, 1)
  assert.equal(restored.books[0].want, true)
})

test('损坏存储回到空书库，写入失败明确报错', (t) => {
  storage(t, '{broken')
  assert.match(library.loadBooks().error, /无法读取/)
  assert.equal(library.loadBooks().books.length, 0)
  globalThis.localStorage.setItem = () => {
    throw new Error('Quota exceeded')
  }
  assert.throws(() => library.saveBooks(testBooks), /保存失败/)
})

test('在线书只持久化资料和进度，不保存正文或临时图片；恢复页码不归零', (t) => {
  const raw = storage(t)
  const online = {
    ...testBooks[0],
    id: 'online-1',
    source: 'online',
    text: '正文'.repeat(2500),
    page: 3,
    started: true,
    images: [{ id: 'record-2', alt: '' }],
    imageKey: 'temporary',
    remoteId: '1',
  }
  library.saveBooks([online])
  const saved = JSON.parse(raw())[0]
  assert.equal(saved.text, '')
  assert.equal(saved.imageKey, undefined)
  assert.equal(saved.images, undefined)
  assert.ok(saved.pageCount > 3)
  const restored = library.loadBooks().books[0]
  assert.equal(restored.page, 3)
  assert.equal(restored.started, true)
  assert.equal(library.bookProgress(restored), Math.round((3 / saved.pageCount) * 100))
})

test('导入只接收大小合规、非空且编码正确的 TXT，保留文字为纯文本', async () => {
  const file = new File(['\uFEFF<script>纯文本</script>\r\n\r\n下一段'], '我的阅读.TXT')
  const book = await library.importTextBook(file)
  assert.equal(book.title, '我的阅读')
  assert.equal(book.source, 'local')
  assert.equal(book.started, false)
  assert.equal(book.text, '<script>纯文本</script>\n\n下一段')
  assert.match(book.id, /^local-/)
  await assert.rejects(library.importTextBook(new File([''], 'empty.txt')), /文件为空/)
  await assert.rejects(library.importTextBook(new File(['hello'], 'book.epub')), /\.txt/)
  await assert.rejects(library.importTextBook(new File(['\uFFFD'], 'bad.txt')), /UTF-8/)
  await assert.rejects(library.importTextBook(new File(['\0'], 'binary.txt')), /UTF-8/)
  await assert.rejects(
    library.importTextBook(new File([new Uint8Array(library.maxBookBytes + 1)], 'large.txt')),
    /512 KB/,
  )
})

test('统一导入入口保留 TXT 兼容性，拒绝未知格式和已经取消的任务', async () => {
  const book = await library.importLocalBook(new File(['正文'], 'book.txt'))
  assert.equal(book.format, 'txt')
  assert.equal(book.text, '正文')
  await assert.rejects(library.importLocalBook(new File(['text'], 'other.epub')), /\.txt 或 \.mobi/)
  const controller = new AbortController()
  controller.abort()
  await assert.rejects(library.importLocalBook(new File(['text'], 'book.txt'), controller.signal), {
    name: 'AbortError',
  })
})

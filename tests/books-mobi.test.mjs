import { loadProject as load } from './helpers/modules.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'

import * as parser from '@lingo-reader/mobi-parser'
import * as Vue from 'vue'
import { createMobiFixture, sampleMobiImage } from './fixtures/create-mobi.mjs'

const headers = load('src/views/Books/mobiHeaders.ts')
const imageResources = load('src/views/Books/mobiImages.ts', { './mobiHeaders': headers })
const { parseMobi } = load('src/views/Books/parseMobi.ts', {
  '@lingo-reader/mobi-parser': parser,
  './mobiHeaders': headers,
  './mobiImages': imageResources,
})
const data = load('src/views/Books/data.ts')
const library = load('src/views/Books/library.ts', { './data': data })

test('翻页不重新读取图片，切书和卸载释放 URL，迟到的读取不创建失效 URL', async (t) => {
  const requests = []
  const created = [],
    revoked = []
  t.mock.method(URL, 'createObjectURL', () => {
    const url = `blob:test-${created.length}`
    created.push(url)
    return url
  })
  t.mock.method(URL, 'revokeObjectURL', (url) => revoked.push(url))
  const { useBookImages } = load('src/views/Books/useBookImages.ts', {
    vue: Vue,
    './bookImages': { loadBookImages: () => new Promise((resolve) => requests.push(resolve)) },
  })
  const book = Vue.shallowRef({
    ...data.sampleBooks[0],
    id: 'images-one',
    images: [{ id: 'record-2', alt: '' }],
  })
  let state
  const renderer = Vue.createRenderer({
    createComment: () => ({}),
    insert() {},
    remove() {},
    parentNode: () => null,
    nextSibling: () => null,
  })
  const app = renderer.createApp({
    setup() {
      state = useBookImages(() => book.value)
      return () => null
    },
  })
  app.mount({})
  t.after(() => app.unmount())
  const settle = async () => {
    for (let i = 0; i < 4; i++) {
      await Promise.resolve()
      await Vue.nextTick()
    }
  }
  assert.equal(requests.length, 1)
  requests[0]({ 'record-2': new Blob([sampleMobiImage], { type: 'image/png' }) })
  await settle()
  assert.equal(state.urls.value['record-2'], 'blob:test-0')
  book.value = { ...book.value, page: 1 }
  await settle()
  assert.equal(requests.length, 1)
  assert.deepEqual(revoked, [])
  book.value = { ...book.value, id: 'images-two' }
  await settle()
  assert.equal(requests.length, 2)
  assert.deepEqual(revoked, ['blob:test-0'])
  app.unmount()
  requests[1]({ 'record-2': new Blob([sampleMobiImage], { type: 'image/png' }) })
  await settle()
  assert.equal(created.length, 1)
  assert.deepEqual(state.urls.value, {})
})

test('MOBI 插图按资源索引提取，重复引用复用同一图片，零偏移封面正确识别', async () => {
  const bytes = createMobiFixture({
    images: [sampleMobiImage],
    coverOffset: 0,
    rawText:
      '<html><body><h1>图文阅读</h1><p>图片前</p><img recindex="00001" alt="树林"><mbp:pagebreak/><h2>下一章</h2><img recindex=1 alt="同一张图"><p>图片后</p></body></html>',
  })
  const result = await parseMobi(bytes)
  assert.equal(result.images.length, 1)
  assert.equal(result.coverImage, result.images[0].id)
  assert.equal(result.images[0].blob.type, 'image/png')
  assert.deepEqual(new Uint8Array(await result.images[0].blob.arrayBuffer()), sampleMobiImage)
  assert.ok(
    result.sections.every((section) =>
      section.html.includes(`data-mobi-image="${result.images[0].id}"`),
    ),
  )
  assert.match(result.sections[0].html, /alt="树林"/)
})

test('外部图片地址不联网读取，越界和非图片资源不会当作图片导入', async (t) => {
  const network = t.mock.method(globalThis, 'fetch', () => {
    throw new Error('Unexpected network')
  })
  const bytes = createMobiFixture({
    images: [new TextEncoder().encode('<script>not an image</script>')],
    rawText:
      '<html><body><p>文字</p><img src="https://example.test/image.png"><img recindex="1"><img recindex="999"></body></html>',
  })
  const result = await parseMobi(bytes)
  assert.equal(result.images.length, 0)
  assert.equal(network.mock.callCount(), 0)
  assert.ok(!result.sections[0].html.includes('data-mobi-image'))
  assert.equal(imageResources.bookImageType(new TextEncoder().encode('<svg></svg>')), undefined)
})

test('真实解析未压缩和 PalmDOC 压缩的 MOBI，保留中文元数据与章节顺序', async () => {
  for (const compression of [1, 2]) {
    const bytes = createMobiFixture({ compression })
    const info = headers.inspectMobi(bytes)
    assert.equal(info.kf8, false)
    const book = await parseMobi(bytes)
    assert.equal(book.title, 'MOBI 阅读测试')
    assert.equal(book.author, 'Books 测试作者')
    assert.equal(book.sections.length, 2)
    assert.match(book.sections[0].html, /第一章 春天/)
    assert.match(book.sections[0].html, /你好，世界！/)
    assert.match(book.sections[1].html, /第二章 阅读/)
    assert.match(book.sections[1].html, /故事结束，谢谢阅读。/)
    assert.ok(book.sections.every((section) => !section.html.includes('\uFFFD')))
  }
})

test('没有 EXTH 的旧文件补充空元数据块，保留偏移与正文且不改变输入', async () => {
  const bytes = createMobiFixture({ metadata: false })
  const original = bytes.slice()
  const prepared = headers.prepareMobi(bytes)
  assert.equal(prepared.bytes.length, bytes.length + 12)
  assert.equal(headers.inspectMobi(prepared.bytes).hasExth, true)
  assert.deepEqual(bytes, original)
  const book = await parseMobi(bytes)
  assert.equal(book.title, 'MOBI 阅读测试')
  assert.equal(book.author, '')
  assert.match(book.sections[0].html, /你好，世界！/)
  assert.match(book.sections[1].html, /故事结束，谢谢阅读。/)
})

test('Windows-1252 正文正确解码西文字符', async () => {
  const before = new TextEncoder().encode('<html><body><h1>Latin</h1><p>caf')
  const after = new TextEncoder().encode(' &amp; tea.</p></body></html>')
  const rawText = new Uint8Array([...before, 0xe9, ...after])
  const book = await parseMobi(createMobiFixture({ encoding: 1252, rawText }))
  assert.match(book.sections[0].html, /café &amp; tea/)
})

test('SVG 容器中的位图插图会转为可阅读图片，不丢失其资源引用', async () => {
  const bytes = createMobiFixture({
    images: [sampleMobiImage],
    rawText:
      '<html><body><svg viewBox="0 0 160 100"><image recindex="1" width="160" height="100" /></svg><p>插图说明</p></body></html>',
  })
  const result = await parseMobi(bytes)
  assert.equal(result.images.length, 1)
  assert.match(result.sections[0].html, /<img data-mobi-image="record-2"/)
  assert.ok(!result.sections[0].html.includes('<svg'))
})

test('随机二进制、伪装扩展名、截断与越界记录不会交给内容解析器', () => {
  assert.throws(() => headers.inspectMobi(new Uint8Array(0)), /损坏/)
  assert.throws(() => headers.inspectMobi(new Uint8Array(150)), /有效的 MOBI/)
  const bytes = createMobiFixture()
  for (const change of [
    (view) => view.setUint16(76, 0xffff),
    (view) => view.setUint32(78, 10),
    (view) => view.setUint32(86, 96),
    (view) => view.setUint16(96 + 8, 0),
    (view) => view.setUint16(96 + 8, 200),
    (view) => view.setUint32(96 + 20, 0xffffffff),
    (view) => view.setUint32(96 + 252, 0xffffffff),
    (view) => view.setUint32(96 + 256, 0xffffffff),
  ]) {
    const broken = bytes.slice()
    change(new DataView(broken.buffer))
    assert.throws(() => headers.inspectMobi(broken), /损坏/)
  }
})

test('加密文件直接提示不支持；未知编码、未知压缩和过大正文明确报错', async () => {
  const encrypted = createMobiFixture()
  new DataView(encrypted.buffer).setUint16(96 + 12, 2)
  assert.throws(() => headers.inspectMobi(encrypted), /加密保护/)
  await assert.rejects(parseMobi(encrypted), /加密保护/)
  assert.throws(() => headers.inspectMobi(createMobiFixture({ compression: 99 })), /压缩格式/)
  assert.throws(() => headers.inspectMobi(createMobiFixture({ encoding: 999 })), /文字编码/)
  const oversized = createMobiFixture()
  new DataView(oversized.buffer).setUint32(96 + 4, headers.maxMobiTextBytes + 1)
  assert.throws(() => headers.inspectMobi(oversized), /4 MB/)
  assert.throws(() => headers.inspectMobi(new Uint8Array(headers.maxMobiFileBytes + 1)), /20 MB/)
})

test('MOBI 章节分页不丢失正文，跳转指向真实章节起始页', () => {
  const first = '第一章\n\n' + '甲'.repeat(1800)
  const second = '第二章\n\n' + '乙'.repeat(600)
  const book = {
    text: first + '\n\n' + second,
    chapters: [
      { title: '第一章', start: 0 },
      { title: '第二章', start: first.length + 2 },
    ],
  }
  const pagination = library.paginateBook(book)
  assert.equal(pagination.chapters[0].page, 0)
  assert.equal(pagination.chapters[1].page, library.bookPages(first).length)
  assert.match(pagination.pages[pagination.chapters[1].page], /^第二章/)
  assert.equal(pagination.pages.join('').replace(/\s/g, ''), book.text.replace(/\s/g, ''))
  assert.deepEqual(library.paginateBook({ text: '旧 TXT' }), { pages: ['旧 TXT'], chapters: [] })
})

test('MOBI 格式、章节、想读和分页进度保存后可恢复，旧 TXT 仍可恢复', (t) => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  let raw
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: () => raw,
      setItem: (_key, value) => {
        raw = value
      },
    },
  })
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous)
    else delete globalThis.localStorage
  })
  const text = '第一章\n\n' + '甲'.repeat(700) + '\n\n第二章\n\n尾声'
  const mobi = {
    ...data.sampleBooks[0],
    id: 'local-mobi',
    source: 'local',
    format: 'mobi',
    text,
    page: 1,
    started: true,
    want: true,
    chapters: [
      { title: '第一章', start: 0 },
      { title: '第二章', start: text.indexOf('第二章') },
    ],
  }
  const oldTxt = { ...data.sampleBooks[1], id: 'local-txt', source: 'local' }
  library.saveBooks([mobi, oldTxt])
  const restored = library.loadBooks().books
  assert.deepEqual(
    restored.find((book) => book.id === mobi.id),
    mobi,
  )
  assert.equal(restored.find((book) => book.id === oldTxt.id).format, 'txt')
  assert.ok(library.bookProgress(mobi) > 0 && library.bookProgress(mobi) < 100)
  const malformed = { ...mobi, chapters: [{ title: '错误偏移', start: 20 }] }
  library.saveBooks([malformed])
  assert.equal(library.loadBooks().books[0].chapters, undefined)
  assert.equal(library.loadBooks().books[0].text, text)
  const illustrated = {
    ...mobi,
    text: '插图前\n\n\uFFFC\n\n插图后',
    chapters: undefined,
    images: [{ id: 'record-2', alt: '树林' }],
    coverImage: 'record-2',
    page: 0,
  }
  library.saveBooks([illustrated])
  const restoredImages = library.loadBooks().books[0]
  assert.deepEqual(restoredImages.images, illustrated.images)
  assert.equal(restoredImages.coverImage, 'record-2')
  assert.equal(
    (
      library
        .paginateBook(restoredImages)
        .pages.join('')
        .match(/\uFFFC/g) ?? []
    ).length,
    1,
  )
  library.saveBooks([{ ...illustrated, images: [{ id: 'https://example.test/image', alt: '' }] }])
  assert.equal(library.loadBooks().books[0].images, undefined)
})

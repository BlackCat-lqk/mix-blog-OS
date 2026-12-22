import { loadProject as load } from './helpers/modules.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'

import * as Vue from 'vue'

const data = load('src/views/Language/articles.ts')
const reading = load('src/views/Language/reading.ts', { './articles': data })
const service = load('src/server/translation.ts')
const translationModule = (request = service.translateBookText) =>
  load('src/views/Language/useLanguageTranslation.ts', {
    vue: Vue,
    '@/server/translation': { ...service, translateBookText: request },
  })
const translation = translationModule()
const deferred = () => {
  let resolve, reject
  const promise = new Promise((a, b) => {
    resolve = a
    reject = b
  })
  return { promise, resolve, reject }
}
function translator(t, request) {
  const suspended = Vue.ref(false)
  const module = translationModule(request)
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
      state = module.useLanguageTranslation(() => suspended.value)
      return () => null
    },
  })
  app.mount({})
  t.after(() => app.unmount())
  return { state, app, suspended }
}

test('A1–C2 每级有两个主题、独立正文与双语注释，所有小测均有有效答案', () => {
  assert.deepEqual(
    data.readingLevels.map((level) => level.id),
    ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'],
  )
  assert.equal(data.articles.length, 12)
  assert.equal(new Set(data.articles.map((article) => article.id)).size, 12)
  for (const level of data.readingLevels) {
    const versions = data.articles.filter((article) => article.level === level.id)
    assert.equal(versions.length, 2)
    assert.equal(new Set(versions.map((article) => article.series)).size, 2)
  }
  for (const series of ['cafe', 'tree']) {
    const versions = data.articles.filter((article) => article.series === series)
    assert.equal(new Set(versions.map((article) => article.paragraphs[0].en)).size, 6)
    assert.ok(reading.wordCount(versions.at(-1)) > reading.wordCount(versions[0]))
  }
  for (const article of data.articles) {
    assert.ok(reading.wordCount(article) >= 60)
    assert.ok(reading.readingMinutes(article) >= 1)
    assert.equal(article.paragraphs.length, 3)
    assert.ok(article.paragraphs.every((p) => p.en.trim() && p.zh.trim()))
    assert.ok(article.vocabulary.every((word) => word.en && word.zh && word.note))
    assert.equal(article.questions.length, 2)
    assert.ok(
      article.questions.every(
        (q) => q.options[q.answer] && q.explanation && new Set(q.options).size === q.options.length,
      ),
    )
  }
})

test('等级、关键词和文章收藏筛选组合生效', () => {
  assert.equal(reading.filterArticles('A1', '').length, 2)
  assert.deepEqual(
    reading.filterArticles('C2', '咖啡').map((article) => article.id),
    ['cafe-c2'],
  )
  assert.deepEqual(
    reading.filterArticles('B1', 'TREE').map((article) => article.id),
    ['tree-b1'],
  )
  assert.equal(reading.filterArticles('A2', '', ['cafe-c2']).length, 0)
  assert.deepEqual(
    reading.filterArticles('A2', '', ['tree-a2']).map((article) => article.id),
    ['tree-a2'],
  )
  assert.equal(reading.filterArticles('B2', '不存在的文章').length, 0)
})

test('阅读位置按文章与等级独立保存，只有显式标记读完才显示 100%', () => {
  const initial = reading.emptyReadingState()
  let state = reading.recordReading(initial, 'cafe-a1', 2, false, 100)
  assert.deepEqual(initial.records, {})
  assert.equal(reading.readingPercent(state, 'cafe-a1'), 67)
  assert.equal(reading.readingPercent(state, 'cafe-a2'), 0)
  state = reading.recordReading(state, 'cafe-a1', 2, true, 200)
  assert.equal(reading.readingPercent(state, 'cafe-a1'), 100)
  state = reading.recordReading(state, 'cafe-a1', 0, false, 300)
  assert.equal(reading.readingPercent(state, 'cafe-a1'), 100)
  assert.equal(state.records['cafe-a1'].paragraph, 0)
  for (const [id, position] of [
    ['unknown', 0],
    ['cafe-a1', 3],
    ['cafe-a1', -1],
    ['cafe-a1', NaN],
  ])
    assert.equal(reading.recordReading(state, id, position), state)
})

test('恢复阅读等级、字号、双语、收藏和位置，不与课程记录混用，损坏数据可恢复', () => {
  const state = {
    ...reading.recordReading(reading.emptyReadingState(), 'tree-c1', 1, false, 500),
    level: 'C1',
    fontSize: 22,
    bilingual: true,
    bookmarks: ['tree-c1'],
  }
  let raw
  const storage = {
    setItem(key, value) {
      assert.equal(key, 'mix-os-language-reading-v1')
      raw = value
    },
    getItem() {
      return raw
    },
  }
  reading.saveReadingState(state, storage)
  assert.deepEqual(reading.loadReadingState(storage).state, state)
  const broken = JSON.parse(raw)
  broken.records['cafe-a1'] = { paragraph: 9, completed: 'yes', updatedAt: -1 }
  broken.records['tree-a1'] = { paragraph: 0, completed: false, updatedAt: 1e100 }
  broken.bookmarks.push('unknown')
  broken.fontSize = 300
  const recovered = reading.loadReadingState({ getItem: () => JSON.stringify(broken) }).state
  assert.equal(recovered.fontSize, 18)
  assert.equal(recovered.records['cafe-a1'], undefined)
  assert.equal(recovered.records['tree-a1'], undefined)
  assert.deepEqual(recovered.bookmarks, ['tree-c1'])
  assert.ok(
    reading.loadReadingState({
      getItem() {
        throw new Error('blocked')
      },
    }).error,
  )
  assert.ok(reading.loadReadingState({ getItem: () => '{bad' }).error)
  assert.throws(
    () =>
      reading.saveReadingState(state, {
        setItem() {
          throw new Error('quota')
        },
      }),
    /quota/,
  )
})

test('长文本按 UTF-8 字节分段，保留完整 Unicode 字符与所有非空白内容', () => {
  for (const text of [
    'Hello world. '.repeat(120),
    '一段中文。再来一句！'.repeat(100),
    '😀𠮷a'.repeat(210),
    'x'.repeat(1501),
  ]) {
    const chunks = translation.splitTranslationText(text)
    assert.ok(chunks.length > 1)
    assert.ok(
      chunks.every(
        (chunk) =>
          translation.translationBytes(chunk) <= 500 &&
          chunk.length > 0 &&
          !chunk.includes('\uFFFD'),
      ),
    )
    assert.equal(chunks.join('').replace(/\s/g, ''), text.replace(/\s/g, ''))
    assert.ok(
      chunks.every((chunk) => !/[\uD800-\uDBFF]$/.test(chunk) && !/^[\uDC00-\uDFFF]/.test(chunk)),
    )
  }
  assert.deepEqual(translation.splitTranslationText('   '), [])
  assert.throws(() => translation.splitTranslationText('a', 2))
})

test('显式语言方向用于混合文本，Books 默认检测行为保持不变', async (t) => {
  const urls = []
  t.mock.method(globalThis, 'fetch', async (url) => {
    urls.push(url)
    return {
      ok: true,
      status: 200,
      json: async () => ({ responseStatus: 200, responseData: { translatedText: 'translated' } }),
    }
  })
  await service.translateBookText('English-only chunk', 'en', undefined, 'zh-CN')
  assert.equal(urls[0].searchParams.get('langpair'), 'zh-CN|en')
  assert.deepEqual(await service.translateBookText('English-only chunk', 'en'), {
    text: 'English-only chunk',
    source: 'en',
    target: 'en',
  })
  assert.equal(urls.length, 1)
})

test('翻译失败保留部分结果并标明未完成；重试复用已完成的分段', async (t) => {
  let calls = 0
  const { state } = translator(t, async (text, target, _signal, source) => {
    calls++
    assert.equal(source, 'en')
    assert.equal(target, 'zh-CN')
    if (calls === 2) throw new TypeError('offline')
    return { text: `译文${text.length}`, source, target }
  })
  state.direction.value = 'en-zh'
  state.input.value = 'a'.repeat(510)
  await state.translate()
  assert.equal(state.result.value, '译文500')
  assert.equal(state.complete.value, false)
  assert.match(state.error.value, /1 \/ 2.*尚未翻译/)
  await state.translate()
  assert.equal(calls, 3)
  assert.equal(state.result.value, '译文500\n\n译文10')
  assert.equal(state.complete.value, true)
  assert.equal(state.error.value, '')
})

test('编辑原文取消旧请求，迟到的结果不会覆盖新翻译', async (t) => {
  const calls = []
  const { state } = translator(t, (_text, _target, signal) => {
    const call = { ...deferred(), signal }
    calls.push(call)
    return call.promise
  })
  state.input.value = '你好'
  const first = state.translate()
  state.input.value = '世界'
  assert.equal(calls[0].signal.aborted, true)
  const second = state.translate()
  calls[1].resolve({ text: 'World' })
  await second
  calls[0].resolve({ text: 'Hello' })
  await first
  assert.equal(state.result.value, 'World')
  assert.equal(state.complete.value, true)
})

test('切换方向不自动联网；成功后交换时将完整译文放入原文框', async (t) => {
  let calls = 0
  const { state } = translator(t, async () => {
    calls++
    return { text: 'Hello' }
  })
  state.input.value = '你好'
  await state.translate()
  state.swap()
  assert.equal(state.direction.value, 'en-zh')
  assert.equal(state.input.value, 'Hello')
  assert.equal(state.result.value, '')
  assert.equal(calls, 1)
})

test('空输入与超长输入不发送请求，停止、最小化与卸载会取消请求', async (t) => {
  const calls = []
  const { state, suspended, app } = translator(t, (_text, _target, signal) => {
    const call = { ...deferred(), signal }
    calls.push(call)
    return call.promise
  })
  await state.translate()
  assert.match(state.error.value, /请输入/)
  state.input.value = '汉'.repeat(2001)
  await state.translate()
  assert.match(state.error.value, /6000/)
  assert.equal(calls.length, 0)
  state.input.value = '你好'
  const first = state.translate()
  state.cancel(true)
  assert.equal(calls[0].signal.aborted, true)
  assert.equal(state.loading.value, false)
  calls[0].resolve({ text: 'late' })
  await first
  assert.equal(state.result.value, '')
  const second = state.translate()
  suspended.value = true
  await Vue.nextTick()
  assert.equal(calls[1].signal.aborted, true)
  calls[1].resolve({ text: 'late' })
  await second
  suspended.value = false
  const third = state.translate()
  app.unmount()
  assert.equal(calls[2].signal.aborted, true)
  calls[2].resolve({ text: 'late' })
  await third
  assert.equal(state.result.value, '')
})

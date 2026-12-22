import { loadProject as load } from './helpers/modules.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'

import * as Vue from 'vue'

const translation = load('src/server/translation.ts')
const pending = () => {
  let resolve, reject
  const promise = new Promise((a, b) => {
    resolve = a
    reject = b
  })
  return { promise, resolve, reject }
}
const tick = async () => {
  for (let i = 0; i < 4; i++) {
    await Promise.resolve()
    await Vue.nextTick()
  }
}
function fixture(t, translateBookText, preferenceKey) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const disk = new Map()
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key) => disk.get(key) ?? null,
      setItem: (key, value) => {
        disk.set(key, value)
      },
    },
  })
  const { useTranslation } = load('src/views/Books/useTranslation.ts', {
    vue: Vue,
    '@/server/translation': { ...translation, translateBookText },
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
      state = useTranslation(preferenceKey)
      return () => null
    },
  })
  app.mount({})
  t.after(() => {
    app.unmount()
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous)
    else delete globalThis.localStorage
  })
  return { state, disk, app }
}

test('中英方向检测、空选区和 UTF-8 长度校验，同语言直接返回且不会联网', async (t) => {
  const network = t.mock.method(globalThis, 'fetch', () => {
    throw new Error('Unexpected network')
  })
  assert.equal(translation.detectTranslationLanguage('deliberately'), 'en')
  assert.equal(translation.detectTranslationLanguage('故乡'), 'zh-CN')
  await assert.rejects(translation.translateBookText(' ', 'en'), /先选中/)
  await assert.rejects(translation.translateBookText('a'.repeat(501), 'zh-CN'), /过长/)
  await assert.rejects(translation.translateBookText('汉'.repeat(167), 'en'), /500 字节/)
  assert.deepEqual(await translation.translateBookText(' hello ', 'en'), {
    text: 'hello',
    source: 'en',
    target: 'en',
  })
  const controller = new AbortController()
  controller.abort()
  await assert.rejects(translation.translateBookText('hello', 'en', controller.signal), {
    name: 'AbortError',
  })
  assert.equal(network.mock.callCount(), 0)
})

test('MyMemory 请求只包含所选文字和中英语言对，并传递取消信号', async (t) => {
  const controller = new AbortController()
  const calls = []
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push({ url, options })
    return {
      ok: true,
      status: 200,
      json: async () => ({
        responseStatus: 200,
        responseData: { translatedText: '  你好 & 世界  ' },
      }),
    }
  })
  assert.deepEqual(
    await translation.translateBookText(' hello & world ', 'zh-CN', controller.signal),
    {
      text: '你好 & 世界',
      source: 'en',
      target: 'zh-CN',
    },
  )
  assert.equal(calls[0].url.origin, 'https://api.mymemory.translated.net')
  assert.equal(calls[0].url.pathname, '/get')
  assert.deepEqual(
    [...calls[0].url.searchParams],
    [
      ['q', 'hello & world'],
      ['langpair', 'en|zh-CN'],
    ],
  )
  controller.abort()
  assert.equal(calls[0].options.signal.aborted, true)
  await translation.translateBookText('故乡', 'en')
  assert.equal(calls[1].url.searchParams.get('langpair'), 'zh-CN|en')
  assert.equal(calls[1].url.searchParams.get('q'), '故乡')
})

test('MyMemory 的 HTTP 错误、额度限制和无效译文有明确提示', async (t) => {
  const network = t.mock.method(globalThis, 'fetch', async () => ({ ok: false, status: 429 }))
  await assert.rejects(translation.translateBookText('hello', 'zh-CN'), /额度/)
  network.mock.mockImplementation(async () => ({ ok: false, status: 503 }))
  await assert.rejects(translation.translateBookText('hello', 'zh-CN'), /暂时不可用/)
  for (const data of [
    { responseStatus: '429' },
    { responseStatus: 200, quotaFinished: true, responseData: { translatedText: 'quota' } },
  ]) {
    network.mock.mockImplementation(async () => ({ ok: true, json: async () => data }))
    await assert.rejects(translation.translateBookText('hello', 'zh-CN'), /额度/)
  }
  for (const data of [
    null,
    {},
    { responseStatus: 400 },
    { responseStatus: 200, responseData: { translatedText: '' } },
  ]) {
    network.mock.mockImplementation(async () => ({ ok: true, json: async () => data }))
    await assert.rejects(translation.translateBookText('hello', 'zh-CN'), /未能获取译文/)
  }
})

test('选词和首次切换语言不发送请求，只保存语言偏好', async (t) => {
  let requests = 0
  const { state, disk } = fixture(t, async () => {
    requests++
    return {}
  })
  state.selectText('hello')
  assert.equal(state.target.value, 'zh-CN')
  state.changeTarget('en')
  assert.equal(requests, 0)
  assert.equal(disk.size, 1)
  assert.equal([...disk.values()][0], 'en')
  assert(![...disk.values()].some((value) => value.includes('hello')))
  state.selectText('故乡')
  assert.equal(state.target.value, 'en')
})

test('Language 阅读器的翻译偏好与 Books 独立保存', (t) => {
  const key = 'mix-os-language-reading-translation-target'
  const { state, disk } = fixture(
    t,
    async () => {
      throw new Error('Unexpected network')
    },
    key,
  )
  state.selectText('hello')
  assert.equal(state.target.value, 'zh-CN')
  state.changeTarget('en')
  assert.equal(disk.get(key), 'en')
  assert.equal(disk.has('mix-os-books-translation-language'), false)
})

test('重新选词取消旧请求，迟到译文不覆盖新选词', async (t) => {
  const calls = []
  const { state } = fixture(t, (text, target, signal) => {
    const request = { ...pending(), text, target, signal }
    calls.push(request)
    return request.promise
  })
  state.selectText('hello')
  const first = state.translate()
  state.selectText('world')
  assert.equal(calls[0].signal.aborted, true)
  const second = state.translate()
  calls[1].resolve({ text: '世界', source: 'en', target: 'zh-CN' })
  await second
  calls[0].resolve({ text: '你好', source: 'en', target: 'zh-CN' })
  await first
  assert.equal(state.result.value.text, '世界')
})

test('请求中切换目标语言取消旧请求并重新翻译', async (t) => {
  const calls = []
  const { state } = fixture(t, (text, target, signal) => {
    const request = { ...pending(), text, target, signal }
    calls.push(request)
    return request.promise
  })
  state.selectText('hello')
  const first = state.translate()
  state.changeTarget('en')
  assert.equal(calls[0].signal.aborted, true)
  assert.equal(calls[1].target, 'en')
  calls[1].resolve({ text: 'hello', source: 'en', target: 'en' })
  await tick()
  calls[0].reject(new Error('Old error'))
  await first
  assert.equal(state.result.value.text, 'hello')
  assert.equal(state.error.value, '')
})

test('关闭浮层和卸载取消未完成请求，失败可重试', async (t) => {
  const calls = []
  const { state, app } = fixture(t, (_text, _target, signal) => {
    const request = { ...pending(), signal }
    calls.push(request)
    return request.promise
  })
  state.selectText('hello')
  const first = state.translate()
  calls[0].reject(new TypeError('Network unavailable'))
  await first
  assert.match(state.error.value, /检查网络/)
  const retry = state.translate()
  assert.equal(state.error.value, '')
  state.clear()
  assert.equal(calls[1].signal.aborted, true)
  calls[1].resolve({ text: '迟到的译文' })
  await retry
  assert.equal(state.text.value, '')
  assert.equal(state.result.value, undefined)
  state.selectText('world')
  const last = state.translate()
  app.unmount()
  assert.equal(calls[2].signal.aborted, true)
  calls[2].resolve({ text: '迟到的译文' })
  await last
  assert.equal(state.result.value, undefined)
})

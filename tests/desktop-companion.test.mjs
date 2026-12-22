import test from 'node:test'
import assert from 'node:assert/strict'
import { loadProject } from './helpers/modules.mjs'

function fixture(
  t,
  { width = true, hidden = false, ready = 'complete', saveData = false, failOnce = '' } = {},
) {
  const appended = []
  const idle = new Map()
  const windowListeners = new Map()
  const documentListeners = new Map()
  const mediaListeners = new Map()
  const events = (map) => ({
    addEventListener: (name, fn) => {
      if (!map.has(name)) map.set(name, new Set())
      map.get(name).add(fn)
    },
    removeEventListener: (name, fn) => map.get(name)?.delete(fn),
    fire: (name) => {
      for (const fn of map.get(name) ?? []) fn()
    },
  })
  class Element {
    remove() {}
  }
  class Link extends Element {}
  const document = {
    hidden,
    readyState: ready,
    ...events(documentListeners),
    createElement: (type) => (type === 'link' ? new Link() : new Element()),
    head: {
      append(element) {
        const url = element.href ?? element.src
        appended.push(url)
        queueMicrotask(() => {
          if (url === failOnce) {
            failOnce = ''
            element.onerror()
          } else element.onload()
        })
      },
    },
  }
  const media = { matches: width, ...events(mediaListeners) }
  const navigator = { connection: { saveData } }
  let nextIdle = 0
  const window = {
    ...events(windowListeners),
    matchMedia: () => media,
    requestIdleCallback: (fn) => {
      idle.set(++nextIdle, fn)
      return nextIdle
    },
    cancelIdleCallback: (id) => idle.delete(id),
  }
  const globals = { window, document, navigator, HTMLLinkElement: Link }
  const descriptors = Object.fromEntries(
    Object.keys(globals).map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]),
  )
  for (const [key, value] of Object.entries(globals))
    Object.defineProperty(globalThis, key, { configurable: true, value })
  const { initializeDesktopCompanion } = loadProject('src/utils/desktopCompanion.ts')
  const stops = []
  const start = () => {
    const stop = initializeDesktopCompanion()
    stops.push(stop)
    return stop
  }
  const stop = start()
  t.after(() => {
    for (const stop of stops) stop()
    for (const [key, descriptor] of Object.entries(descriptors)) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor)
      else delete globalThis[key]
    }
  })
  return {
    appended,
    idle,
    document,
    navigator,
    media,
    window,
    windowListeners,
    documentListeners,
    mediaListeners,
    start,
    stop,
    flushIdle: async () => {
      const callbacks = [...idle.values()]
      idle.clear()
      callbacks.forEach((fn) => fn())
      await new Promise((resolve) => setImmediate(resolve))
    },
  }
}

test('桌面首屏不加载 Live2D，load 后空闲时按顺序加载，重复挂载不重复执行 SDK', async (t) => {
  const state = fixture(t, { ready: 'interactive' })
  assert.deepEqual(state.appended, [])
  assert.equal(state.idle.size, 0)
  state.document.readyState = 'complete'
  state.window.fire('load')
  state.start()
  assert.deepEqual(state.appended, [])
  await state.flushIdle()
  assert.deepEqual(
    state.appended,
    [
      'pio.css',
      'TweenLite.js',
      'live2dcubismcore.min.js',
      'pixi.min.js',
      'cubism4.min.js',
      'pio.js',
      'pio_sdk4.js',
      'load.js',
    ].map((name) => `/live2d/${name}`),
  )
  state.start()
  await state.flushIdle()
  assert.equal(state.appended.length, 8)
})

test('窄屏不下载隐藏的 WebGL 资源，扩大窗口后正常加载', async (t) => {
  const state = fixture(t, { width: false })
  assert.equal(state.idle.size, 0)
  state.media.matches = true
  state.media.fire('change')
  await state.flushIdle()
  assert.equal(state.appended.length, 8)
})

test('后台标签页和省流量模式不下载装饰资源，恢复可见后仍能初始化', async (t) => {
  const state = fixture(t, { hidden: true, saveData: true })
  assert.equal(state.idle.size, 0)
  state.document.hidden = false
  state.document.fire('visibilitychange')
  await state.flushIdle()
  assert.deepEqual(state.appended, [])
  state.navigator.connection.saveData = false
  state.document.fire('visibilitychange')
  await state.flushIdle()
  assert.equal(state.appended.length, 8)
})

test('离开桌面取消未开始的空闲任务并移除事件监听', async (t) => {
  const state = fixture(t)
  assert.equal(state.idle.size, 1)
  state.stop()
  assert.equal(state.idle.size, 0)
  for (const map of [state.windowListeners, state.documentListeners, state.mediaListeners]) {
    for (const listeners of map.values()) assert.equal(listeners.size, 0)
  }
  await state.flushIdle()
  assert.deepEqual(state.appended, [])
})

test('资源失败不阻断桌面；再次挂载只重试失败资源，不重新执行已成功的脚本', async (t) => {
  const state = fixture(t, { failOnce: '/live2d/pixi.min.js' })
  await state.flushIdle()
  assert.equal(state.appended.at(-1), '/live2d/pixi.min.js')
  state.start()
  await state.flushIdle()
  assert.equal(state.appended.filter((url) => url === '/live2d/pio_sdk4.js').length, 1)
  assert.equal(state.appended.filter((url) => url === '/live2d/TweenLite.js').length, 1)
  assert.equal(state.appended.filter((url) => url === '/live2d/pixi.min.js').length, 2)
  assert.equal(state.appended.at(-1), '/live2d/load.js')
})

import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'
import * as Vue from 'vue'

function fixture(t, reduced = false) {
  const previous = Object.fromEntries(
    ['window', 'ResizeObserver'].map((key) => [
      key,
      Object.getOwnPropertyDescriptor(globalThis, key),
    ]),
  )
  let resized
  let disconnected = false
  const observed = []
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: { matchMedia: () => ({ matches: reduced }) },
  })
  Object.defineProperty(globalThis, 'ResizeObserver', {
    configurable: true,
    value: class {
      constructor(callback) {
        resized = callback
      }
      observe(element) {
        observed.push(element)
      }
      disconnect() {
        disconnected = true
      }
    },
  })
  const output = ts.transpileModule(
    fs.readFileSync(new URL('../src/views/Music/useLyricScroll.ts', import.meta.url), 'utf8'),
    {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    },
  ).outputText
  const module = { exports: {} }
  vm.runInThisContext(`(function(require,module,exports){\n${output}\n})`)(
    () => Vue,
    module,
    module.exports,
  )
  let lineTop = 600,
    lineHeight = 48,
    scale = 1,
    hasLine = true
  const calls = []
  const content = {}
  const line = {
    offsetTop: 9999, // Offset parent can be outside the lyric scrollport.
    get offsetHeight() {
      return lineHeight
    },
    getBoundingClientRect: () => ({ top: 500 + (1 + lineTop - viewport.scrollTop) * scale }),
  }
  const viewport = {
    clientHeight: 200,
    offsetHeight: 202,
    clientTop: 1,
    scrollTop: 0,
    scrollHeight: 2000,
    querySelector: (selector) =>
      selector === '[data-lyrics-content]' ? content : hasLine ? line : null,
    getBoundingClientRect: () => ({ top: 500, height: viewport.offsetHeight * scale }),
    scrollTo(options) {
      calls.push(options)
      this.scrollTop = options.top
    },
  }
  const active = Vue.ref(4),
    visible = Vue.ref(true),
    revision = Vue.ref(0),
    trackId = Vue.ref('song-a')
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
      state = module.exports.useLyricScroll(
        Vue.shallowRef(viewport),
        active,
        () => visible.value,
        () => revision.value,
        () => trackId.value,
      )
      return () => null
    },
  })
  app.mount({})
  t.after(() => {
    app.unmount()
    for (const [key, descriptor] of Object.entries(previous)) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor)
      else delete globalThis[key]
    }
  })
  return {
    state,
    calls,
    viewport,
    active,
    visible,
    revision,
    trackId,
    app,
    observed,
    resize: () => resized(),
    disconnected: () => disconnected,
    layout(options) {
      lineTop = options.top ?? lineTop
      lineHeight = options.height ?? lineHeight
      scale = options.scale ?? scale
      hasLine = options.hasLine ?? hasLine
    },
  }
}

test('播放及拖动进度后当前歌词在自身滚动区域居中，不使用外层 offsetTop', async (t) => {
  const f = fixture(t)
  assert.equal(f.viewport.scrollTop, 524)
  f.layout({ top: 720 })
  f.active.value = 5
  await Vue.nextTick()
  assert.equal(f.viewport.scrollTop, 644)
  f.layout({ top: 120 })
  f.active.value = 1
  await Vue.nextTick()
  assert.equal(f.viewport.scrollTop, 44)
  assert.equal(f.calls.at(-1).behavior, 'smooth')
})

test('歌词异步到达、窗口恢复、换行尺寸变化和还原缩放后重新定位', async (t) => {
  const f = fixture(t)
  f.layout({ hasLine: false })
  f.revision.value++
  await Vue.nextTick()
  assert.equal(f.viewport.scrollTop, 0)
  f.layout({ hasLine: true, top: 720 })
  f.revision.value++
  await Vue.nextTick()
  assert.equal(f.viewport.scrollTop, 644)
  f.visible.value = false
  await Vue.nextTick()
  f.layout({ top: 900 })
  f.active.value++
  await Vue.nextTick()
  assert.equal(f.viewport.scrollTop, 644)
  f.visible.value = true
  await Vue.nextTick()
  assert.equal(f.viewport.scrollTop, 824)
  f.viewport.clientHeight = 300
  f.viewport.offsetHeight = 302
  f.layout({ height: 100, scale: 0.8 })
  f.resize()
  assert.ok(Math.abs(f.viewport.scrollTop - 800) < 0.001)
  assert.equal(f.observed.length, 2)
})

test('手动浏览后暂停自动跟随，点击回到当前歌词或切歌可恢复', async (t) => {
  const f = fixture(t)
  f.state.browse()
  f.viewport.scrollTop = 100
  f.layout({ top: 1000 })
  f.active.value = 8
  await Vue.nextTick()
  assert.equal(f.viewport.scrollTop, 100)
  await f.state.resume()
  assert.equal(f.viewport.scrollTop, 924)
  f.state.onKeydown({ key: 'PageUp' })
  assert.equal(f.state.following.value, false)
  f.trackId.value = 'song-b'
  f.layout({ top: 100 })
  f.active.value = 0
  await Vue.nextTick()
  assert.equal(f.state.following.value, true)
  assert.equal(f.viewport.scrollTop, 24)
})

test('减少动态效果直接定位，隐藏尺寸不滚动，卸载释放观察器', async (t) => {
  const f = fixture(t, true)
  f.active.value++
  await Vue.nextTick()
  assert.equal(f.calls.at(-1).behavior, 'instant')
  const count = f.calls.length
  f.viewport.clientHeight = 0
  f.resize()
  assert.equal(f.calls.length, count)
  f.app.unmount()
  assert.equal(f.disconnected(), true)
  f.resize()
  assert.equal(f.calls.length, count)
})

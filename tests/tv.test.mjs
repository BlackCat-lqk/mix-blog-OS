import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'
import { parse, compileScript } from '@vue/compiler-sfc'
import * as Vue from 'vue'

function load(source, imports = {}) {
  const output = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText
  const module = { exports: {} }
  vm.runInThisContext(`(function(require, module, exports) {\n${output}\n})`)(
    (name) => {
      if (!(name in imports)) throw new Error(`Unexpected import: ${name}`)
      return imports[name]
    }, module, module.exports,
  )
  return module.exports
}
const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')
const library = load(read('src/views/TV/library.ts'))
const movie = { id: 'sintel-trailer', title: '辛特尔', url: 'https://example.com/video.mp4', source: 'sample' }
function storage(t, value = null) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const state = { value }
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: () => state.value,
    setItem: (_key, next) => { state.value = next },
  } })
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous)
    else delete globalThis.localStorage
  })
  return state
}

test('观看位置只接受有限时长，限制时间范围且不虚构完成状态', () => {
  assert.equal(library.playbackProgress(10, Infinity), null)
  assert.equal(library.playbackProgress(NaN, 20), null)
  assert.equal(library.playbackProgress(1, 0), null)
  assert.equal(library.playbackProgress(-5, 20).time, 0)
  assert.equal(library.playbackProgress(30, 20).time, 20)
  assert.equal(library.playbackProgress(20, 20).completed, false)
  assert.equal(library.playbackProgress(20, 20, true).completed, true)
  assert.equal(library.progressPercent(library.playbackProgress(5, 20)), 25)
  assert.equal(library.formatTime(65.7), '1:05')
  assert.equal(library.formatTime(undefined), '—')
})

test('保存和恢复待看及观看进度，忽略损坏记录和重复收藏', (t) => {
  const disk = storage(t)
  const state = { watchlist: ['one', 'one', 1], progress: {
    good: library.playbackProgress(5, 20), invalid: { time: 50, duration: 20, completed: false, updatedAt: 0 },
  } }
  library.saveTVState(state)
  assert(disk.value.includes('good'))
  const restored = library.loadTVState()
  assert.deepEqual(restored.state.watchlist, ['one'])
  assert.equal(restored.state.progress.good.time, 5)
  assert.equal(restored.state.progress.invalid, undefined)
  disk.value = '{bad'
  assert.match(library.loadTVState().error, /无法读取/)
  globalThis.localStorage.setItem = () => { throw new Error('Full') }
  assert.throws(() => library.saveTVState(state), /未能保存/)
})

test('本地视频使用对象 URL，相同文件可找回记录，无效文件不分配资源', (t) => {
  const create = t.mock.method(URL, 'createObjectURL', () => 'blob:local-video')
  const file = new File(['video'], '我的电影.mp4', { lastModified: 123 })
  const first = library.localMovie(file)
  const second = library.localMovie(file)
  assert.equal(first.id, second.id)
  assert.equal(first.url, 'blob:local-video')
  assert.equal(first.title, '我的电影')
  assert.equal(first.source, 'local')
  assert.equal(first.poster, '')
  assert.throws(() => library.localMovie(new File(['bad'], 'bad.html')), /请选择/)
  assert.throws(() => library.localMovie(new File([], 'empty.mp4')), /非空/)
  assert.equal(create.mock.callCount(), 2)
})

function player(t, initialProgress) {
  const { descriptor } = parse(read('src/views/TV/TVPlayer.vue'))
  const script = compileScript(descriptor, { id: 'tv-player-test' })
  const component = load(script.content, { vue: Vue, './library': library }).default
  const previousWindow = Object.getOwnPropertyDescriptor(globalThis, 'window')
  Object.defineProperty(globalThis, 'window', { configurable: true, value: { addEventListener() {}, removeEventListener() {} } })
  const renderer = Vue.createRenderer({ createComment: () => ({}), insert() {}, remove() {}, parentNode: () => null, nextSibling: () => null })
  component.render = () => null
  const props = Vue.reactive({ movie, progress: initialProgress, suspended: false })
  const events = []
  const app = renderer.createApp({ render: () => Vue.h(component, { ...props, onProgress: (...args) => events.push(args) }) })
  const vm = app.mount({})
  const setup = vm.$.subTree.component.devtoolsRawSetupState
  const video = { currentTime: 0, duration: 50, ended: false, play: t.mock.fn(async () => {}),
    pause: t.mock.fn(), load: t.mock.fn(), removeAttribute: t.mock.fn() }
  setup.video.value = video
  t.after(() => {
    app.unmount()
    if (previousWindow) Object.defineProperty(globalThis, 'window', previousWindow)
    else delete globalThis.window
  })
  return { setup, video, events, props, app }
}

test('播放器在元数据到达后恢复进度，最小化暂停，关闭保存最后位置并释放媒体', async (t) => {
  const { setup, video, events, props, app } = player(t, library.playbackProgress(12, 50))
  setup.loaded()
  assert.equal(video.currentTime, 12)
  video.currentTime = 18
  props.suspended = true
  await Vue.nextTick()
  assert.equal(video.pause.mock.callCount(), 1)
  assert.equal(events.at(-1)[0].time, 18)
  video.currentTime = 19
  app.unmount()
  assert.equal(events.at(-1)[0].time, 19)
  assert.equal(events.at(-1)[1], movie.id)
  assert.equal(video.removeAttribute.mock.calls[0].arguments[0], 'src')
  assert.equal(video.load.mock.callCount(), 1)
})

test('已看完的影片从头播放，播放失败可重试，未加载元数据不覆盖观看记录', (t) => {
  const progress = library.playbackProgress(50, 50, true)
  const { setup, video, events } = player(t, progress)
  setup.save(true)
  assert.equal(events.length, 0)
  setup.loaded()
  assert.equal(video.currentTime, 0)
  setup.failed()
  assert.match(setup.error.value, /无法加载/)
  setup.retry()
  assert.equal(setup.error.value, '')
  assert.equal(video.load.mock.callCount(), 1)
})

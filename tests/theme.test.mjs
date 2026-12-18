import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const Vue = require('vue')
const Pinia = require('pinia')
const persisted = require('pinia-plugin-persistedstate').default
function load(file, imports) {
  const source = ts.transpileModule(fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText
  const module = { exports: {} }
  vm.runInThisContext(`(function(require, module, exports) {\n${source}\n})`)(
    name => { if (!(name in imports)) throw new Error(name); return imports[name] }, module, module.exports,
  )
  return module.exports
}
const { publicStore } = load('src/stores/public.ts', { pinia: Pinia })
function fixture(t, stored = null, dark = false) {
  const descriptors = Object.fromEntries(['localStorage', 'window', 'document'].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]))
  let disk = stored
  const listeners = new Set()
  const attributes = {}
  const media = { matches: dark, addEventListener: (_event, listener) => listeners.add(listener), removeEventListener: (_event, listener) => listeners.delete(listener) }
  const globals = {
    localStorage: { getItem: () => disk, setItem: (_key, value) => { disk = value } },
    window: { matchMedia: query => { assert.equal(query, '(prefers-color-scheme: dark)'); return media } },
    document: { documentElement: { setAttribute: (key, value) => { attributes[key] = value } } },
  }
  globals.window.localStorage = globals.localStorage
  for (const [key, value] of Object.entries(globals)) Object.defineProperty(globalThis, key, { configurable: true, value })
  const pinia = Pinia.createPinia().use(persisted)
  const app = Vue.createApp({})
  app.use(pinia)
  Pinia.setActivePinia(pinia)
  const store = publicStore(pinia)
  const { initializeTheme } = load('src/composables/useTheme.ts', { vue: Vue, '@/stores/public': { publicStore: () => store } })
  const stop = initializeTheme()
  t.after(() => {
    stop()
    Pinia.disposePinia(pinia)
    for (const [key, descriptor] of Object.entries(descriptors)) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor)
      else delete globalThis[key]
    }
  })
  return { store, attributes, stop, listeners, disk: () => disk, system: matches => {
    media.matches = matches
    for (const listener of listeners) listener({ matches })
  } }
}

test('首次使用跟随系统，实时响应系统变化并同步文档主题', (t) => {
  const { store, attributes, system } = fixture(t, null, true)
  assert.equal(store.themeMode, 'system')
  assert.equal(store.theme, 'dark')
  assert.equal(attributes['data-theme'], 'dark')
  system(false)
  assert.equal(store.theme, 'light')
  assert.equal(attributes['data-theme'], 'light')
})

test('明亮和黑夜固定模式不受系统影响，切回系统立即使用当前系统主题', async (t) => {
  const { store, attributes, system, disk } = fixture(t)
  store.switchTheme('dark')
  system(true)
  system(false)
  assert.equal(attributes['data-theme'], 'dark')
  store.switchTheme('light')
  system(true)
  assert.equal(attributes['data-theme'], 'light')
  store.switchTheme('system')
  assert.equal(attributes['data-theme'], 'dark')
  await Vue.nextTick()
  assert.deepEqual(JSON.parse(disk()), { themeMode: 'system' })
})

for (const mode of ['light', 'dark']) {
  test(`兼容旧版 ${mode} 偏好并迁移为三态模式`, async (t) => {
    const { store, attributes, disk } = fixture(t, JSON.stringify({ theme: mode }))
    assert.equal(store.themeMode, mode)
    assert.equal(attributes['data-theme'], mode)
    store.$persist()
    await Vue.nextTick()
    assert.deepEqual(JSON.parse(disk()), { themeMode: mode })
  })
}

test('无效持久化模式回到跟随系统，注销时移除监听', (t) => {
  const { store, stop, listeners, system, attributes } = fixture(t, JSON.stringify({ themeMode: 'broken' }), true)
  assert.equal(store.themeMode, 'system')
  assert.equal(attributes['data-theme'], 'dark')
  stop()
  assert.equal(listeners.size, 0)
  system(false)
  assert.equal(attributes['data-theme'], 'dark')
})

test('刷新恢复跟随系统偏好，采用本次系统状态而非上次实际主题', (t) => {
  const { store, attributes } = fixture(t, JSON.stringify({ themeMode: 'system', systemDark: true }), false)
  assert.equal(store.themeMode, 'system')
  assert.equal(attributes['data-theme'], 'light')
})

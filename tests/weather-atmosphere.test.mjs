import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'
import * as Vue from 'vue'
import { compileScript, parse } from '@vue/compiler-sfc'

const read = file => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')
function load(source, imports = {}) {
  const output = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText
  const module = { exports: {} }
  vm.runInThisContext(`(function(require,module,exports){\n${output}\n})`)(name => {
    if (!(name in imports)) throw new Error(name)
    return imports[name]
  }, module, module.exports)
  return module.exports
}
const weather = load(read('src/server/weather.ts'))
const { weatherAtmosphere } = load(read('src/views/Weather/atmosphere.ts'), { '@/server/weather': weather })

test('晴天和多云按当地昼夜显示太阳或月亮，缺失和未知数据不虚构晴天', () => {
  for (const code of [0, 1, 2]) {
    assert.equal(weatherAtmosphere(code, true).luminary, 'sun')
    assert.equal(weatherAtmosphere(code, false).luminary, 'moon')
    assert.equal(weatherAtmosphere(code, false).stars, true)
  }
  assert.equal(weatherAtmosphere(0).clouds, 0)
  assert.ok(weatherAtmosphere(2).clouds > 0)
  for (const code of [null, 999]) {
    const scene = weatherAtmosphere(code)
    assert.equal(scene.kind, 'unknown')
    assert.equal(scene.luminary, null)
    assert.equal(scene.particles, 0)
    assert.equal(scene.lightning, false)
  }
})

test('WMO 雨、雪、冻雨、冰雹分别显示正确粒子，强降水增加密度且数量有限', () => {
  for (const code of [51, 53, 55, 61, 63, 65, 80, 81, 82, 95]) assert.equal(weatherAtmosphere(code).precipitation, 'rain')
  for (const code of [71, 73, 75, 77, 85, 86]) assert.equal(weatherAtmosphere(code).precipitation, 'snow')
  for (const code of [56, 57, 66, 67]) assert.equal(weatherAtmosphere(code).precipitation, 'ice')
  for (const code of [96, 99]) assert.equal(weatherAtmosphere(code).precipitation, 'hail')
  assert.ok(weatherAtmosphere(65).particles > weatherAtmosphere(61).particles)
  assert.ok(weatherAtmosphere(75).particles > weatherAtmosphere(71).particles)
  for (let code = 0; code < 100; code++) assert.ok(weatherAtmosphere(code).particles <= 48)
})

test('雾天、阴天和冰雪具有独立场景，只有雷暴才出现远处闪电', () => {
  for (const code of [45, 48]) {
    assert.equal(weatherAtmosphere(code).fog, true)
    assert.equal(weatherAtmosphere(code).particles, 0)
  }
  assert.ok(weatherAtmosphere(3).clouds > weatherAtmosphere(2).clouds)
  for (const code of [56, 57, 66, 67, 71, 73, 75, 77, 85, 86, 96, 99]) assert.equal(weatherAtmosphere(code).frost, true)
  for (const code of [95, 96, 99]) assert.equal(weatherAtmosphere(code).lightning, true)
  for (const code of [0, 3, 45, 61, 65, 71]) assert.equal(weatherAtmosphere(code).lightning, false)
})

function mountBackground(t) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'document')
  const listeners = new Set()
  const doc = {
    visibilityState: 'visible',
    addEventListener: (_event, listener) => listeners.add(listener),
    removeEventListener: (_event, listener) => listeners.delete(listener),
  }
  Object.defineProperty(globalThis, 'document', { configurable: true, value: doc })
  const { descriptor } = parse(read('src/views/Weather/WeatherBackground.vue'))
  const component = load(compileScript(descriptor, { id: 'weather-background-test', inlineTemplate: true }).content,
    { vue: Vue, './atmosphere': { weatherAtmosphere } }).default
  const node = tag => ({ tag, children: [], props: {}, parent: null })
  const renderer = Vue.createRenderer({
    createElement: node, createComment: () => node('#comment'), createText: () => node('#text'),
    setText() {}, setElementText() {}, patchProp: (el, key, _old, value) => { el.props[key] = value },
    parentNode: el => el.parent, nextSibling: () => null,
    insert(el, parent) { el.parent = parent; parent.children.push(el) },
    remove(el) { if (el.parent) el.parent.children = el.parent.children.filter(item => item !== el) },
  })
  const props = Vue.reactive({ code: 0, isDay: true, active: true })
  const root = node('root')
  const app = renderer.createApp({ setup: () => () => Vue.h(component, props) })
  app.mount(root)
  let mounted = true
  function unmount() { if (mounted) app.unmount(); mounted = false }
  t.after(() => {
    unmount()
    if (previous) Object.defineProperty(globalThis, 'document', previous)
    else delete globalThis.document
  })
  const elements = () => {
    const all = []
    const walk = el => { all.push(el); for (const child of el.children) walk(child) }
    walk(root)
    return all
  }
  const find = className => elements().filter(el => String(el.props.class || '').split(' ').includes(className))
  return { props, doc, listeners, find, unmount }
}

test('组件切换天气移除旧场景并同步昼夜，不会叠加旧的雨雪粒子', async t => {
  const { props, find } = mountBackground(t)
  assert.equal(find('sky-luminary--sun').length, 1)
  assert.equal(find('weather-background')[0].props['aria-hidden'], 'true')
  props.code = 65
  await Vue.nextTick()
  assert.equal(find('sky-luminary').length, 0)
  assert.equal(find('sky-precipitation--rain').length, 1)
  assert.equal(find('sky-particle').length, 48)
  props.code = 71
  await Vue.nextTick()
  assert.equal(find('sky-precipitation--rain').length, 0)
  assert.equal(find('sky-precipitation--snow').length, 1)
  assert.equal(find('sky-particle').length, 28)
  props.code = 0
  props.isDay = false
  await Vue.nextTick()
  assert.equal(find('sky-particle').length, 0)
  assert.equal(find('sky-luminary--moon').length, 1)
  assert.equal(find('sky-stars').length, 1)
})

test('隐藏窗口、手动暂停或后台标签页停止动效，恢复可见后继续，卸载移除监听', async t => {
  const { props, doc, listeners, find, unmount } = mountBackground(t)
  assert.equal(find('weather-background--paused').length, 0)
  props.active = false
  await Vue.nextTick()
  assert.equal(find('weather-background--paused').length, 1)
  props.active = true
  doc.visibilityState = 'hidden'
  for (const listener of listeners) listener()
  await Vue.nextTick()
  assert.equal(find('weather-background--paused').length, 1)
  doc.visibilityState = 'visible'
  for (const listener of listeners) listener()
  await Vue.nextTick()
  assert.equal(find('weather-background--paused').length, 0)
  unmount()
  assert.equal(listeners.size, 0)
})

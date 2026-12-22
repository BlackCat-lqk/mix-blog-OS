import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'
import * as Vue from 'vue'

function fixture(t) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'document')
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: { removeEventListener() {} },
  })
  const boundsKey = Symbol('bounds')
  const source = ts.transpileModule(
    fs.readFileSync(
      new URL('../src/components/OsWindow/useWindowGeometry.ts', import.meta.url),
      'utf8',
    ),
    { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } },
  ).outputText
  const module = { exports: {} }
  vm.runInThisContext(`(function(require, module, exports) {\n${source}\n})`)(
    (name) => {
      if (name === 'vue') return Vue
      if (name === './windowBounds') return { windowBoundsKey: boundsKey }
      throw new Error(name)
    },
    module,
    module.exports,
  )
  const renderer = Vue.createRenderer({
    createComment: () => ({}),
    insert() {},
    remove() {},
    parentNode: () => null,
    nextSibling: () => null,
    createElement: () => ({}),
    createText: () => ({}),
    setText() {},
    setElementText() {},
    patchProp() {},
  })
  const apps = new Set()
  function open() {
    let geometry
    const app = renderer.createApp({
      setup() {
        geometry = module.exports.useWindowGeometry()
        return () => null
      },
    })
    app.provide(
      boundsKey,
      Vue.computed(() => ({ left: 60, top: 0, width: 1380, height: 900 })),
    )
    app.mount({})
    apps.add(app)
    return {
      geometry,
      close() {
        app.unmount()
        apps.delete(app)
      },
    }
  }
  t.after(() => {
    for (const app of apps) app.unmount()
    if (previous) Object.defineProperty(globalThis, 'document', previous)
    else delete globalThis.document
  })
  return { open }
}

test('关闭唯一窗口后，再打开的窗口始终回到工作区中央', (t) => {
  const { open } = fixture(t)
  for (let cycle = 0; cycle < 12; cycle++) {
    const window = open()
    assert.equal(window.geometry.windowStyle.value.transform, 'translate(270px, 180px)')
    window.close()
  }
})

test('多窗口保持层叠偏移，全部关闭后重新从中央排列', (t) => {
  const { open } = fixture(t)
  const first = open()
  const second = open()
  assert.equal(first.geometry.windowStyle.value.transform, 'translate(270px, 180px)')
  assert.equal(second.geometry.windowStyle.value.transform, 'translate(300px, 210px)')
  first.close()
  const third = open()
  assert.equal(third.geometry.windowStyle.value.transform, 'translate(330px, 240px)')
  third.close()
  second.close()
  const reopened = open()
  assert.equal(reopened.geometry.windowStyle.value.transform, 'translate(270px, 180px)')
  const next = open()
  assert.equal(next.geometry.windowStyle.value.transform, 'translate(300px, 210px)')
})

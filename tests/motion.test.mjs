import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'

function fixture(t, reduced = false) {
  const previous = Object.fromEntries(
    ['window', 'HTMLElement'].map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]),
  )
  class Element {
    children = []
    getClientRects() {
      return [1]
    }
  }
  Object.defineProperty(globalThis, 'HTMLElement', { configurable: true, value: Element })
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: { matchMedia: () => ({ matches: reduced }) },
  })
  const tweens = []
  const media = []
  const sets = []
  const gsap = {
    matchMedia() {
      const instance = {
        reverted: 0,
        add(_query, action) {
          if (!reduced) action()
        },
        revert() {
          this.reverted++
        },
      }
      media.push(instance)
      return instance
    },
    fromTo(target, from, to) {
      const tween = {
        target,
        from,
        to,
        killed: false,
        kill() {
          this.killed = true
        },
      }
      tweens.push(tween)
      return tween
    },
    to(target, to) {
      return this.fromTo(target, {}, to)
    },
    set(target, options) {
      sets.push({ target, options })
    },
  }
  const output = ts.transpileModule(
    fs.readFileSync(new URL('../src/utils/motion.ts', import.meta.url), 'utf8'),
    {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    },
  ).outputText
  const module = { exports: {} }
  vm.runInThisContext(`(function(require,module,exports){\n${output}\n})`)(
    (name) => {
      if (name !== 'gsap') throw new Error(name)
      return { gsap }
    },
    module,
    module.exports,
  )
  t.after(() => {
    for (const [key, descriptor] of Object.entries(previous)) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor)
      else delete globalThis[key]
    }
  })
  return { ...module.exports, Element, tweens, media, sets }
}

test('列表动画限制批次数量，普通响应式更新不重播；切换和卸载恢复样式', (t) => {
  const { revealDirective, Element, tweens, media } = fixture(t)
  const element = new Element()
  element.children = Array.from({ length: 100 }, () => new Element())
  revealDirective.mounted(element, { modifiers: {} })
  assert.equal(tweens[0].target.length, 18)
  assert.equal(tweens[0].to.clearProps, 'opacity,transform')
  revealDirective.updated(element, { value: 'same', oldValue: 'same', modifiers: {} })
  assert.equal(tweens.length, 1)
  revealDirective.updated(element, { value: 'new-page', oldValue: 'same', modifiers: {} })
  assert.equal(media[0].reverted, 1)
  assert.equal(tweens.length, 2)
  revealDirective.beforeUnmount(element)
  assert.equal(media[1].reverted, 1)
})

test('减少动态效果模式中不创建过渡动画，完成回调立即执行', (t) => {
  const { revealDirective, enterPanel, leavePanel, Element, tweens } = fixture(t, true)
  const element = new Element()
  element.children = [new Element()]
  revealDirective.mounted(element, { modifiers: {} })
  let completed = 0
  enterPanel(element, () => completed++)
  leavePanel(element, () => completed++)
  assert.equal(completed, 2)
  assert.equal(tweens.length, 0)
  revealDirective.beforeUnmount(element)
})

test('快速取消页面过渡终止旧动画并清除内联透明度与变换', (t) => {
  const { enterPanel, leavePanel, cancelPanel, Element, tweens, sets } = fixture(t)
  const element = new Element()
  enterPanel(element, () => {})
  leavePanel(element, () => {})
  assert.equal(tweens[0].killed, true)
  cancelPanel(element)
  assert.equal(tweens[1].killed, true)
  assert.equal(sets.at(-1).options.clearProps, 'opacity,transform')
})

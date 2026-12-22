import test from 'node:test'
import assert from 'node:assert/strict'
import { loadProject } from './helpers/modules.mjs'

function fixture(t, { maintenance = false, hidden = false, blockedStorage = false } = {}) {
  let document
  class Element {
    constructor(tag) {
      this.tagName = tag
      this.open = false
      this.isConnected = true
      this.children = []
      this.listeners = new Map()
    }
    setAttribute() {}
    append(...nodes) {
      this.children.push(...nodes)
    }
    addEventListener(name, listener) {
      this.listeners.set(name, listener)
    }
    showModal() {
      this.open = true
      document.activeElement = this
    }
    close() {
      this.open = false
    }
    focus() {
      document.activeElement = this
    }
    remove() {
      this.isConnected = false
      document.body.children = document.body.children.filter((node) => node !== this)
    }
  }
  const input = new Element('input')
  document = {
    hidden,
    activeElement: input,
    body: new Element('body'),
    createElement: (tag) => new Element(tag),
  }
  const disk = new Map(maintenance ? [['mix-os:allow-devtools', '1']] : [])
  let config,
    calls = 0,
    reloads = 0
  const sdk = Object.assign(
    (options) => {
      config = options
      calls++
      return { success: true, reason: '' }
    },
    {
      DetectorType: {
        DefineId: 1,
        Size: 2,
        DateToString: 3,
        FuncToString: 4,
        Debugger: 5,
        Performance: 6,
        DebugLib: 7,
      },
      isSuspend: false,
    },
  )
  const globals = {
    document,
    HTMLElement: Element,
    window: {
      location: {
        reload() {
          reloads++
        },
      },
    },
    sessionStorage: {
      getItem: (key) => {
        if (blockedStorage) throw new Error('Storage is disabled')
        return disk.get(key) ?? null
      },
    },
  }
  const descriptors = Object.fromEntries(
    Object.keys(globals).map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]),
  )
  for (const [key, value] of Object.entries(globals))
    Object.defineProperty(globalThis, key, { configurable: true, value })
  t.after(() => {
    for (const [key, descriptor] of Object.entries(descriptors)) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor)
      else delete globalThis[key]
    }
  })
  const { initializeDevtoolsProtection } = loadProject('src/utils/debugger.ts', {
    'disable-devtool': sdk,
    '@/assets/style/debugger.scss': {},
  })
  const stop = initializeDevtoolsProtection()
  t.after(stop)
  return { config, sdk, stop, disk, document, input, calls, reloads: () => reloads }
}

test('仅配置非尺寸、非 debugger、非性能计时检测，保留文本选择与剪贴板操作', (t) => {
  const { config, calls } = fixture(t)
  assert.equal(calls, 1)
  assert.deepEqual(config.detectors, [1, 3, 4, 7])
  assert.equal(config.interval, 1000)
  assert.equal(config.disableMenu, true)
  for (const option of [
    'clearLog',
    'disableSelect',
    'disableInputSelect',
    'disableCopy',
    'disableCut',
    'disablePaste',
    'disableIframeParents',
  ]) {
    assert.equal(config[option], false, option)
  }
})

test('检测到工具显示唯一模态提示，不删除页面内容，关闭后恢复焦点', (t) => {
  const { config, document, input, reloads } = fixture(t)
  document.body.append(input)
  config.ondevtoolopen()
  const notice = document.body.children[1]
  assert.equal(document.body.children[0], input)
  assert.equal(notice.open, true)
  assert.equal(document.activeElement, notice)
  config.ondevtoolopen()
  assert.equal(document.body.children.length, 2)
  let prevented = false
  notice.listeners.get('cancel')({
    preventDefault() {
      prevented = true
    },
  })
  assert.equal(prevented, true)
  notice.children[2].listeners.get('click')()
  assert.equal(reloads(), 1)
  config.ondevtoolclose()
  assert.equal(notice.open, false)
  assert.equal(document.activeElement, input)
  config.ondevtoolopen()
  assert.equal(notice.open, true)
  assert.equal(document.body.children.length, 2)
})

test('当前标签页维护开关阻止启动，也可在运行时解除提示', (t) => {
  const ignored = fixture(t, { maintenance: true })
  assert.equal(ignored.calls, 0)
  ignored.stop()

  const { config, document, disk } = fixture(t)
  config.ondevtoolopen()
  const notice = document.body.children[0]
  disk.set('mix-os:allow-devtools', '1')
  assert.equal(config.ignore(), true)
  assert.equal(notice.open, false)
  config.ondevtoolopen()
  assert.equal(notice.open, false)
  disk.delete('mix-os:allow-devtools')
  assert.equal(config.ignore(), false)
})

test('后台加载仍初始化，隐藏时跳过检测，恢复可见后继续', (t) => {
  const { config, calls, document } = fixture(t, { hidden: true })
  assert.equal(calls, 1)
  assert.equal(config.ignore(), true)
  config.ondevtoolopen()
  assert.equal(document.body.children.length, 0)
  document.hidden = false
  assert.equal(config.ignore(), false)
  config.ondevtoolopen()
  assert.equal(document.body.children[0].open, true)
})

test('浏览器存储不可用仍可启动，卸载时移除提示并暂停 SDK', (t) => {
  const { config, sdk, calls, document, stop } = fixture(t, { blockedStorage: true })
  assert.equal(calls, 1)
  assert.equal(config.ignore(), false)
  config.ondevtoolopen()
  stop()
  assert.equal(sdk.isSuspend, true)
  assert.equal(document.body.children.length, 0)
  assert.equal(config.ignore(), true)
  config.ondevtoolopen()
  assert.equal(document.body.children.length, 0)
  stop()
})

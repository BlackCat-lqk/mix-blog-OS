import test from 'node:test'
import assert from 'node:assert/strict'
import * as Vue from 'vue'
import { loadProject } from './helpers/modules.mjs'
const sample = () => ({
  sampledAt: '2026-12-23T08:00:00.000Z',
  refreshIntervalMs: 5000,
  scope: 'host-visible',
  system: {
    platform: 'linux',
    distribution: 'Ubuntu 24.04 LTS',
    release: '6.8',
    arch: 'x64',
    uptimeSeconds: 86460,
    nodeVersion: 'v24.0.0',
  },
  cpu: { usagePercent: 0, cores: 4, model: 'CPU', sampleDurationMs: 1000 },
  memory: {
    totalBytes: 1000,
    usedBytes: 500,
    availableBytes: 500,
    usagePercent: 50,
    basis: 'available',
  },
  disks: [
    {
      paths: ['/'],
      totalBytes: 10000,
      usedBytes: 1000,
      availableBytes: 8500,
      reservedBytes: 500,
      usagePercent: 10,
    },
  ],
  process: { rssBytes: 128, heapUsedBytes: 64, uptimeSeconds: 60 },
  warnings: [],
})
const store = { isAuthenticated: true, data: { token: 'token', user: { role: 'admin' } } }
const calls = []
let response = sample()
const api = loadProject('src/server/systemMetrics.ts', {
  '@/utils/request': {
    get: async (path, options) => {
      calls.push({ path, options })
      return { data: { data: response } }
    },
  },
  '@/stores/userInfo': { useUserInfoStore: () => store },
})
test('系统指标 API 传递取消信号，校验身份且保留零占用与缺失指标', async () => {
  const signal = new AbortController().signal
  assert.equal((await api.getSystemMetricsApi(signal)).cpu.usagePercent, 0)
  assert.equal(calls[0].path, '/admin/system/metrics')
  assert.equal(calls[0].options.signal, signal)
  response = { ...sample(), memory: null, disks: [], cpu: { ...sample().cpu, usagePercent: null } }
  assert.equal((await api.getSystemMetricsApi()).memory, null)
  const before = calls.length
  store.data.user.role = 'user'
  await assert.rejects(api.getSystemMetricsApi(), /管理员/)
  assert.equal(calls.length, before)
  store.data.user.role = 'admin'
  store.isAuthenticated = false
  await assert.rejects(api.getSystemMetricsApi(), /管理员/)
  store.isAuthenticated = true
})
test('指标响应拒绝超限百分比、负值、无效时间及非数值，避免显示假数据', () => {
  assert.equal(api.validSystemMetrics(sample()), true)
  for (const change of [
    (data) => {
      data.cpu.usagePercent = 101
    },
    (data) => {
      data.cpu.usagePercent = NaN
    },
    (data) => {
      data.memory.availableBytes = -1
    },
    (data) => {
      data.memory.usagePercent = '50'
    },
    (data) => {
      data.disks[0].totalBytes = 0
    },
    (data) => {
      data.sampledAt = 'wrong'
    },
    (data) => {
      data.scope = 'browser'
    },
    (data) => {
      data.process.rssBytes = Infinity
    },
  ]) {
    const data = sample()
    change(data)
    assert.equal(api.validSystemMetrics(data), false)
  }
})
const renderer = Vue.createRenderer({
  createComment: () => ({}),
  insert() {},
  remove() {},
  parentNode: () => null,
  nextSibling: () => null,
})
const flush = async () => {
  await new Promise((resolve) => setImmediate(resolve))
  await Vue.nextTick()
}
function fixture(t) {
  const oldDocument = Object.getOwnPropertyDescriptor(globalThis, 'document')
  const events = new Map()
  const document = {
    hidden: false,
    addEventListener: (event, action) => events.set(event, action),
    removeEventListener: (event) => events.delete(event),
  }
  Object.defineProperty(globalThis, 'document', { value: document, configurable: true })
  const user = Vue.reactive({
    isAuthenticated: true,
    data: { token: 'admin', user: { role: 'admin' } },
  })
  const requests = []
  const active = Vue.ref(true)
  const module = loadProject('src/views/ControlPanel/useSystemMetrics.ts', {
    vue: Vue,
    '@/stores/userInfo': { useUserInfoStore: () => user },
    '@/server/systemMetrics': {
      getSystemMetricsApi: (signal) =>
        new Promise((resolve, reject) => requests.push({ signal, resolve, reject })),
    },
  })
  let state
  const app = renderer.createApp({
    setup() {
      state = module.useSystemMetrics(() => active.value)
      return () => null
    },
  })
  app.mount({})
  t.after(() => {
    app.unmount()
    if (oldDocument) Object.defineProperty(globalThis, 'document', oldDocument)
    else delete globalThis.document
  })
  return {
    state,
    user,
    requests,
    active,
    document,
    visibility: () => events.get('visibilitychange')(),
    app,
    module,
  }
}
test('最小化取消采样、拒绝迟到响应；恢复后加载，失败保留上次采样并明确报错', async (t) => {
  const f = fixture(t)
  assert.equal(f.requests.length, 1)
  f.active.value = false
  assert.equal(f.requests[0].signal.aborted, true)
  f.requests[0].resolve(sample())
  await flush()
  assert.equal(f.state.data.value, undefined)
  f.active.value = true
  f.requests[1].resolve(sample())
  await flush()
  assert.equal(f.state.data.value.cpu.usagePercent, 0)
  assert.equal(f.state.history.value.length, 1)
  f.state.autoRefresh.value = false
  await flush()
  const pending = f.state.refresh()
  f.requests[2].reject(new Error('network unavailable'))
  await pending
  assert.match(f.state.error.value, /network/)
  assert.equal(f.state.data.value.sampledAt, sample().sampledAt)
  f.document.hidden = true
  f.visibility()
  await flush()
  assert.equal(f.state.enabled.value, false)
  f.document.hidden = false
  f.visibility()
  assert.equal(f.requests.length, 4)
  f.app.unmount()
  assert.equal(f.requests[3].signal.aborted, true)
})
test('切换会话清空旧指标，降权后不继续请求', async (t) => {
  const f = fixture(t)
  f.requests[0].resolve(sample())
  await flush()
  f.user.data.token = 'new-admin'
  assert.equal(f.state.data.value, undefined)
  assert.equal(f.state.history.value.length, 0)
  f.requests[1].resolve(sample())
  await flush()
  f.user.data.user.role = 'user'
  assert.equal(f.state.data.value, undefined)
  const count = f.requests.length
  await f.state.refresh()
  assert.equal(f.requests.length, count)
})
test('自动刷新按完成后定时，关闭自动刷新清除计划；数值格式准确', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const f = fixture(t)
  f.requests[0].resolve(sample())
  await flush()
  t.mock.timers.tick(4999)
  assert.equal(f.requests.length, 1)
  t.mock.timers.tick(1)
  assert.equal(f.requests.length, 2)
  t.mock.timers.tick(10000)
  assert.equal(f.requests.length, 2, '不堆叠未完成请求')
  f.requests[1].resolve(sample())
  await flush()
  assert.equal(f.state.history.value.length, 1, '缓存命中不重复绘制时间点')
  f.state.autoRefresh.value = false
  await Vue.nextTick()
  t.mock.timers.tick(20000)
  assert.equal(f.requests.length, 2)
  assert.equal(f.module.formatBytes(0), '0 B')
  assert.equal(f.module.formatBytes(1024), '1.0 KiB')
  assert.equal(f.module.formatUptime(90060), '1 天 1 小时 1 分钟')
})

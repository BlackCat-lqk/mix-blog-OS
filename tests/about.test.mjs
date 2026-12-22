import test from 'node:test'
import assert from 'node:assert/strict'
import * as Vue from 'vue'
import { compileScript, parse } from '@vue/compiler-sfc'
import { loadProject, loadSource, readProject } from './helpers/modules.mjs'
import { aboutDocument } from './helpers/about.mjs'

const model = loadProject('src/views/About/content.ts')
const renderer = Vue.createRenderer({
  createComment: () => ({}),
  insert() {},
  remove() {},
  parentNode: () => null,
  nextSibling: () => null,
})
const deferred = () => {
  let resolve, reject
  const promise = new Promise((a, b) => {
    resolve = a
    reject = b
  })
  return { promise, resolve, reject }
}
const tick = async () => {
  await new Promise((resolve) => setImmediate(resolve))
  await Vue.nextTick()
}
function browser(t) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'window')
  const window = new EventTarget()
  window.confirm = () => true
  Object.defineProperty(globalThis, 'window', { configurable: true, value: window })
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'window', previous)
    else delete globalThis.window
  })
  return window
}
function hookFixture(t, getAboutPage, admin = false) {
  let app
  t.after(() => app?.unmount())
  const window = browser(t)
  const module = loadProject('src/views/About/useAboutPage.ts', {
    vue: Vue,
    '@/server/about': { getAboutPage },
  })
  let state
  app = renderer.createApp({
    setup() {
      state = module.useAboutPage(admin)
      return () => null
    },
  })
  app.mount({})
  return { state, app, window, event: module.aboutUpdatedEvent }
}
async function editorFixture(t, saveAboutPage) {
  const window = browser(t)
  const page = Vue.shallowRef()
  const store = Vue.reactive({ data: { token: 'current-session' } })
  const { descriptor } = parse(readProject('src/views/ControlPanel/components/AboutEditor.vue'))
  const component = loadSource(compileScript(descriptor, { id: 'about-editor-test' }).content, {
    vue: Vue,
    '@/stores/userInfo': { useUserInfoStore: () => store },
    '@/server/about': { saveAboutPage },
    '@/views/About/content': model,
    '@/views/About/useAboutPage': {
      useAboutPage: () => ({
        document: page,
        loading: Vue.ref(false),
        error: Vue.ref(''),
        load: async () => {},
      }),
      aboutUpdatedEvent: 'about-updated',
    },
    '@/components/FileUpload.vue': {},
  }).default
  let state
  const setup = component.setup
  component.setup = (props, context) => {
    state = setup(props, context)
    return () => null
  }
  const app = renderer.createApp(component)
  app.mount({})
  t.after(() => app.unmount())
  page.value = aboutDocument()
  await Vue.nextTick()
  return { state, page, app, window, store }
}

test('关于配置响应拒绝损坏结构，复制配置不会修改原对象', () => {
  const document = aboutDocument()
  assert.equal(model.readAboutDocument(document), document)
  for (const value of [
    null,
    {},
    { ...document, revision: 0 },
    { ...document, content: { ...document.content, labels: {} } },
    { ...document, content: { ...document.content, photos: [null] } },
  ])
    assert.throws(() => model.readAboutDocument(value), /格式/)
  const copy = model.copyAboutContent(Vue.reactive(document.content))
  copy.profile.name = 'changed'
  assert.equal(document.content.profile.name, '测试作者')
})

test('站点天数按日历计算，跨年与闰日正确，约定前后范围不越界', () => {
  const content = aboutDocument().content
  assert.equal(model.aboutStats(content, new Date(2026, 0, 1)).days, 365)
  content.site.startDate = '2024-02-28'
  assert.equal(model.aboutStats(content, new Date(2024, 2, 1)).days, 2)
  assert.equal(model.aboutStats(content, new Date(2020, 0, 1)).progress, 0)
  assert.equal(model.aboutStats(content, new Date(2040, 0, 1)).progress, 100)
  content.site.anniversaryDate = content.site.startDate
  assert.equal(model.aboutStats(content).progress, 0)
})

test('照片排序后上传仍匹配对应条目，类型与大小在发送前校验', () => {
  const document = aboutDocument()
  document.content.photos.reverse()
  const file = new File(['photo'], 'one.png', { type: 'image/png' })
  const body = model.aboutPayload(document, { 'photo:one': file })
  assert.equal(body.get('photo1'), file)
  assert.equal(body.get('photo0'), null)
  assert.equal(JSON.parse(body.get('content')).content.photos[0].id, 'two')
  assert.throws(
    () =>
      model.aboutPayload(document, {
        cover: new File(['<svg/>'], 'image.svg', { type: 'image/svg+xml' }),
      }),
    /仅支持/,
  )
  assert.throws(
    () =>
      model.aboutPayload(document, {
        cover: new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'big.png', { type: 'image/png' }),
      }),
    /5 MB/,
  )
})

test('公开与管理员 API 路径和取消信号正确，非管理员不能保存', async () => {
  const calls = []
  const store = { isAuthenticated: false, data: { user: { role: 'user' } } }
  const api = loadProject('src/server/about.ts', {
    '@/utils/request': {
      get: async (...args) => {
        calls.push(args)
        return { data: { data: aboutDocument() } }
      },
      put: async (...args) => {
        calls.push(args)
        return { data: { data: aboutDocument(2) } }
      },
    },
    '@/stores/userInfo': { useUserInfoStore: () => store },
    '@/views/About/content': model,
  })
  const controller = new AbortController()
  await api.getAboutPage(controller.signal)
  assert.equal(calls[0][0], '/about')
  assert.equal(calls[0][1].signal, controller.signal)
  await assert.rejects(api.getAboutPage(undefined, true), /管理员/)
  await assert.rejects(api.saveAboutPage(new FormData()), /管理员/)
  store.isAuthenticated = true
  store.data.user.role = 'admin'
  await api.getAboutPage(undefined, true)
  await api.saveAboutPage(new FormData(), controller.signal)
  assert.equal(calls[1][0], '/admin/about')
  assert.equal(calls[2][2].timeout, 600_000)
  assert.equal(calls[2][2].signal, controller.signal)
})

test('快速刷新只接收最新配置，关闭时中止请求，迟到结果不更新', async (t) => {
  const first = deferred(),
    second = deferred(),
    third = deferred()
  const requests = [first, second, third]
  const signals = []
  const { state, app } = hookFixture(t, (signal) => {
    signals.push(signal)
    return requests.shift().promise
  })
  const latest = state.load()
  assert.equal(signals[0].aborted, true)
  second.resolve(aboutDocument(2))
  await latest
  first.resolve(aboutDocument())
  await tick()
  assert.equal(state.document.value.revision, 2)
  const pending = state.load()
  app.unmount()
  assert.equal(signals[2].aborted, true)
  third.resolve(aboutDocument(3))
  await pending
  assert.equal(state.document.value.revision, 2)
})

test('刷新失败保留已有内容，保存事件可更新已打开的关于页面', async (t) => {
  let fails = false,
    revision = 1
  const { state, window, event } = hookFixture(t, async () => {
    if (fails) throw new Error('offline')
    return aboutDocument(revision)
  })
  await tick()
  fails = true
  await state.load()
  assert.equal(state.error.value, 'offline')
  assert.equal(state.document.value.revision, 1)
  fails = false
  revision = 2
  window.dispatchEvent(new Event(event))
  await tick()
  assert.equal(state.document.value.revision, 2)
})

test('编辑保存失败保留文案和文件，重复提交只发送一次请求', async (t) => {
  const request = deferred()
  let calls = 0
  const { state } = await editorFixture(t, () => {
    calls++
    return request.promise
  })
  state.form.value.profile.name = '修改后的名字'
  const file = new File(['cover'], 'cover.png', { type: 'image/png' })
  state.files.value.cover = file
  const pending = state.submit()
  await state.submit()
  assert.equal(calls, 1)
  request.reject(new Error('配置已被其他管理员更新，请重新加载后再保存'))
  await pending
  assert.equal(state.form.value.profile.name, '修改后的名字')
  assert.equal(state.files.value.cover, file)
  assert.match(state.mutationError.value, /其他管理员/)
  assert.equal(state.message.value, '')
})

test('保存成功同步服务端配置、清理文件并通知公开页面刷新', async (t) => {
  const next = aboutDocument(2)
  next.content.profile.name = '规范化姓名'
  const { state, window, page } = await editorFixture(t, async () => next)
  let updates = 0
  window.addEventListener('about-updated', () => updates++)
  state.form.value.profile.name = '新姓名'
  state.files.value.cover = new File(['image'], 'cover.png', { type: 'image/png' })
  await state.submit()
  await Vue.nextTick()
  assert.equal(page.value.revision, 2)
  assert.equal(state.form.value.profile.name, '规范化姓名')
  assert.deepEqual(state.files.value, {})
  assert.equal(state.dirty.value, false)
  assert.equal(updates, 1)
})

test('关闭编辑器取消保存，旧会话结果不更新配置或提示成功', async (t) => {
  for (const mode of ['close', 'session']) {
    const request = deferred()
    let signal
    const { state, app, store, page } = await editorFixture(t, (_body, token) => {
      signal = token
      return request.promise
    })
    state.form.value.profile.name = '新名字'
    const pending = state.submit()
    if (mode === 'close') {
      app.unmount()
      assert.equal(signal.aborted, true)
    } else store.data.token = 'other-session'
    request.resolve(aboutDocument(2))
    await pending
    assert.equal(page.value.revision, 1)
    assert.equal(state.message.value, '')
  }
})

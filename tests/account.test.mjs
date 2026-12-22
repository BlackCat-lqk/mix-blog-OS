import test from 'node:test'
import assert from 'node:assert/strict'
import * as Vue from 'vue'
import { compileScript, parse } from '@vue/compiler-sfc'
import { loadProject, loadSource, readProject } from './helpers/modules.mjs'

const validation = loadProject('src/utils/validation.ts')
const renderer = Vue.createRenderer({
  createComment: () => ({}),
  insert() {},
  remove() {},
  parentNode: () => null,
  nextSibling: () => null,
})

function fixture(t, api) {
  const store = Vue.reactive({
    data: {
      token: 'current-session',
      user: {
        _id: 'self',
        isLogin: true,
        userName: '原用户名',
        avatar: '/old.png',
        birthday: null,
        desc: '',
        sex: '',
      },
    },
    resets: 0,
    removeUserInfo() {
      this.resets++
      this.data.token = ''
    },
  })
  const { descriptor } = parse(readProject('src/views/Setting/components/AccountView.vue'))
  const component = loadSource(compileScript(descriptor, { id: 'account-test' }).content, {
    vue: Vue,
    '@/stores/userInfo': { useUserInfoStore: () => store },
    '@/server/user': api,
    '@/utils/validation': validation,
    '@/components/FileUpload.vue': { default: {} },
    '@/assets/icons/user.svg': { default: '' },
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
  return { state, store, app }
}

test('保存账户使用服务端规范化资料和新头像，清理已上传文件并阻止重复提交', async (t) => {
  let resolve,
    signal,
    payload,
    calls = 0
  const pending = new Promise((done) => {
    resolve = done
  })
  const { state, store } = fixture(t, {
    updateUsersInfoApi: (body, token) => {
      calls++
      payload = body
      signal = token
      return pending
    },
  })
  state.form.userName = '新用户名'
  const file = new File(['avatar'], 'avatar.png', { type: 'image/png' })
  state.form.coverUrl = file
  const saving = state.submit()
  await state.submit()
  assert.equal(calls, 1)
  assert.equal(payload.get('userName'), '新用户名')
  assert.equal(payload.get('avatar'), file)
  assert.equal(signal.aborted, false)
  resolve({ ...store.data.user, userName: '新用户名', avatar: '/uploads/avatars/new.png' })
  await saving
  assert.equal(store.data.user.avatar, '/uploads/avatars/new.png')
  assert.equal(store.data.user.userName, '新用户名')
  assert.equal(store.data.user.isLogin, true)
  assert.equal(state.form.coverUrl, null)
  assert.equal(state.message.value, '个人资料已保存。')
})

test('保存失败保留输入与文件，无效账户响应不会覆盖当前资料', async (t) => {
  let fail = true
  const { state, store } = fixture(t, {
    updateUsersInfoApi: async () => {
      if (fail) throw new Error('保存失败')
      return { _id: 'different-account', avatar: '/wrong.png' }
    },
  })
  const file = new File(['avatar'], 'avatar.png', { type: 'image/png' })
  state.form.coverUrl = file
  await state.submit()
  assert.equal(state.error.value, '保存失败')
  assert.equal(state.form.coverUrl, file)
  fail = false
  await state.submit()
  assert.match(state.error.value, /账户资料不正确/)
  assert.equal(store.data.user.avatar, '/old.png')
})

test('关闭账户页中止上传，迟到结果不修改用户或显示成功', async (t) => {
  let resolve, signal
  const pending = new Promise((done) => {
    resolve = done
  })
  const { state, store, app } = fixture(t, {
    updateUsersInfoApi: (_body, token) => {
      signal = token
      return pending
    },
  })
  const saving = state.submit()
  app.unmount()
  assert.equal(signal.aborted, true)
  resolve({ ...store.data.user, avatar: '/late.png' })
  await saving
  assert.equal(store.data.user.avatar, '/old.png')
  assert.equal(state.message.value, '')
})

test('旧会话的保存或退出结果不能更新、注销新会话', async (t) => {
  for (const action of ['save', 'logout']) {
    let resolve
    const pending = new Promise((done) => {
      resolve = done
    })
    const { state, store } = fixture(t, {
      updateUsersInfoApi: () => pending,
      logOutUserApi: () => pending,
    })
    const result = action === 'save' ? state.submit() : state.outLogin()
    store.data.token = 'new-session'
    resolve({ ...store.data.user, avatar: '/stale.png' })
    await result
    assert.equal(store.resets, 0)
    assert.equal(store.data.token, 'new-session')
    assert.equal(store.data.user.avatar, '/old.png')
    assert.equal(state.message.value, '')
  }
})

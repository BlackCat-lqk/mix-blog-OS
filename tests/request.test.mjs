import test from 'node:test'
import assert from 'node:assert/strict'
import axios from 'axios'
import { loadProject } from './helpers/modules.mjs'

function fixture() {
  const store = {
    data: { token: 'current-token' },
    resets: 0,
    removeUserInfo() {
      this.data.token = ''
      this.resets++
    },
  }
  const request = loadProject('src/utils/request.ts', {
    axios,
    '@/stores/userInfo': { useUserInfoStore: () => store },
  }).default
  const response = (data, config) => ({ data, status: 200, statusText: 'OK', headers: {}, config })
  return { store, request, response }
}

test('请求使用当前内存 token，浏览器存储不可用时仍能发送，普通请求有较短超时', async (t) => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    get() {
      throw new Error('Storage is disabled')
    },
  })
  t.after(() => {
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor)
    else delete globalThis.localStorage
  })
  const { request, store, response } = fixture()
  const calls = []
  const adapter = async (config) => {
    calls.push(config)
    return response({ data: { code: 200, data: 'ok' } }, config)
  }
  assert.equal((await request.get('/example', { adapter })).data.data, 'ok')
  store.data.token = 'new-token'
  await request.get('/example', { adapter, timeout: 600_000 })
  store.data.token = ''
  await request.get('/example', { adapter })
  assert.equal(calls[0].headers.Authorization, 'Bearer current-token')
  assert.equal(calls[0].timeout, 15_000)
  assert.equal(calls[1].headers.Authorization, 'Bearer new-token')
  assert.equal(calls[1].timeout, 600_000)
  assert.equal(calls[2].headers.Authorization, undefined)
})

test('无效响应返回明确错误，业务失败保留服务器说明', async () => {
  const { request, response } = fixture()
  for (const data of [null, '', {}, { data: null }, { data: { code: 2000, message: {} } }]) {
    await assert.rejects(
      request.get('/example', {
        adapter: async (config) => response(data, config),
      }),
      /服务器响应格式不正确/,
    )
  }
  await assert.rejects(
    request.get('/example', {
      adapter: async (config) => response({ data: { code: 409, message: '邮箱已存在' } }, config),
    }),
    /邮箱已存在/,
  )
})

test('请求取消保留 Axios 取消错误，超时与网关错误给出可操作提示', async () => {
  const { request } = fixture()
  const cancellation = new axios.CanceledError('user cancelled')
  await assert.rejects(
    request.get('/example', {
      adapter: async () => {
        throw cancellation
      },
    }),
    (error) => error === cancellation && axios.isCancel(error),
  )
  for (const code of ['ECONNABORTED', 'ETIMEDOUT']) {
    await assert.rejects(
      request.get('/example', {
        adapter: async () => {
          throw new axios.AxiosError('timeout', code)
        },
      }),
      /连接超时/,
    )
  }
  await assert.rejects(
    request.get('/example', {
      adapter: async (config) => {
        throw new axios.AxiosError('Bad Gateway', 'ERR_BAD_RESPONSE', config, null, {
          status: 502,
          data: '<html>Bad Gateway</html>',
          headers: {},
        })
      },
    }),
    /服务暂时无法连接/,
  )
})

test('HTTP 401 和业务 401 注销会话，限流保留 retryAfter 且不注销', async () => {
  const { request, store, response } = fixture()
  await assert.rejects(
    request.get('/example', {
      adapter: async (config) => {
        throw new axios.AxiosError('Too Many Requests', 'ERR_BAD_REQUEST', config, null, {
          status: 429,
          data: { message: '请稍后再试' },
          headers: { 'retry-after': '60' },
        })
      },
    }),
    (error) => error.message === '请稍后再试' && error.retryAfter === 60,
  )
  assert.equal(store.resets, 0)
  await assert.rejects(
    request.get('/example', {
      adapter: async (config) => response({ data: { code: 401, message: '登录过期' } }, config),
    }),
    /登录过期/,
  )
  assert.equal(store.resets, 1)
  store.data.token = 'another-token'
  await assert.rejects(
    request.get('/example', {
      adapter: async (config) => {
        throw new axios.AxiosError('Unauthorized', 'ERR_BAD_REQUEST', config, null, {
          status: 401,
          data: {},
          headers: {},
        })
      },
    }),
  )
  assert.equal(store.resets, 2)
})

test('旧 token 的 HTTP 或业务 401 不会注销刚刚建立的新会话', async () => {
  for (const kind of ['http', 'business']) {
    const { store, request, response } = fixture()
    let finish, started
    const ready = new Promise((resolve) => {
      started = resolve
    })
    const pending = request.get('/example', {
      adapter: (config) =>
        new Promise((resolve, reject) => {
          finish = () => {
            if (kind === 'business') {
              resolve(response({ data: { code: 401, message: '旧会话过期' } }, config))
            } else {
              reject(
                new axios.AxiosError('旧会话过期', 'ERR_BAD_REQUEST', config, null, {
                  status: 401,
                  data: {},
                  headers: {},
                }),
              )
            }
          }
          started()
        }),
    })
    await ready
    store.data.token = 'new-session'
    const rejected = assert.rejects(pending)
    finish()
    await rejected
    assert.equal(store.data.token, 'new-session')
    assert.equal(store.resets, 0)
  }
})

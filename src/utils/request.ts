import axios, { type InternalAxiosRequestConfig } from 'axios'
import { useUserInfoStore } from '@/stores/userInfo'

const service = axios.create({
  baseURL: '/api',
  timeout: 15_000,
})

service.interceptors.request.use((config) => {
  // Pinia is the source of truth. Damaged or unavailable localStorage must not
  // block requests, and a recently changed token must take effect immediately.
  const token = useUserInfoStore().data?.token
  if (typeof token === 'string' && token) {
    config.headers['Authorization'] = `Bearer ${token}`
  }
  return config
})

function expireSession(config?: InternalAxiosRequestConfig) {
  const store = useUserInfoStore()
  // A delayed 401 for an old token must not sign out a newly established session.
  if (!config || config.headers.Authorization === `Bearer ${store.data.token}`)
    store.removeUserInfo()
}

// 响应拦截器
service.interceptors.response.use(
  (response) => {
    const res = response.data
    const payload = res?.data
    if (payload?.code === 200) {
      return res
    } else {
      if (payload?.code === 401) expireSession(response.config)
      const message =
        typeof payload?.message === 'string' && payload.message
          ? payload.message
          : '服务器响应格式不正确，请稍后重试'
      return Promise.reject(new Error(message))
    }
  },
  (error) => {
    // Preserve cancellation identity so callers can distinguish it from failures.
    if (error.code === 'ERR_CANCELED') return Promise.reject(error)
    if (error.response?.status === 401) expireSession(error.config)
    const payload = error.response?.data as
      | { data?: { message?: unknown }; message?: unknown }
      | undefined
    const fallback = [502, 503, 504].includes(error.response?.status)
      ? '服务暂时无法连接，请稍后重试'
      : error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT'
        ? '连接超时，请检查网络后重试'
        : !error.response
          ? '网络连接异常，请检查网络后重试'
          : error.message || '请求失败，请稍后重试'
    const message = payload?.data?.message ?? payload?.message
    const msg = typeof message === 'string' && message ? message : fallback
    const retryAfter = Number(error.response?.headers?.['retry-after'])
    return Promise.reject(
      Object.assign(new Error(msg), {
        retryAfter: Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : undefined,
      }),
    )
  },
)

export default service

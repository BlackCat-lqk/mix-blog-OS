import request from '@/utils/request'
import { useUserInfoStore } from '@/stores/userInfo'
import { readAboutDocument } from '@/views/About/content'
import type { AboutDocument, ApiResult } from '@/tsInterface/index'

function requireAdmin() {
  const store = useUserInfoStore()
  if (!store.isAuthenticated || store.data.user.role !== 'admin')
    throw new Error('请使用管理员账号管理关于页面')
}

export async function getAboutPage(signal?: AbortSignal, admin = false): Promise<AboutDocument> {
  if (admin) requireAdmin()
  const result = await request.get<never, ApiResult<AboutDocument>>(
    admin ? '/admin/about' : '/about',
    { signal },
  )
  return readAboutDocument(result.data.data)
}

export async function saveAboutPage(body: FormData, signal?: AbortSignal): Promise<AboutDocument> {
  requireAdmin()
  const result = await request.put<never, ApiResult<AboutDocument>>('/admin/about', body, {
    signal,
    timeout: 600_000,
  })
  return readAboutDocument(result.data.data)
}

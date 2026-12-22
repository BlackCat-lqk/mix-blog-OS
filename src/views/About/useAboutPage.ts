import { onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import { getAboutPage } from '@/server/about'
import type { AboutDocument } from '@/tsInterface/index'

export const aboutUpdatedEvent = 'mix-os:about-updated'

export function useAboutPage(admin = false) {
  const document = shallowRef<AboutDocument>()
  const loading = ref(false)
  const error = ref('')
  let controller: AbortController | undefined
  let version = 0
  let disposed = false
  async function load() {
    if (disposed) return
    controller?.abort()
    controller = new AbortController()
    const current = ++version
    loading.value = true
    error.value = ''
    try {
      const result = await getAboutPage(controller.signal, admin)
      if (!disposed && current === version) document.value = result
    } catch (cause) {
      if (!disposed && current === version)
        error.value = cause instanceof Error ? cause.message : '关于页面加载失败'
    } finally {
      if (current === version) loading.value = false
    }
  }
  onMounted(() => {
    void load()
    if (!admin) window.addEventListener(aboutUpdatedEvent, load)
  })
  onBeforeUnmount(() => {
    disposed = true
    ++version
    controller?.abort()
    if (!admin) window.removeEventListener(aboutUpdatedEvent, load)
  })
  return { document, loading, error, load }
}

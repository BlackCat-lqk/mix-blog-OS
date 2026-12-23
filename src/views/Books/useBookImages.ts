import { onBeforeUnmount, ref, watch } from 'vue'
import type { Book } from '@/tsInterface/index'
import { loadBookImages } from './bookImages'

export function useBookImages(book: () => Book, coverOnly = false) {
  const urls = ref<Record<string, string>>({})
  const error = ref('')
  const loading = ref(false)
  let revision = 0
  function release() {
    Object.values(urls.value).forEach((url) => URL.revokeObjectURL(url))
    urls.value = {}
  }
  async function load() {
    const current = ++revision
    const value = book()
    release()
    error.value = ''
    loading.value = false
    if (coverOnly ? !value.coverImage : !value.images?.length && !value.coverImage) return
    loading.value = true
    try {
      const images = await loadBookImages(value.imageKey || value.id)
      if (current !== revision) return
      urls.value = Object.fromEntries(
        Object.entries(images)
          .filter(([id, blob]) => blob instanceof Blob && (!coverOnly || id === value.coverImage))
          .map(([id, blob]) => [id, URL.createObjectURL(blob)]),
      )
      if (value.images?.some((image) => !images[image.id]))
        error.value = '部分图片未保存在本机或格式暂不支持，可重新导入原 MOBI 文件。'
    } catch {
      if (current === revision) error.value = '图书图片暂时无法读取，请重试。'
    } finally {
      if (current === revision) loading.value = false
    }
  }
  watch(
    [() => book().id, () => book().imageKey, () => book().images, () => book().coverImage],
    load,
    { immediate: true },
  )
  onBeforeUnmount(() => {
    revision++
    release()
  })
  return { urls, error, loading, reload: load }
}

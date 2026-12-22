import { onBeforeUnmount, ref } from 'vue'
import type { BookTranslation, TranslationLanguage } from '@/tsInterface/index'
import { detectTranslationLanguage, translateBookText } from '@/server/translation'

function preferredLanguage(preferenceKey: string): TranslationLanguage | undefined {
  try {
    const value = localStorage.getItem(preferenceKey)
    if (value === 'en' || value === 'zh-CN') return value
  } catch {
    /* Translation does not require preference storage. */
  }
}

export function useTranslation(preferenceKey = 'mix-os-books-translation-language') {
  const text = ref('')
  const target = ref<TranslationLanguage>(preferredLanguage(preferenceKey) ?? 'zh-CN')
  const result = ref<BookTranslation>()
  const loading = ref(false)
  const error = ref('')
  let controller: AbortController | undefined
  let requested = false

  function cancel() {
    controller?.abort()
    loading.value = false
  }
  function clear() {
    cancel()
    text.value = ''
    result.value = undefined
    error.value = ''
    requested = false
  }
  function selectText(value: string) {
    clear()
    text.value = value.trim()
    target.value =
      preferredLanguage(preferenceKey) ??
      (detectTranslationLanguage(value) === 'en' ? 'zh-CN' : 'en')
  }
  async function translate() {
    cancel()
    const current = new AbortController()
    controller = current
    requested = true
    result.value = undefined
    error.value = ''
    loading.value = true
    try {
      const translation = await translateBookText(text.value, target.value, current.signal)
      if (!current.signal.aborted) result.value = translation
    } catch (cause) {
      if (current.signal.aborted) return
      error.value =
        cause instanceof Error && cause.name === 'TimeoutError'
          ? '翻译请求超时，请重试'
          : cause instanceof TypeError
            ? '无法连接翻译服务，请检查网络后重试'
            : cause instanceof Error
              ? cause.message
              : '翻译失败，请重试'
    } finally {
      if (!current.signal.aborted) loading.value = false
    }
  }
  function changeTarget(language: TranslationLanguage) {
    if (language !== 'en' && language !== 'zh-CN') return
    if (target.value === language) return
    cancel()
    target.value = language
    result.value = undefined
    error.value = ''
    try {
      localStorage.setItem(preferenceKey, language)
    } catch {
      /* Optional preference. */
    }
    if (requested) void translate()
  }
  onBeforeUnmount(cancel)
  return { text, target, result, loading, error, selectText, changeTarget, translate, clear }
}

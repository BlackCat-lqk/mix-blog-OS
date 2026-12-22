import { computed, onBeforeUnmount, ref, watch } from 'vue'
import type { TranslationLanguage } from '@/tsInterface/index'
import { maxTranslationBytes, translateBookText } from '@/server/translation'

export const languageTranslationLimit = 6000
export function translationBytes(text: string): number {
  return new TextEncoder().encode(text).length
}

export function splitTranslationText(value: string, limit = maxTranslationBytes): string[] {
  if (limit < 4) throw new Error('分段上限不能少于 4 字节')
  const chunks: string[] = []
  let remaining = value.trim()
  while (remaining) {
    if (translationBytes(remaining) <= limit) {
      chunks.push(remaining)
      break
    }
    let bytes = 0,
      end = 0
    for (const character of remaining) {
      const size = translationBytes(character)
      if (bytes + size > limit) break
      bytes += size
      end += character.length
    }
    const prefix = remaining.slice(0, end)
    const boundaries = [...prefix.matchAll(/[.!?。！？;；]\s*|\s+/gu)]
    const boundary = boundaries.at(-1)
    if (boundary && boundary.index + boundary[0].length >= end / 2)
      end = boundary.index + boundary[0].length
    const chunk = remaining.slice(0, end).trim()
    if (chunk) chunks.push(chunk)
    remaining = remaining.slice(end).trim()
  }
  return chunks
}

export function useLanguageTranslation(suspended: () => boolean = () => false) {
  const input = ref('')
  const direction = ref<'zh-en' | 'en-zh'>('zh-en')
  const result = ref('')
  const loading = ref(false)
  const error = ref('')
  const completed = ref(0)
  const total = ref(0)
  const complete = ref(false)
  const bytes = computed(() => translationBytes(input.value))
  const source = computed<TranslationLanguage>(() => (direction.value === 'zh-en' ? 'zh-CN' : 'en'))
  const target = computed<TranslationLanguage>(() => (direction.value === 'zh-en' ? 'en' : 'zh-CN'))
  const cache = new Map<string, string>()
  let controller: AbortController | undefined

  function cancel(notify = false) {
    const pending = loading.value
    controller?.abort()
    loading.value = false
    if (notify && pending) error.value = '翻译已停止。已完成的译文保留，点击重试可继续。'
  }
  function invalidate() {
    cancel()
    result.value = ''
    error.value = ''
    completed.value = 0
    total.value = 0
    complete.value = false
  }
  watch([input, direction], invalidate, { flush: 'sync' })
  watch(suspended, (value) => {
    if (value) cancel(true)
  })
  async function translate() {
    cancel()
    error.value = ''
    complete.value = false
    if (!input.value.trim()) {
      error.value = '请输入需要翻译的文字。'
      return
    }
    if (bytes.value > languageTranslationLimit) {
      error.value = '文字过长，请缩短至 6000 字节以内（约 2000 个汉字）。'
      return
    }
    if (suspended()) return
    const chunks = splitTranslationText(input.value)
    const current = new AbortController()
    controller = current
    const from = source.value,
      to = target.value
    const output: string[] = []
    completed.value = 0
    total.value = chunks.length
    result.value = ''
    loading.value = true
    try {
      for (const chunk of chunks) {
        current.signal.throwIfAborted()
        const key = `${from}|${to}|${chunk}`
        let translated = cache.get(key)
        if (!translated) {
          translated = (await translateBookText(chunk, to, current.signal, from)).text
          current.signal.throwIfAborted()
          if (cache.size >= 64) cache.delete(cache.keys().next().value!)
          cache.set(key, translated)
        }
        output.push(translated)
        result.value = output.join('\n\n')
        completed.value = output.length
      }
      complete.value = true
    } catch (cause) {
      if (current.signal.aborted) return
      const reason =
        cause instanceof Error && cause.name === 'TimeoutError'
          ? '翻译请求超时，请重试。'
          : cause instanceof TypeError
            ? '无法连接翻译服务，请检查网络后重试。'
            : cause instanceof Error
              ? cause.message
              : '翻译失败，请重试。'
      error.value = completed.value
        ? `已完成 ${completed.value} / ${total.value} 段，其余尚未翻译。${reason}`
        : reason
    } finally {
      if (controller === current && !current.signal.aborted) loading.value = false
    }
  }
  function swap() {
    const nextInput = complete.value ? result.value : input.value
    direction.value = direction.value === 'zh-en' ? 'en-zh' : 'zh-en'
    input.value = nextInput
  }
  onBeforeUnmount(() => cancel())
  return {
    input,
    direction,
    source,
    target,
    result,
    bytes,
    loading,
    error,
    completed,
    total,
    complete,
    translate,
    swap,
    cancel,
    clear: () => {
      input.value = ''
      invalidate()
    },
  }
}

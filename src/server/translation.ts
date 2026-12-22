import type {
  BookTranslation,
  MyMemoryTranslationResponse,
  TranslationLanguage,
} from '@/tsInterface/index'

export const maxTranslationBytes = 500
export const translationLanguages: Record<TranslationLanguage, string> = {
  'zh-CN': '中文',
  en: 'English',
}

export function detectTranslationLanguage(text: string): TranslationLanguage {
  return /[\p{Script=Han}]/u.test(text) ? 'zh-CN' : 'en'
}

export async function translateBookText(
  value: string,
  target: TranslationLanguage,
  signal?: AbortSignal,
  sourceLanguage?: TranslationLanguage,
): Promise<BookTranslation> {
  const text = value.trim()
  if (!text) throw new Error('请先选中需要翻译的文字')
  if (new TextEncoder().encode(text).length > maxTranslationBytes) {
    throw new Error('选中文字过长，请缩短后重试（最多 500 字节，约 160 个汉字）')
  }
  signal?.throwIfAborted()
  const source = sourceLanguage ?? detectTranslationLanguage(text)
  if (source === target) return { text, source, target }
  const url = new URL('https://api.mymemory.translated.net/get')
  url.search = new URLSearchParams({ q: text, langpair: `${source}|${target}` }).toString()
  const timeout = AbortSignal.timeout(15000)
  const response = await fetch(url, {
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  })
  if (response.status === 429) throw new Error('翻译服务额度暂时用尽，请稍后重试')
  if (!response.ok) throw new Error('翻译服务暂时不可用，请稍后重试')
  const data: MyMemoryTranslationResponse | null = await response.json()
  if (data?.quotaFinished || Number(data?.responseStatus) === 429) {
    throw new Error('翻译服务额度暂时用尽，请稍后重试')
  }
  if (
    Number(data?.responseStatus) !== 200 ||
    typeof data?.responseData?.translatedText !== 'string' ||
    !data.responseData.translatedText.trim()
  ) {
    throw new Error('未能获取译文，请稍后重试')
  }
  return { text: data.responseData.translatedText.trim(), source, target }
}

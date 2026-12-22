import type {
  LanguageArticle,
  LanguageReadingLevel,
  LanguageReadingState,
} from '@/tsInterface/index'
import { articles, readingLevels } from './articles'

export const READING_STORAGE_KEY = 'mix-os-language-reading-v1'
export const readingFontSizes = [16, 18, 20, 22]
export function emptyReadingState(): LanguageReadingState {
  return { version: 1, level: 'A1', fontSize: 18, bilingual: false, bookmarks: [], records: {} }
}
export function wordCount(article: LanguageArticle): number {
  return article.paragraphs.reduce(
    (count, paragraph) =>
      count + (paragraph.en.match(/[A-Za-z]+(?:[’'-][A-Za-z]+)*/g)?.length ?? 0),
    0,
  )
}
export function readingMinutes(article: LanguageArticle): number {
  const pace = readingLevels.find((level) => level.id === article.level)!.pace
  return Math.max(1, Math.ceil(wordCount(article) / pace))
}
export function filterArticles(
  level: LanguageReadingLevel,
  query: string,
  bookmarks?: string[],
): LanguageArticle[] {
  const keyword = query.trim().toLowerCase()
  return articles.filter(
    (article) =>
      article.level === level &&
      (!bookmarks || bookmarks.includes(article.id)) &&
      `${article.title} ${article.subtitle} ${article.topic} ${article.summary}`
        .toLowerCase()
        .includes(keyword),
  )
}
export function recordReading(
  state: LanguageReadingState,
  id: string,
  paragraph: number,
  completed = false,
  now = Date.now(),
): LanguageReadingState {
  const article = articles.find((item) => item.id === id)
  if (
    !article ||
    !Number.isInteger(paragraph) ||
    paragraph < 0 ||
    paragraph >= article.paragraphs.length
  )
    return state
  return {
    ...state,
    records: {
      ...state.records,
      [id]: {
        paragraph,
        completed: completed || (state.records[id]?.completed ?? false),
        updatedAt: now,
      },
    },
  }
}
export function readingPercent(state: LanguageReadingState, id: string): number {
  const record = state.records[id]
  const article = articles.find((item) => item.id === id)
  if (!record || !article) return 0
  return record.completed ? 100 : Math.round((record.paragraph / article.paragraphs.length) * 100)
}
export function loadReadingState(storage?: Pick<Storage, 'getItem'>): {
  state: LanguageReadingState
  error: string
} {
  try {
    const raw = (storage ?? localStorage).getItem(READING_STORAGE_KEY)
    if (!raw) return { state: emptyReadingState(), error: '' }
    const data = JSON.parse(raw)
    if (
      !data ||
      data.version !== 1 ||
      !Array.isArray(data.bookmarks) ||
      !data.records ||
      typeof data.records !== 'object'
    )
      throw new Error('Invalid reading state')
    const state = emptyReadingState()
    if (readingLevels.some((level) => level.id === data.level)) state.level = data.level
    if (readingFontSizes.includes(data.fontSize)) state.fontSize = data.fontSize
    state.bilingual = data.bilingual === true
    state.bookmarks = articles
      .filter((article) => data.bookmarks.includes(article.id))
      .map((article) => article.id)
    for (const article of articles) {
      const record = data.records[article.id]
      if (
        record &&
        Number.isInteger(record.paragraph) &&
        record.paragraph >= 0 &&
        record.paragraph < article.paragraphs.length &&
        typeof record.completed === 'boolean' &&
        Number.isFinite(record.updatedAt) &&
        record.updatedAt > 0 &&
        record.updatedAt <= 8.64e15
      ) {
        state.records[article.id] = {
          paragraph: record.paragraph,
          completed: record.completed,
          updatedAt: record.updatedAt,
        }
      }
    }
    return { state, error: '' }
  } catch {
    return {
      state: emptyReadingState(),
      error: '阅读记录暂时无法读取，仍可继续阅读。请检查浏览器存储设置。',
    }
  }
}
export function saveReadingState(state: LanguageReadingState, storage?: Pick<Storage, 'setItem'>) {
  const destination = storage ?? localStorage
  destination.setItem(READING_STORAGE_KEY, JSON.stringify(state))
}

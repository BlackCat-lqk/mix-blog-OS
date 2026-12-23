import type { Book } from '@/tsInterface/index'

export const booksStorageKey = 'mix-os-books-v1'
export const maxBookBytes = 512 * 1024
const maxStoredMobiCharacters = 1024 * 1024

export function bookPages(text: string): string[] {
  const paragraphs = text
    .replace(/\r\n?/g, '\n')
    .trim()
    .split(/\n\s*\n/)
  const pages: string[] = []
  let page = ''
  for (const paragraph of paragraphs) {
    // Split long paragraphs at code points so supplementary characters stay intact.
    const characters = Array.from(paragraph)
    for (let i = 0; i < characters.length; i += 650) {
      const part = characters.slice(i, i + 650).join('')
      if (page && page.length + part.length > 900) {
        pages.push(page)
        page = ''
      }
      page += `${page ? '\n\n' : ''}${part}`
    }
  }
  if (page) pages.push(page)
  return pages.length ? pages : ['']
}

export function bookProgress(book: Book): number {
  if (book.finished) return 100
  if (!book.started) return 0
  return Math.round(
    (book.page / (book.text ? paginateBook(book).pages.length : Math.max(1, book.pageCount ?? 1))) *
      100,
  )
}

export function paginateBook(book: Pick<Book, 'text' | 'chapters'>): {
  pages: string[]
  chapters: { title: string; page: number }[]
} {
  if (!book.chapters?.length) return { pages: bookPages(book.text), chapters: [] }
  const pages: string[] = []
  const chapters: { title: string; page: number }[] = []
  for (const [index, chapter] of book.chapters.entries()) {
    chapters.push({ title: chapter.title, page: pages.length })
    pages.push(...bookPages(book.text.slice(chapter.start, book.chapters[index + 1]?.start)))
  }
  return { pages, chapters }
}

function restoreBook(value: unknown): Book | null {
  if (!value || typeof value !== 'object') return null
  const book = value as Book
  if (
    typeof book.id !== 'string' ||
    typeof book.title !== 'string' ||
    typeof book.text !== 'string' ||
    typeof book.author !== 'string' ||
    !['online', 'local'].includes(book.source) ||
    book.text.length > (book.format === 'mobi' ? maxStoredMobiCharacters : maxBookBytes)
  )
    return null
  const pageCount =
    Number.isSafeInteger(book.pageCount) && book.pageCount! > 0 && book.pageCount! <= 1000000
      ? book.pageCount!
      : 1
  const chapters =
    Array.isArray(book.chapters) &&
    book.chapters.length <= 10000 &&
    book.chapters.every(
      (chapter, index, items) =>
        chapter &&
        typeof chapter.title === 'string' &&
        Number.isInteger(chapter.start) &&
        chapter.start >= 0 &&
        chapter.start < book.text.length &&
        (index === 0 ? chapter.start === 0 : chapter.start > items[index - 1]!.start),
    )
      ? book.chapters.map((chapter) => ({
          title: chapter.title.slice(0, 200),
          start: chapter.start,
        }))
      : undefined
  const images =
    Array.isArray(book.images) &&
    book.images.length <= 10000 &&
    book.images.length === (book.text.match(/\uFFFC/g)?.length ?? 0) &&
    book.images.every(
      (image) =>
        image &&
        typeof image.id === 'string' &&
        /^(?:record|embedded|missing)-\d+$/.test(image.id) &&
        typeof image.alt === 'string',
    )
      ? book.images.map((image) => ({ id: image.id, alt: image.alt.slice(0, 500) }))
      : undefined
  return {
    ...book,
    format: book.format === 'mobi' ? 'mobi' : 'txt',
    chapters,
    ...(images ? { images } : {}),
    ...(book.images && !images ? { images: undefined } : {}),
    ...(book.coverImage && !/^(?:record|embedded)-\d+$/.test(book.coverImage)
      ? { coverImage: undefined }
      : {}),
    category: typeof book.category === 'string' ? book.category : '本地书籍',
    subtitle: typeof book.subtitle === 'string' ? book.subtitle : '',
    palette: ['sage', 'blue', 'ochre', 'rose', 'terracotta', 'plum'].includes(book.palette)
      ? book.palette
      : 'sage',
    motif: ['leaf', 'lake', 'hills', 'moon'].includes(book.motif) ? book.motif : 'leaf',
    page: Math.max(
      0,
      Math.min(
        Number.isInteger(book.page) ? book.page : 0,
        book.source === 'online' && !book.text
          ? pageCount - 1
          : paginateBook({ text: book.text, chapters }).pages.length - 1,
      ),
    ),
    ...(book.source === 'online' ? { pageCount } : {}),
    started: book.started === true,
    finished: book.finished === true,
    want: book.want === true,
    addedAt: Number.isFinite(book.addedAt) ? book.addedAt : 0,
    lastRead: Number.isFinite(book.lastRead) ? book.lastRead : 0,
  }
}

export function loadBooks(): { books: Book[]; error: string } {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(booksStorageKey) ?? 'null')
    if (value !== null && !Array.isArray(value)) throw new Error('Invalid library')
    const restored = Array.isArray(value)
      ? value.map(restoreBook).filter((book): book is Book => book !== null)
      : []
    return { books: restored, error: '' }
  } catch {
    return {
      books: [],
      error: '无法读取本地书库，请检查浏览器存储权限。',
    }
  }
}

export function saveBooks(books: Book[]) {
  try {
    localStorage.setItem(
      booksStorageKey,
      JSON.stringify(
        books.map((book) =>
          book.source === 'online'
            ? {
                ...book,
                text: '',
                chapters: undefined,
                images: undefined,
                coverImage: undefined,
                imageKey: undefined,
                pageCount: book.text ? paginateBook(book).pages.length : book.pageCount,
              }
            : book,
        ),
      ),
    )
  } catch {
    throw new Error('书库保存失败，浏览器存储空间可能不足或未允许存储。请释放空间后重试。')
  }
}

export async function importTextBook(file: File): Promise<Book> {
  if (!/\.txt$/i.test(file.name)) throw new Error('请选择 UTF-8 编码的 .txt 文件')
  if (file.size > maxBookBytes) throw new Error('单本书籍不能超过 512 KB')
  const text = (await file.text())
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n')
    .trim()
  if (!text || text.includes('\0') || text.includes('\uFFFD'))
    throw new Error('文件为空或不是有效的 UTF-8 文本，请转换编码后重试')
  return {
    id: `local-${crypto.randomUUID()}`,
    title: file.name.replace(/\.txt$/i, ''),
    author: '本地导入',
    subtitle: '',
    category: '本地书籍',
    palette: 'blue',
    motif: 'lake',
    text,
    source: 'local',
    format: 'txt',
    page: 0,
    started: false,
    want: false,
    finished: false,
    addedAt: Date.now(),
    lastRead: 0,
  }
}

export async function importLocalBook(file: File, signal?: AbortSignal): Promise<Book> {
  signal?.throwIfAborted()
  if (/\.txt$/i.test(file.name)) return importTextBook(file)
  if (/\.mobi$/i.test(file.name)) {
    const { importMobiBook } = await import('./mobi')
    return importMobiBook(file, signal)
  }
  throw new Error('请选择 .txt 或 .mobi 格式的图书。')
}

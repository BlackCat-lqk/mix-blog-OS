import type { Book } from '@/tsInterface/index'
import { sampleBooks } from './data'

export const booksStorageKey = 'mix-os-books-v1'
export const maxBookBytes = 512 * 1024

export function bookPages(text: string): string[] {
  const paragraphs = text.replace(/\r\n?/g, '\n').trim().split(/\n\s*\n/)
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
  return Math.round(book.page / bookPages(book.text).length * 100)
}

function restoreBook(value: unknown): Book | null {
  if (!value || typeof value !== 'object') return null
  const book = value as Book
  if (typeof book.id !== 'string' || typeof book.title !== 'string' || typeof book.text !== 'string'
    || typeof book.author !== 'string' || !['sample', 'local'].includes(book.source)
    || book.text.length > maxBookBytes) return null
  return {
    ...book,
    category: typeof book.category === 'string' ? book.category : '本地书籍',
    subtitle: typeof book.subtitle === 'string' ? book.subtitle : '',
    palette: ['sage', 'blue', 'ochre', 'rose', 'terracotta', 'plum'].includes(book.palette) ? book.palette : 'sage',
    motif: ['leaf', 'lake', 'hills', 'moon'].includes(book.motif) ? book.motif : 'leaf',
    page: Math.max(0, Math.min(Number.isInteger(book.page) ? book.page : 0, bookPages(book.text).length - 1)),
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
    const restored = Array.isArray(value) ? value.map(restoreBook).filter((book): book is Book => book !== null) : []
    const local = restored.filter((book) => book.source === 'local')
    const samples = sampleBooks.map((sample) => {
      const previous = restored.find((book) => book.id === sample.id && book.source === 'sample')
      return previous ? { ...sample, page: Math.min(previous.page, bookPages(sample.text).length - 1),
        started: previous.started, want: previous.want, finished: previous.finished, lastRead: previous.lastRead } : { ...sample }
    })
    return { books: [...local, ...samples], error: '' }
  } catch {
    return { books: sampleBooks.map((book) => ({ ...book })), error: '无法读取本地书库，当前展示经典试读。请检查浏览器存储权限。' }
  }
}

export function saveBooks(books: Book[]) {
  try {
    localStorage.setItem(booksStorageKey, JSON.stringify(books))
  } catch {
    throw new Error('书库保存失败，浏览器存储空间可能不足或未允许存储。请释放空间后重试。')
  }
}

export async function importTextBook(file: File): Promise<Book> {
  if (!/\.txt$/i.test(file.name)) throw new Error('请选择 UTF-8 编码的 .txt 文件')
  if (file.size > maxBookBytes) throw new Error('单本书籍不能超过 512 KB')
  const text = (await file.text()).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim()
  if (!text || text.includes('\0') || text.includes('\uFFFD')) throw new Error('文件为空或不是有效的 UTF-8 文本，请转换编码后重试')
  return {
    id: `local-${crypto.randomUUID()}`, title: file.name.replace(/\.txt$/i, ''), author: '本地导入',
    subtitle: '属于你的私人藏书。', category: '本地书籍', palette: 'blue', motif: 'lake',
    text, source: 'local', page: 0, started: false, want: false, finished: false,
    addedAt: Date.now(), lastRead: 0,
  }
}

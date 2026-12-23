import type { Book, OnlineBook, ApiResult } from '@/tsInterface/index'
import request from '@/utils/request'
import { getAllContent } from '@/server/content'
import { importLocalBook, paginateBook } from './library'
import { removeBookImages } from './bookImages'

export const booksUpdatedEvent = 'mix-os:books-updated'
export function validOnlineBook(value: unknown): value is OnlineBook {
  const book = value as OnlineBook | null
  if (
    !book ||
    typeof book.id !== 'string' ||
    !book.id ||
    typeof book.title !== 'string' ||
    !book.title ||
    typeof book.author !== 'string' ||
    !book.author ||
    !['txt', 'mobi'].includes(book.format) ||
    typeof book.url !== 'string' ||
    typeof book.coverUrl !== 'string' ||
    typeof book.category !== 'string' ||
    typeof book.description !== 'string' ||
    typeof book.createdAt !== 'string' ||
    !Number.isFinite(Date.parse(book.createdAt)) ||
    book.status !== 'active' ||
    typeof book.updatedAt !== 'string' ||
    !Number.isFinite(Date.parse(book.updatedAt))
  )
    return false
  try {
    if (/^\/uploads\/books\/[a-f0-9-]{36}\.(txt|mobi)$/.test(book.url))
      return book.url.endsWith('.' + book.format)
    const url = new URL(book.url)
    return (
      ['http:', 'https:'].includes(url.protocol) &&
      !url.username &&
      !url.password &&
      !/[\s\\]/.test(book.url) &&
      url.pathname.toLowerCase().endsWith('.' + book.format)
    )
  } catch {
    return false
  }
}
export async function loadOnlineBooks(signal?: AbortSignal) {
  const list = await getAllContent('books', signal)
  if (!list.every(validOnlineBook)) throw new Error('在线图书数据格式不正确')
  return list
}
export function onlineBook(item: OnlineBook, previous?: Book): Book {
  const cached =
    previous?.url === item.url &&
    previous.format === item.format &&
    previous.revision === item.updatedAt
  return {
    id: 'online-' + item.id,
    remoteId: item.id,
    source: 'online',
    title: item.title,
    author: item.author,
    subtitle: item.description,
    category: item.category,
    coverUrl: item.coverUrl,
    url: item.url,
    format: item.format,
    revision: item.updatedAt,
    palette: 'sage',
    motif: 'leaf',
    text: cached ? previous.text : '',
    chapters: cached ? previous.chapters : undefined,
    images: cached ? previous.images : undefined,
    imageKey: cached ? previous.imageKey : undefined,
    coverImage: cached ? previous.coverImage : undefined,
    page: previous?.page ?? 0,
    pageCount: previous?.pageCount,
    started: previous?.started ?? false,
    finished: previous?.finished ?? false,
    want: previous?.want ?? false,
    addedAt: Date.parse(item.createdAt) || 0,
    lastRead: previous?.lastRead ?? 0,
  }
}
export async function readOnlineBook(book: Book, signal: AbortSignal): Promise<Book> {
  const result = await request.get<never, ApiResult<{ item: OnlineBook }>>(
    '/books/' + encodeURIComponent(book.remoteId ?? ''),
    { signal },
  )
  signal.throwIfAborted()
  const item = result.data.data?.item
  if (!validOnlineBook(item) || item.id !== book.remoteId) throw new Error('在线图书数据格式不正确')
  const next = onlineBook(item, book)
  if (next.text) return next
  const limit = item.format === 'mobi' ? 20 * 1024 * 1024 : 512 * 1024
  const response = await fetch(item.url, { signal, credentials: 'omit' })
  if (response.headers.get('content-type')?.includes('text/html')) {
    await response.body?.cancel()
    throw new Error('图书地址返回了网页，请检查文件地址')
  }
  if (!response.ok) throw new Error('图书文件加载失败（' + response.status + '）')
  if (Number(response.headers.get('content-length')) > limit) {
    await response.body?.cancel()
    throw new Error('图书文件超过大小限制')
  }
  const chunks: Uint8Array<ArrayBuffer>[] = []
  let size = 0
  const reader = response.body?.getReader()
  if (!reader) throw new Error('图书文件无法读取')
  try {
    for (;;) {
      signal.throwIfAborted()
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > limit) throw new Error('图书文件超过大小限制')
      chunks.push(value)
    }
  } finally {
    await reader.cancel().catch(() => {})
    reader.releaseLock()
  }
  signal.throwIfAborted()
  const parsed = await importLocalBook(new File(chunks, 'book.' + item.format), signal)
  if (signal.aborted) {
    if (parsed.images?.length || parsed.coverImage)
      await removeBookImages(parsed.id).catch(() => {})
    signal.throwIfAborted()
  }
  const count = paginateBook(parsed).pages.length
  return {
    ...next,
    text: parsed.text,
    chapters: parsed.chapters,
    images: parsed.images,
    coverImage: parsed.coverImage,
    imageKey: parsed.id,
    page: Math.max(0, Math.min(next.page, count - 1)),
    pageCount: count,
  }
}

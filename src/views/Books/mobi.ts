import type { Book, MobiParsedContent, MobiWorkerResponse } from '@/tsInterface/index'
import { inspectMobi, maxMobiCharacters, maxMobiFileBytes } from './mobiHeaders'
import { removeBookImages, saveBookImages } from './bookImages'

export function mobiHtmlToText(
  html: string,
  images?: NonNullable<Book['images']>,
): { text: string; heading: string } {
  // Template content is inert: never attach book markup to the live document.
  const template = document.createElement('template')
  template.innerHTML = html
  template.content
    .querySelectorAll('script, style, head, iframe, object, embed, svg, noscript, template, form')
    .forEach((element) => element.remove())
  const heading =
    template.content.querySelector('h1, h2, h3')?.textContent?.replace(/\s+/g, ' ').trim() ?? ''
  const pieces: string[] = []
  const blocks = new Set([
    'P',
    'DIV',
    'SECTION',
    'ARTICLE',
    'H1',
    'H2',
    'H3',
    'H4',
    'H5',
    'H6',
    'LI',
    'BLOCKQUOTE',
    'PRE',
    'TR',
    'DT',
    'DD',
    'HR',
    'MBP:PAGEBREAK',
  ])
  function read(node: Node) {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = (node.textContent ?? '').replace(/\s+/g, ' ')
      pieces.push(images ? text.replace(/\uFFFC/g, '') : text)
      return
    }
    if (node.nodeType !== Node.ELEMENT_NODE && node.nodeType !== Node.DOCUMENT_FRAGMENT_NODE) return
    const element = node as Element
    if (
      element.nodeType === Node.ELEMENT_NODE &&
      (element.hasAttribute('hidden') || element.getAttribute('aria-hidden') === 'true')
    )
      return
    const tag = element.nodeName
    if (tag === 'IMG' && images) {
      const reference = element.getAttribute('data-mobi-image') ?? ''
      images.push({
        id: /^(?:record|embedded)-\d+$/.test(reference) ? reference : `missing-${images.length}`,
        alt: (element.getAttribute('alt') ?? '').trim().slice(0, 500),
      })
      pieces.push('\n\n\uFFFC\n\n')
      return
    }
    if (tag === 'BR') {
      pieces.push('\n')
      return
    }
    if (blocks.has(tag)) pieces.push('\n\n')
    if (tag === 'TD' || tag === 'TH') pieces.push(' ')
    for (const child of node.childNodes) read(child)
    if (blocks.has(tag)) pieces.push('\n\n')
  }
  read(template.content)
  return {
    text: pieces
      .join('')
      .replace(/\u00a0/g, ' ')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n[ \t]+/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim(),
    heading,
  }
}

export function mobiContentToBook(content: MobiParsedContent, fileName: string): Book {
  const chapters: NonNullable<Book['chapters']> = []
  const sections: string[] = []
  const images: NonNullable<Book['images']> = []
  let length = 0
  for (const section of content.sections) {
    const { text, heading } = mobiHtmlToText(section.html, images)
    if (!text) continue
    const title = mobiHtmlToText(section.title).text || heading || `第 ${sections.length + 1} 节`
    const start = length + (sections.length ? 2 : 0)
    chapters.push({ title: title.slice(0, 200), start })
    sections.push(text)
    length = start + text.length
    if (length > maxMobiCharacters)
      throw new Error('MOBI 正文超过本地书库的 100 万字符上限，请选择较小的版本。')
  }
  const text = sections.join('\n\n')
  if (!text || text.includes('\0') || text.includes('\uFFFD'))
    throw new Error('MOBI 中没有可读取的正文，或文字编码不完整。')
  const title = mobiHtmlToText(content.title).text || fileName.replace(/\.mobi$/i, '')
  const author = mobiHtmlToText(content.author).text || '本地导入'
  return {
    id: `local-${crypto.randomUUID()}`,
    title: title.slice(0, 300),
    author: author.slice(0, 300),
    subtitle: 'MOBI 图书 · 保留正文、插图与章节。',
    category: '本地书籍',
    palette: 'sage',
    motif: 'leaf',
    text,
    source: 'local',
    format: 'mobi',
    chapters,
    images: images.length ? images : undefined,
    coverImage:
      content.coverImage ??
      images.find((image) => content.images?.some((asset) => asset.id === image.id))?.id,
    page: 0,
    started: false,
    want: false,
    finished: false,
    addedAt: Date.now(),
    lastRead: 0,
  }
}

export async function importMobiBook(file: File, signal?: AbortSignal): Promise<Book> {
  if (!/\.mobi$/i.test(file.name)) throw new Error('请选择 .mobi 格式的图书。')
  if (file.size > maxMobiFileBytes) throw new Error('MOBI 文件不能超过 20 MB。')
  signal?.throwIfAborted()
  const buffer = await file.arrayBuffer()
  signal?.throwIfAborted()
  inspectMobi(new Uint8Array(buffer))
  const result = await new Promise<MobiParsedContent>((resolve, reject) => {
    const worker = new Worker(new URL('./mobi.worker.ts', import.meta.url), { type: 'module' })
    const cleanup = () => {
      clearTimeout(timer)
      signal?.removeEventListener('abort', abort)
      worker.terminate()
    }
    const abort = () => {
      cleanup()
      reject(new DOMException('已取消 MOBI 导入', 'AbortError'))
    }
    const timer = setTimeout(() => {
      cleanup()
      reject(new Error('MOBI 解析超时，请选择较小或不同版本的文件。'))
    }, 20_000)
    worker.onmessage = (event: MessageEvent<MobiWorkerResponse>) => {
      cleanup()
      if ('error' in event.data) reject(new Error(event.data.error))
      else resolve(event.data.result)
    }
    worker.onerror = (event) => {
      event.preventDefault()
      cleanup()
      reject(new Error('MOBI 解析失败，请重新导入或检查文件是否完整。'))
    }
    signal?.addEventListener('abort', abort, { once: true })
    if (signal?.aborted) {
      abort()
      return
    }
    worker.postMessage(buffer, [buffer])
  })
  signal?.throwIfAborted()
  const book = mobiContentToBook(result, file.name)
  await saveBookImages(book.id, result.images ?? [])
  if (signal?.aborted) {
    await removeBookImages(book.id).catch(() => {})
    signal.throwIfAborted()
  }
  return book
}

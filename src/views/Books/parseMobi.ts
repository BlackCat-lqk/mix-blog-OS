import { initKf8File, initMobiFile } from '@lingo-reader/mobi-parser'
import type { MobiTocItem } from '@lingo-reader/mobi-parser'
import type { MobiParsedContent } from '@/tsInterface/index'
import { maxMobiTextBytes, prepareMobi } from './mobiHeaders'
import { bookImageType, classicMobiImages } from './mobiImages'

export async function parseMobi(data: Uint8Array): Promise<MobiParsedContent> {
  const prepared = prepareMobi(data)
  let parser:
    | Awaited<ReturnType<typeof initKf8File>>
    | Awaited<ReturnType<typeof initMobiFile>>
    | undefined
  try {
    parser = prepared.kf8 ? await initKf8File(prepared.bytes) : await initMobiFile(prepared.bytes)
    const metadata = parser.getMetadata()
    const titles = new Map<string, string>()
    function visit(items: MobiTocItem[], depth = 0) {
      if (depth > 20) return
      for (const item of items) {
        const resolved = parser!.resolveHref(item.href)
        if (resolved && item.label?.trim() && !titles.has(resolved.id))
          titles.set(resolved.id, item.label.trim())
        if (item.children) visit(item.children, depth + 1)
      }
    }
    visit(parser.getToc())
    const resources = classicMobiImages(prepared.bytes)
    const classic = prepared.kf8 ? undefined : resources
    const images = resources.images
    const embedded = new Map<string, string>()
    async function includeImages(html: string): Promise<string> {
      let output = '',
        cursor = 0
      for (const match of html.matchAll(/<(?:img|image)\b[^>]*>/gi)) {
        let id: string | undefined
        const tag = match[0]
        if (classic) {
          const index = tag.match(/\brecindex\s*=\s*(?:"(\d+)"|'(\d+)'|(\d+))/i)
          if (index) id = classic.read(Number(index[1] ?? index[2] ?? index[3]))
        } else {
          const source = tag.match(/\b(?:src|(?:xlink:)?href)\s*=\s*["'](blob:[^"']+)["']/i)?.[1]
          if (source) {
            id = embedded.get(source)
            if (!id) {
              const bytes = new Uint8Array(await (await fetch(source)).arrayBuffer())
              const type = bookImageType(bytes)
              if (type) {
                id = `embedded-${embedded.size}`
                embedded.set(source, id)
                images.set(id, new Blob([bytes.buffer], { type }))
              }
            }
          }
        }
        const safeTag = tag
          .replace(/^<image\b/i, '<img')
          .replace(/\sdata-mobi-image\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
        output +=
          html.slice(cursor, match.index) +
          (id ? safeTag.replace(/<img\b/i, `<img data-mobi-image="${id}"`) : safeTag)
        cursor = match.index + tag.length
      }
      return (output + html.slice(cursor)).replace(/<svg\b[^>]*>[\s\S]*?<\/svg>/gi, (svg) =>
        (svg.match(/<img\b[^>]*\bdata-mobi-image="[^"]+"[^>]*>/gi) ?? []).join(''),
      )
    }
    const sections: MobiParsedContent['sections'] = []
    let total = 0
    for (const chapter of parser.getSpine()) {
      // Classic images are read from PDB resources. KF8 resources must be copied
      // out of temporary blob URLs before the worker/parser is destroyed.
      const html = 'text' in chapter ? chapter.text : parser.loadChapter(chapter.id)?.html
      if (typeof html !== 'string') throw new Error('MOBI 章节读取失败，文件可能不完整。')
      total += new TextEncoder().encode(html).length
      if (total > maxMobiTextBytes)
        throw new Error('MOBI 正文过大，目前支持解压后不超过 4 MB 的文本。')
      sections.push({ title: titles.get(chapter.id) ?? '', html: await includeImages(html) })
    }
    return {
      title: metadata.title ?? '',
      author: metadata.author.join('、'),
      sections,
      images: [...images].map(([id, blob]) => ({ id, blob })),
      coverImage: resources.coverImage,
    }
  } catch (cause) {
    if (cause instanceof Error && /MOBI|加密|编码|4 MB/.test(cause.message)) throw cause
    throw new Error('无法解析这本 MOBI 图书，文件可能已损坏或使用了暂不支持的排版。')
  } finally {
    parser?.destroy()
  }
}

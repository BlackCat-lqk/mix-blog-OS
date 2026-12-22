import type { AboutContent, AboutDocument } from '@/tsInterface/index'

export function readAboutDocument(value: unknown): AboutDocument {
  const document = value as AboutDocument | null
  const content = document?.content
  const groups: [unknown, string[]][] = content
    ? [
        [content.profile, ['name', 'bio', 'location', 'status', 'coverUrl', 'coverAlt']],
        [content.intro, ['eyebrow', 'title', 'highlight', 'description']],
        [content.site, ['name', 'startDate', 'anniversaryDate', 'promise']],
        [content.labels, ['story', 'wishes', 'photos', 'timeline', 'commitment']],
      ]
    : []
  if (
    !document ||
    !Number.isSafeInteger(document.revision) ||
    document.revision < 1 ||
    typeof document.updatedAt !== 'string' ||
    !Number.isFinite(Date.parse(document.updatedAt)) ||
    !content ||
    !groups.every(
      ([group, keys]) =>
        group &&
        typeof group === 'object' &&
        !Array.isArray(group) &&
        keys.every((key) => typeof (group as Record<string, unknown>)[key] === 'string'),
    ) ||
    !content.profile.name ||
    !content.intro.title ||
    !content.site.name ||
    !Number.isFinite(Date.parse(content.site.startDate)) ||
    !Number.isFinite(Date.parse(content.site.anniversaryDate)) ||
    !Array.isArray(content.wishes) ||
    !content.wishes.every((item) => typeof item === 'string') ||
    !Array.isArray(content.photos) ||
    !content.photos.every(
      (item) =>
        item &&
        ['id', 'src', 'alt', 'caption'].every(
          (key) => typeof item[key as keyof typeof item] === 'string',
        ),
    ) ||
    !Array.isArray(content.timeline) ||
    !content.timeline.every(
      (item) =>
        item &&
        typeof item.id === 'string' &&
        typeof item.title === 'string' &&
        typeof item.description === 'string' &&
        (item.date === undefined || typeof item.date === 'string'),
    )
  ) {
    throw new Error('关于页面数据格式不正确，请稍后重试')
  }
  return document
}

export function copyAboutContent(content: AboutContent): AboutContent {
  // A JSON document contains no Dates or functions; this also unwraps Vue proxies.
  return JSON.parse(JSON.stringify(content)) as AboutContent
}

export function aboutStats(content: AboutContent, now = new Date()) {
  const calendar = (date: string) => Date.parse(`${date}T00:00:00Z`)
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  const start = calendar(content.site.startDate)
  const end = calendar(content.site.anniversaryDate)
  const days = Number.isFinite(start) ? Math.max(0, Math.floor((today - start) / 86_400_000)) : 0
  const progress =
    end > start ? Math.min(100, Math.max(0, ((today - start) / (end - start)) * 100)) : 0
  return { days, progress }
}

export function aboutPayload(document: AboutDocument, files: Record<string, File | null>) {
  const body = new FormData()
  body.set('content', JSON.stringify({ content: document.content, revision: document.revision }))
  const append = (field: string, file: File | null | undefined) => {
    if (!file) return
    if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type))
      throw new Error('图片仅支持 PNG、JPEG、WebP 或 GIF')
    if (file.size > 5 * 1024 * 1024) throw new Error('每张图片不能超过 5 MB')
    body.append(field, file)
  }
  append('cover', files.cover)
  document.content.photos.forEach((photo, index) =>
    append(`photo${index}`, files[`photo:${photo.id}`]),
  )
  return body
}

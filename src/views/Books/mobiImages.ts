import { inspectMobi } from './mobiHeaders'

export function bookImageType(bytes: Uint8Array): string | undefined {
  const starts = (...signature: number[]) =>
    signature.every((value, index) => bytes[index] === value)
  if (starts(0xff, 0xd8, 0xff)) return 'image/jpeg'
  if (starts(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return 'image/png'
  if (starts(0x47, 0x49, 0x46, 0x38)) return 'image/gif'
  if (starts(0x42, 0x4d)) return 'image/bmp'
  const ascii = (start: number, end: number) => String.fromCharCode(...bytes.subarray(start, end))
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return 'image/webp'
  if (ascii(4, 8) === 'ftyp' && ['avif', 'avis'].includes(ascii(8, 12))) return 'image/avif'
}

export function classicMobiImages(bytes: Uint8Array) {
  const info = inspectMobi(bytes)
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const first = info.recordOffsets[0]!
  const resourceStart = view.getUint32(first + 108)
  const images = new Map<string, Blob>()
  function read(index: number): string | undefined {
    if (!Number.isInteger(index) || index < 1 || resourceStart === 0xffffffff) return
    const record = resourceStart + index - 1
    const start = info.recordOffsets[record]
    if (start === undefined) return
    const raw = bytes.slice(start, info.recordOffsets[record + 1] ?? bytes.length)
    const type = bookImageType(raw)
    if (!type) return
    const id = `record-${record}`
    if (!images.has(id)) images.set(id, new Blob([raw.buffer], { type }))
    return id
  }
  let coverImage: string | undefined
  if (info.hasExth) {
    const exth = first + 16 + info.headerLength
    let cursor = exth + 12
    for (let entry = 0; entry < view.getUint32(exth + 8); entry++) {
      const type = view.getUint32(cursor),
        length = view.getUint32(cursor + 4)
      // EXTH cover offsets are zero-based; recindex values are one-based.
      if (type === 201 && length === 12) coverImage = read(view.getUint32(cursor + 8) + 1)
      cursor += length
    }
  }
  return { images, read, coverImage }
}

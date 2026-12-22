export const maxMobiFileBytes = 20 * 1024 * 1024
export const maxMobiTextBytes = 4 * 1024 * 1024
export const maxMobiCharacters = 1024 * 1024

/** Validate the public container/header before handing unencrypted content to the parser. */
export function inspectMobi(bytes: Uint8Array): {
  kf8: boolean
  recordOffsets: number[]
  headerLength: number
  hasExth: boolean
} {
  const invalid = () => new Error('MOBI 文件结构不完整或已损坏，请重新选择文件。')
  if (bytes.byteLength > maxMobiFileBytes) throw new Error('MOBI 文件不能超过 20 MB。')
  if (bytes.byteLength < 94) throw invalid()
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const magic = (start: number, length: number) =>
    String.fromCharCode(...bytes.subarray(start, start + length))
  if (magic(60, 8) !== 'BOOKMOBI') throw new Error('这不是有效的 MOBI 图书，请检查文件格式。')
  const count = view.getUint16(76)
  const tableEnd = 78 + count * 8
  if (count < 2 || tableEnd >= bytes.length) throw invalid()
  const recordOffsets = Array.from({ length: count }, (_, index) => view.getUint32(78 + index * 8))
  if (
    recordOffsets.some(
      (offset, index) =>
        offset < tableEnd ||
        offset >= bytes.length ||
        (index > 0 && offset <= recordOffsets[index - 1]!),
    )
  )
    throw invalid()
  function header(index: number) {
    const offset = recordOffsets[index],
      end = recordOffsets[index + 1] ?? bytes.length
    if (offset === undefined || end - offset < 16) throw invalid()
    if (view.getUint16(offset + 12) !== 0)
      throw new Error('这本 MOBI 图书带有加密保护，Books 仅支持未加密的 MOBI 文件。')
    if (end - offset < 248 || magic(offset + 16, 4) !== 'MOBI') throw invalid()
    const length = view.getUint32(offset + 20)
    if (length < 232 || 16 + length > end - offset) throw invalid()
    const textRecords = view.getUint16(offset + 8)
    if (!textRecords || index + textRecords >= count) throw invalid()
    if (view.getUint32(offset + 4) > maxMobiTextBytes)
      throw new Error('MOBI 正文过大，目前支持解压后不超过 4 MB 的文本。')
    if (![1, 2, 17480].includes(view.getUint16(offset)))
      throw new Error('暂不支持这本 MOBI 图书使用的压缩格式。')
    if (![65001, 1252].includes(view.getUint32(offset + 28)))
      throw new Error('暂不支持这本 MOBI 图书的文字编码，请使用 UTF-8 或 Windows-1252 编码的版本。')
    const kf8 = view.getUint32(offset + 36) >= 8
    if (kf8 && length < 248) throw invalid()
    const hasExth = (view.getUint32(offset + 128) & 64) !== 0
    let boundary: number | undefined
    if (hasExth) {
      const exth = offset + 16 + length
      if (exth + 12 > end || magic(exth, 4) !== 'EXTH') throw invalid()
      const exthEnd = exth + view.getUint32(exth + 4)
      const entries = view.getUint32(exth + 8)
      if (exthEnd < exth + 12 || exthEnd > end || entries > (exthEnd - exth - 12) / 8)
        throw invalid()
      let cursor = exth + 12
      for (let entry = 0; entry < entries; entry++) {
        if (cursor + 8 > exthEnd) throw invalid()
        const type = view.getUint32(cursor),
          size = view.getUint32(cursor + 4)
        if (size < 8 || cursor + size > exthEnd) throw invalid()
        if (type === 121) {
          if (size !== 12) throw invalid()
          const value = view.getUint32(cursor + 8)
          if (value !== 0xffffffff) boundary = value
        }
        cursor += size
      }
    }
    return { kf8, length, hasExth, boundary }
  }
  const first = header(0)
  let kf8 = first.kf8
  if (!kf8 && first.boundary !== undefined) {
    if (first.boundary === 0 || first.boundary >= count) throw invalid()
    const second = header(first.boundary)
    if (!second.kf8) throw invalid()
    kf8 = true
  }
  return { kf8, recordOffsets, headerLength: first.length, hasExth: first.hasExth }
}

/** The upstream reader expects EXTH metadata; supply an empty block for older files. */
export function prepareMobi(bytes: Uint8Array): { bytes: Uint8Array; kf8: boolean } {
  const info = inspectMobi(bytes)
  if (info.hasExth) return { bytes, kf8: info.kf8 }
  const firstOffset = info.recordOffsets[0]!
  const insertAt = firstOffset + 16 + info.headerLength
  const result = new Uint8Array(bytes.length + 12)
  result.set(bytes.subarray(0, insertAt))
  result.set(bytes.subarray(insertAt), insertAt + 12)
  result.set(new TextEncoder().encode('EXTH'), insertAt)
  const view = new DataView(result.buffer)
  view.setUint32(insertAt + 4, 12)
  view.setUint32(firstOffset + 128, view.getUint32(firstOffset + 128) | 64)
  const titleOffset = view.getUint32(firstOffset + 84)
  if (titleOffset >= 16 + info.headerLength) view.setUint32(firstOffset + 84, titleOffset + 12)
  for (let index = 1; index < info.recordOffsets.length; index++)
    view.setUint32(78 + index * 8, info.recordOffsets[index]! + 12)
  return { bytes: result, kf8: info.kf8 }
}

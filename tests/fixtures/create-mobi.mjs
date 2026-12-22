// Small, original test book. No downloaded content or encryption.
export function createMobiFixture({
  title = 'MOBI 阅读测试',
  author = 'Books 测试作者',
  compression = 1,
  metadata = true,
  encoding = 65001,
  rawText,
  images = [],
  coverOffset,
} = {}) {
  const encode = (value) => new TextEncoder().encode(value)
  const html =
    rawText ??
    `<html><head><title>${title}</title></head><body><h1>第一章 春天</h1><p>春天来了。你好，世界！ &amp; Hello, world.</p><p>${'清晨的风吹过树林，阳光落在书页上。'.repeat(75)}</p><mbp:pagebreak/><h2>第二章 阅读</h2><p>这是第二章。我们继续阅读，保留完整的中文和 English。</p><p>故事结束，谢谢阅读。</p></body></html>`
  const text = typeof html === 'string' ? encode(html) : html
  const exthItems = metadata
    ? [
        [100, encode(author)],
        [503, encode(title)],
      ]
    : []
  if (metadata && coverOffset !== undefined) {
    const offsetBytes = new Uint8Array(4)
    new DataView(offsetBytes.buffer).setUint32(0, coverOffset)
    exthItems.push([201, offsetBytes])
  }
  const exthLength = metadata
    ? 12 + exthItems.reduce((size, [, data]) => size + 8 + data.length, 0)
    : 0
  const titleBytes = encode(title)
  const recordZero = new Uint8Array(248 + exthLength + titleBytes.length)
  const header = new DataView(recordZero.buffer)
  header.setUint16(0, compression)
  header.setUint32(4, text.length)
  header.setUint16(8, 1)
  header.setUint16(10, 4096)
  recordZero.set(encode('MOBI'), 16)
  header.setUint32(20, 232)
  header.setUint32(24, 2)
  header.setUint32(28, encoding)
  header.setUint32(32, 12345)
  header.setUint32(36, 6)
  header.setUint32(84, 248 + exthLength)
  header.setUint32(88, titleBytes.length)
  header.setUint32(108, images.length ? 2 : 0xffffffff)
  header.setUint32(112, 0xffffffff)
  header.setUint32(244, 0xffffffff)
  if (metadata) {
    header.setUint32(128, 64)
    recordZero.set(encode('EXTH'), 248)
    header.setUint32(252, exthLength)
    header.setUint32(256, exthItems.length)
    let cursor = 260
    for (const [type, value] of exthItems) {
      header.setUint32(cursor, type)
      header.setUint32(cursor + 4, value.length + 8)
      recordZero.set(value, cursor + 8)
      cursor += value.length + 8
    }
  }
  recordZero.set(titleBytes, 248 + exthLength)
  // PalmDOC literal runs exercise compression decoding without implementing a compressor.
  const encodedText =
    compression === 2
      ? Uint8Array.from(
          Array.from({ length: Math.ceil(text.length / 8) }, (_, index) => {
            const run = text.subarray(index * 8, index * 8 + 8)
            return [run.length, ...run]
          }).flat(),
        )
      : text
  const offset = Math.max(96, 78 + (2 + images.length) * 8 + 2)
  const output = new Uint8Array(
    offset +
      recordZero.length +
      encodedText.length +
      images.reduce((size, image) => size + image.length, 0),
  )
  const pdb = new DataView(output.buffer)
  output.set(encode('Books fixture'), 0)
  output.set(encode('BOOKMOBI'), 60)
  pdb.setUint16(76, 2 + images.length)
  pdb.setUint32(78, offset)
  pdb.setUint32(86, offset + recordZero.length)
  output.set(recordZero, offset)
  output.set(encodedText, offset + recordZero.length)
  let imageOffset = offset + recordZero.length + encodedText.length
  for (const [index, image] of images.entries()) {
    pdb.setUint32(78 + (index + 2) * 8, imageOffset)
    output.set(image, imageOffset)
    imageOffset += image.length
  }
  return output
}

// Original 160×100 PNG illustration generated for image decoding/persistence checks.
export const sampleMobiImage = Uint8Array.from(
  atob(
    'iVBORw0KGgoAAAANSUhEUgAAAKAAAABkCAIAAACO1KzYAAABuklEQVR4nO3RwU0DUQwG4a0w6SEVpEqunOiAe1rgEAkhEUL2rf3snR1pCvDvb/n4fDdwS/kFlprA8ASGJzA8geEJDE9geALDExiewPAEhicwPIHhCZzS7e3yV5MvETi4J7QlzAJH9qLuTGOBw1qlO81Y4JgGdOcYCxzQsO4EY4EDEpjcRt1sY4G3JjA8geEJDE9geALDExiewPAE5tdWV+CYBObXU1fgyBrqChxcN12B42ulK3BWHWjvCQxPYHgCwxMYnsDwBIYnMDyB4QkMT2B4AsMTGJ7A8ASGlwt8up4HKn8KqXjgMVSxkwoDjnVVugtwtqvMZcCTaZWeB1xLK3MicLmozFnA5YoyZwGXy8mcBVyuJXMWcLmQxonA5TYyZwGXe8icBVxuoHFGp+t5OYLuMZnvk5fyp8ucRHtcYLDx76UHBUYyP9x4aGAM85N1Au+b+d9dAu/V+MVRAu+PedUcgXfGvHaIwPtgHp4gcHfmjccL3Fc65GaB2zHHXivweJ1dvxM4plaoPxMYnsDwBIYnMDyB4QkMT2B4AsMTGJ7A8ASGJzA8geEJDE9geALDExiewPAEhicwvC9VO44/I7medwAAAABJRU5ErkJggg==',
  ),
  (character) => character.charCodeAt(0),
)

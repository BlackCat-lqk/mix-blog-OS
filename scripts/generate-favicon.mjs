import fs from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

// ICO directory entries wrap genuine square PNG frames; keep the artwork's ratio.
const sizes = [16, 32, 48, 64, 128, 256]
const source = fileURLToPath(new URL('../src/assets/logo/favicon.png', import.meta.url))
const frames = await Promise.all(
  sizes.map((size) =>
    sharp(source)
      .resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toBuffer(),
  ),
)
const directory = Buffer.alloc(6 + sizes.length * 16)
directory.writeUInt16LE(1, 2)
directory.writeUInt16LE(sizes.length, 4)
let offset = directory.length
for (const [index, frame] of frames.entries()) {
  const entry = 6 + index * 16
  directory[entry] = sizes[index] === 256 ? 0 : sizes[index]
  directory[entry + 1] = directory[entry]
  directory.writeUInt16LE(1, entry + 4)
  directory.writeUInt16LE(32, entry + 6)
  directory.writeUInt32LE(frame.length, entry + 8)
  directory.writeUInt32LE(offset, entry + 12)
  offset += frame.length
}
await fs.writeFile(
  new URL('../public/favicon.ico', import.meta.url),
  Buffer.concat([directory, ...frames]),
)
console.log(`Generated public/favicon.ico (${sizes.map((size) => `${size}×${size}`).join(', ')})`)

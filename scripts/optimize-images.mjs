import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = fileURLToPath(new URL('../', import.meta.url))
const wallpaperDir = path.join(root, 'src/assets/setting/images/wallpaper')
const iconDir = path.join(root, 'src/assets/icons/app')

// Keep the source artwork. Runtime imports use deterministic WebP derivatives.
for (const [directory, icons, output] of [
  [wallpaperDir, false, wallpaperDir],
  [iconDir, true, iconDir],
  [path.join(root, 'src/assets/about/images'), false, path.join(root, 'public/about')],
]) {
  await fs.mkdir(output, { recursive: true })
  for (const name of (await fs.readdir(directory)).filter((name) =>
    /\.(?:png|jpe?g)$/i.test(name),
  )) {
    const source = path.join(directory, name)
    const target = path.join(output, `${path.parse(name).name}.webp`)
    let pipeline = sharp(source)
    if (icons)
      pipeline = pipeline.resize({ width: 80, height: 80, fit: 'inside', withoutEnlargement: true })
    await pipeline
      .webp(icons ? { lossless: true, effort: 6 } : { quality: 86, effort: 6 })
      .toFile(target)
    const before = (await fs.stat(source)).size
    const after = (await fs.stat(target)).size
    console.log(
      `${name}: ${before} -> ${after} bytes (${Math.round((1 - after / before) * 100)}% smaller)`,
    )
  }
}

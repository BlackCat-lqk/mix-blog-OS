import wallpaper1 from '@/assets/setting/images/wallpaper/default-wallpaper1.webp'
import wallpaper2 from '@/assets/setting/images/wallpaper/default-wallpaper2.webp'
import wallpaper3 from '@/assets/setting/images/wallpaper/default-wallpaper3.webp'
import wallpaper5 from '@/assets/setting/images/wallpaper/default-wallpaper5.webp'
import wallpaper6 from '@/assets/setting/images/wallpaper/default-wallpaper6.webp'
import wallpaper7 from '@/assets/setting/images/wallpaper/default-wallpaper7.webp'
import thumbnail1 from '@/assets/setting/images/wallpaper/thumbnails/default-wallpaper1.jpg'
import thumbnail2 from '@/assets/setting/images/wallpaper/thumbnails/default-wallpaper2.jpg'
import thumbnail3 from '@/assets/setting/images/wallpaper/thumbnails/default-wallpaper3.jpg'
import thumbnail5 from '@/assets/setting/images/wallpaper/thumbnails/default-wallpaper5.jpg'
import thumbnail6 from '@/assets/setting/images/wallpaper/thumbnails/default-wallpaper6.jpg'
import thumbnail7 from '@/assets/setting/images/wallpaper/thumbnails/default-wallpaper7.jpg'

export const wallpapers = [
  { id: '1', full: wallpaper1, thumbnail: thumbnail1 },
  { id: '2', full: wallpaper2, thumbnail: thumbnail2 },
  { id: '3', full: wallpaper3, thumbnail: thumbnail3 },
  { id: '5', full: wallpaper5, thumbnail: thumbnail5 },
  { id: '6', full: wallpaper6, thumbnail: thumbnail6 },
  { id: '7', full: wallpaper7, thumbnail: thumbnail7 },
]
export const defaultWallpaper = wallpaper1

export function resolveSystemWallpaper(value: string): string {
  // Saved Vite URLs contain content hashes. Migrate old JPEG/PNG and WebP URLs
  // to this build's assets, while leaving custom/remote/blob wallpapers alone.
  if (!value.startsWith('/') || value.startsWith('//')) return value
  const match = value.match(
    /\/assets\/(?:setting\/images\/wallpaper\/)?default-wallpaper([123567])(?:-[\w-]+)?\.(?:jpg|png|webp)(?:[?#].*)?$/,
  )
  return (match && wallpapers.find((item) => item.id === match[1])?.full) || value
}

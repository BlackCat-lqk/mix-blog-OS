import type { TVMovie, TVProgress, TVSavedState } from '@/tsInterface/index'

export const tvStorageKey = 'mix-os-tv-v1'

export function validProgress(value: unknown): value is TVProgress {
  if (!value || typeof value !== 'object') return false
  const progress = value as TVProgress
  return (
    Number.isFinite(progress.time) &&
    progress.time >= 0 &&
    Number.isFinite(progress.duration) &&
    progress.duration > 0 &&
    progress.time <= progress.duration &&
    Number.isFinite(progress.updatedAt) &&
    progress.updatedAt >= 0 &&
    typeof progress.completed === 'boolean'
  )
}

export function loadTVState(): { state: TVSavedState; error: string } {
  try {
    const value = JSON.parse(localStorage.getItem(tvStorageKey) ?? 'null')
    if (!value) return { state: { watchlist: [], progress: {} }, error: '' }
    const watchlist = Array.isArray(value.watchlist)
      ? [...new Set<string>(value.watchlist.filter((id: unknown) => typeof id === 'string'))]
      : []
    const progress: Record<string, TVProgress> = Object.fromEntries(
      Object.entries(value.progress ?? {}).filter((entry): entry is [string, TVProgress] =>
        validProgress(entry[1]),
      ),
    )
    return { state: { watchlist, progress }, error: '' }
  } catch {
    return {
      state: { watchlist: [], progress: {} },
      error: '无法读取观看记录，当前仍可正常播放。请检查浏览器存储权限。',
    }
  }
}

export function saveTVState(state: TVSavedState) {
  try {
    localStorage.setItem(tvStorageKey, JSON.stringify(state))
  } catch {
    throw new Error('观看记录未能保存，浏览器存储空间可能不足或未允许存储。')
  }
}

export function playbackProgress(
  time: number,
  duration: number,
  completed = false,
): TVProgress | null {
  if (!Number.isFinite(time) || !Number.isFinite(duration) || duration <= 0) return null
  return { time: Math.max(0, Math.min(time, duration)), duration, completed, updatedAt: Date.now() }
}

export function formatTime(seconds: number | undefined) {
  if (seconds === undefined || !Number.isFinite(seconds) || seconds < 0) return '—'
  const minutes = Math.floor(seconds / 60)
  return `${minutes}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`
}

export function progressPercent(progress: TVProgress | undefined) {
  return progress ? Math.min(100, (progress.time / progress.duration) * 100) : 0
}

export function localMovie(file: File): TVMovie {
  if (!/\.(mp4|m4v|webm|ogv|ogg|mov)$/i.test(file.name) || !file.size) {
    throw new Error('请选择非空的 MP4、WebM、OGV 或 MOV 视频文件。具体编码需浏览器支持。')
  }
  return {
    id: `local:${file.name}:${file.size}:${file.lastModified}`,
    title: file.name.replace(/\.[^.]+$/, ''),
    originalTitle: 'MY LIBRARY',
    tagline: '属于你的私人影院。',
    description:
      '本地视频，仅在当前浏览器中播放，不会上传。重新打开应用后需再次选择文件，同一文件可恢复观看进度。',
    genre: '本地视频',
    year: '',
    creator: '我的资料库',
    poster: '',
    url: URL.createObjectURL(file),
    source: 'local',
  }
}

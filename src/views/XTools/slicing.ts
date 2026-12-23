export interface SliceRect {
  row: number
  column: number
  x: number
  y: number
  width: number
  height: number
}
export interface ImageSlice extends SliceRect {
  blob: Blob
  name: string
}

export function sliceGrid(
  width: number,
  height: number,
  rows: number,
  columns: number,
): SliceRect[] {
  if (![width, height, rows, columns].every(Number.isSafeInteger) || width < 1 || height < 1) {
    throw new Error('图片尺寸和行列数必须是正整数。')
  }
  if (rows < 1 || columns < 1 || rows > 10 || columns > 10)
    throw new Error('行数和列数需在 1 到 10 之间。')
  if (rows > height || columns > width) throw new Error('行列数不能超过图片像素尺寸。')
  return Array.from({ length: rows * columns }, (_, index) => {
    const row = Math.floor(index / columns)
    const column = index % columns
    const x = Math.floor((column * width) / columns)
    const y = Math.floor((row * height) / rows)
    return {
      row: row + 1,
      column: column + 1,
      x,
      y,
      width: Math.floor(((column + 1) * width) / columns) - x,
      height: Math.floor(((row + 1) * height) / rows) - y,
    }
  })
}

export async function sliceImage(
  bitmap: ImageBitmap,
  name: string,
  rows: number,
  columns: number,
  signal: AbortSignal,
): Promise<ImageSlice[]> {
  const grid = sliceGrid(bitmap.width, bitmap.height, rows, columns)
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')
  if (!context) throw new Error('当前浏览器无法处理图片。')
  const base = name.replace(/\.[^.]+$/, '') || 'image'
  const results: ImageSlice[] = []
  try {
    for (const rect of grid) {
      signal.throwIfAborted()
      canvas.width = rect.width
      canvas.height = rect.height
      context.drawImage(
        bitmap,
        rect.x,
        rect.y,
        rect.width,
        rect.height,
        0,
        0,
        rect.width,
        rect.height,
      )
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (value) => (value ? resolve(value) : reject(new Error('切片生成失败，请重新尝试。'))),
          'image/png',
        )
      })
      signal.throwIfAborted()
      results.push({ ...rect, blob, name: `${base}_r${rect.row}_c${rect.column}.png` })
    }
    return results
  } finally {
    canvas.width = 0
    canvas.height = 0
  }
}

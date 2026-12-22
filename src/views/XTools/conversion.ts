export type OutputFormat = 'png' | 'jpeg' | 'webp' | 'json' | 'csv' | 'txt'
export const imageFormats = ['png', 'jpeg', 'webp'] as const
export const textFormats = ['json', 'csv', 'txt'] as const
export const MIME_TYPES: Record<OutputFormat, string> = {
  png: 'image/png',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  json: 'application/json',
  csv: 'text/csv',
  txt: 'text/plain',
}

export function sourceFormat(name: string): OutputFormat {
  const extension = name.split('.').pop()?.toLowerCase()
  if (extension === 'jpg') return 'jpeg'
  if ([...imageFormats, ...textFormats].includes(extension as OutputFormat))
    return extension as OutputFormat
  throw new Error('暂不支持此文件，请选择 PNG、JPEG、WebP、JSON、CSV 或 TXT 文件。')
}

export function outputFilename(name: string, format: OutputFormat): string {
  return `${name.replace(/\.[^.]+$/, '') || 'converted'}.${format === 'jpeg' ? 'jpg' : format}`
}

// RFC 4180 fields, including escaped quotes and multiline values.
export function parseCsv(input: string): Record<string, string>[] {
  const text = input.replace(/^\uFEFF/, '')
  const rows: string[][] = []
  let row: string[] = [],
    field = '',
    quoted = false,
    closed = false
  for (let index = 0; index < text.length; index++) {
    const char = text[index]!
    if (quoted) {
      if (char === '"' && text[index + 1] === '"') {
        field += '"'
        index++
      } else if (char === '"') {
        quoted = false
        closed = true
      } else field += char
    } else if (char === ',' || char === '\r' || char === '\n') {
      row.push(field)
      field = ''
      closed = false
      if (char !== ',') {
        rows.push(row)
        row = []
        if (char === '\r' && text[index + 1] === '\n') index++
      }
    } else if (char === '"') {
      if (field || closed) throw new Error('CSV 引号位置无效，请检查文件。')
      quoted = true
    } else {
      if (closed) throw new Error('CSV 引号结束后只能出现分隔符或换行。')
      field += char
    }
  }
  if (quoted) throw new Error('CSV 存在未闭合的引号。')
  if (field || row.length || closed) {
    row.push(field)
    rows.push(row)
  }
  const headers = rows.shift()
  if (
    !headers?.length ||
    headers.some((header) => !header.trim()) ||
    new Set(headers).size !== headers.length
  ) {
    throw new Error('CSV 第一行必须是非空且不重复的列名。')
  }
  return rows.map((values, index) => {
    if (values.length !== headers.length)
      throw new Error(`CSV 第 ${index + 2} 行的列数与表头不一致。`)
    return Object.fromEntries(headers.map((header, column) => [header, values[column]!]))
  })
}

export function toCsv(value: unknown): string {
  if (
    !Array.isArray(value) ||
    value.length === 0 ||
    value.some((row) => !row || typeof row !== 'object' || Array.isArray(row))
  ) {
    throw new Error('转换为 CSV 需要非空的对象数组，例如 [{"姓名":"小明","年龄":20}]。')
  }
  const rows = value as Record<string, unknown>[]
  const headers = [...new Set(rows.flatMap((row) => Object.keys(row)))]
  if (!headers.length || headers.some((header) => !header.trim()))
    throw new Error('CSV 列名不能为空。')
  const escape = (cell: unknown): string => {
    if (cell !== null && typeof cell === 'object')
      throw new Error('CSV 不支持嵌套对象或数组，请先将数据展开为普通字段。')
    const text = cell == null ? '' : String(cell)
    return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
  }
  return [
    headers.map(escape).join(','),
    ...rows.map((row) => headers.map((header) => escape(row[header])).join(',')),
  ].join('\r\n')
}

export function convertText(input: string, source: OutputFormat, target: OutputFormat): string {
  if (
    !textFormats.includes(source as (typeof textFormats)[number]) ||
    !textFormats.includes(target as (typeof textFormats)[number])
  ) {
    throw new Error('图片与文本文件之间暂不支持转换。')
  }
  const text = input.replace(/^\uFEFF/, '')
  let value: unknown = text
  if (source === 'json') {
    try {
      value = JSON.parse(text)
    } catch {
      throw new Error('JSON 格式无效，请检查引号、逗号和括号。')
    }
  } else if (source === 'csv') value = parseCsv(text)
  if (target === 'json') return JSON.stringify(value, null, 2)
  if (target === 'csv') {
    if (source === 'csv') return text
    return toCsv(
      source === 'txt' ? text.split(/\r\n|\r|\n/).map((line) => ({ text: line })) : value,
    )
  }
  return source === 'json'
    ? typeof value === 'string'
      ? value
      : JSON.stringify(value, null, 2)
    : text
}

export async function convertFile(file: File, target: OutputFormat, quality = 0.9): Promise<Blob> {
  const source = sourceFormat(file.name)
  const image = imageFormats.includes(source as (typeof imageFormats)[number])
  if (image !== imageFormats.includes(target as (typeof imageFormats)[number]))
    throw new Error('图片与文本文件之间暂不支持转换。')
  if (file.size === 0) throw new Error('文件为空，请重新选择。')
  if (file.size > (image ? 20 : 5) * 1024 * 1024)
    throw new Error(image ? '图片不能超过 20 MB。' : '文本文件不能超过 5 MB。')
  if (!image) {
    let text: string
    try {
      text = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer())
    } catch {
      throw new Error('文件不是有效的 UTF-8 文本，请转为 UTF-8 编码后重试。')
    }
    const converted = convertText(text, source, target)
    return new Blob([target === 'csv' ? '\uFEFF' : '', converted], {
      type: `${MIME_TYPES[target]};charset=utf-8`,
    })
  }
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new Error('无法读取图片，文件可能已损坏或格式与扩展名不符。')
  }
  try {
    if (
      bitmap.width * bitmap.height > 32_000_000 ||
      bitmap.width > 16384 ||
      bitmap.height > 16384
    ) {
      throw new Error('图片尺寸过大，请选择不超过 3200 万像素且单边不超过 16384 像素的图片。')
    }
    const canvas = document.createElement('canvas')
    canvas.width = bitmap.width
    canvas.height = bitmap.height
    const context = canvas.getContext('2d')
    if (!context) throw new Error('当前浏览器无法进行图片转换。')
    if (target === 'jpeg') {
      context.fillStyle = '#ffffff'
      context.fillRect(0, 0, canvas.width, canvas.height)
    }
    context.drawImage(bitmap, 0, 0)
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => {
          if (result?.type === MIME_TYPES[target]) resolve(result)
          else reject(new Error('当前浏览器不支持此输出格式，请尝试 PNG 或 JPEG。'))
        },
        MIME_TYPES[target],
        quality,
      )
    })
    canvas.width = 0
    canvas.height = 0
    return blob
  } finally {
    bitmap.close()
  }
}

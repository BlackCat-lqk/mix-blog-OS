import conversionIcon from '@/assets/xTools/FormatConversion.png'
import slicingIcon from '@/assets/xTools/Slicing.png'

export interface ToolDefinition {
  id: string
  name: string
  description: string
  category: string
  categories: string[]
  keywords: string[]
  icon: string
}

// Add tool metadata here and its lazy component in IndexView.vue.
export const tools: ToolDefinition[] = [
  {
    id: 'file-converter',
    name: '文件格式转换',
    description: '图片与数据文件，换个格式继续用。',
    category: '文件工具',
    categories: ['文件类', '图像类', '文本类'],
    keywords: [
      '图片',
      'image',
      'convert',
      'PNG',
      'JPG',
      'JPEG',
      'WebP',
      'JSON',
      'CSV',
      'TXT',
      '文本',
    ],
    icon: conversionIcon,
  },
  {
    id: 'image-slicer',
    name: '切图',
    description: '按行列切分图片，预览并打包下载。',
    category: '图像工具',
    categories: ['图像类', '设计类', '文件类'],
    keywords: [
      '切图',
      '图片',
      'image',
      'slice',
      'slicing',
      '九宫格',
      '网格',
      '裁切',
      '分割',
      '拼图',
    ],
    icon: slicingIcon,
  },
]

export interface ToolsState {
  favorites: string[]
  usage: Record<string, { count: number; lastUsed: number }>
}

export const TOOLS_STORAGE_KEY = 'mix-os:xtools:v1'

export function normalizeState(value: unknown): ToolsState {
  const result: ToolsState = { favorites: [], usage: {} }
  if (!value || typeof value !== 'object') return result
  const data = value as Partial<ToolsState>
  result.favorites = tools
    .filter((tool) => Array.isArray(data.favorites) && data.favorites.includes(tool.id))
    .map((tool) => tool.id)
  for (const tool of tools) {
    const usage = data.usage?.[tool.id]
    if (
      usage &&
      Number.isSafeInteger(usage.count) &&
      usage.count > 0 &&
      Number.isFinite(usage.lastUsed) &&
      usage.lastUsed >= 0
    )
      result.usage[tool.id] = { count: usage.count, lastUsed: usage.lastUsed }
  }
  return result
}

export function searchTools(query: string): ToolDefinition[] {
  const words = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean)
  return tools.filter((tool) => {
    const text = [tool.name, tool.description, tool.category, ...tool.keywords]
      .join(' ')
      .toLocaleLowerCase()
    return words.every((word) => text.includes(word))
  })
}

export function frequentTools(state: ToolsState): ToolDefinition[] {
  return tools
    .filter((tool) => state.usage[tool.id])
    .sort(
      (a, b) =>
        state.usage[b.id]!.count - state.usage[a.id]!.count ||
        state.usage[b.id]!.lastUsed - state.usage[a.id]!.lastUsed,
    )
    .slice(0, 6)
}

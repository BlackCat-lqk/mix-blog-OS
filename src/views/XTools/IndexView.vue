<script setup lang="ts">
import { computed, defineAsyncComponent, nextTick, ref, watch } from 'vue'
import type { AppWindowProps } from '@/tsInterface/index'
import OsWindow from '@/components/OsWindow/index.vue'
import ToolCard from './ToolCard.vue'
import ToolIcon from './ToolIcon.vue'
import { frequentTools, normalizeState, searchTools, tools, TOOLS_STORAGE_KEY } from './catalog'
import type { ToolDefinition } from './catalog'

const props = withDefaults(defineProps<AppWindowProps>(), { title: 'xTools', visible: true })
const minimized = defineModel<boolean>('minimized', { default: false })
const emit = defineEmits<{ activate: []; close: [] }>()
const modules = { 'file-converter': defineAsyncComponent(() => import('./FileConverter.vue')) }
const section = ref('home')
const query = ref('')
const activeTool = ref<ToolDefinition>()
const heading = ref<HTMLElement>()
const content = ref<HTMLElement>()
const notice = ref('')
function loadState() {
  try {
    return normalizeState(JSON.parse(localStorage.getItem(TOOLS_STORAGE_KEY) ?? 'null'))
  } catch {
    notice.value = '暂时无法读取工具偏好，当前窗口仍可正常使用。'
    return normalizeState(null)
  }
}
const saved = ref(loadState())
watch(
  saved,
  (value) => {
    try {
      localStorage.setItem(TOOLS_STORAGE_KEY, JSON.stringify(value))
      notice.value = ''
    } catch {
      notice.value = '偏好暂时无法保存，收藏和使用记录仅在当前窗口有效。'
    }
  },
  { deep: true },
)
const navigation = [
  { id: 'home', name: '工具首页', icon: 'home' },
  { id: 'favorites', name: '我的收藏', icon: 'star' },
  { id: 'frequent', name: '常用工具', icon: 'clock' },
]
const favorites = computed(() => tools.filter((tool) => saved.value.favorites.includes(tool.id)))
const frequent = computed(() => frequentTools(saved.value))
const groups = computed(() => {
  if (query.value.trim())
    return [
      {
        id: 'search',
        title: '搜索结果',
        description: `找到 ${searchTools(query.value).length} 个工具`,
        items: searchTools(query.value),
        empty: '没有找到匹配的工具，试试“图片”或“JSON”。',
      },
    ]
  const list = [
    {
      id: 'favorites',
      title: '我的收藏',
      description: '把顺手的工具留在这里',
      items: favorites.value,
      empty: '还没有收藏。点击工具卡片上的星标，即可添加。',
    },
    {
      id: 'frequent',
      title: '常用工具',
      description: '按打开次数自动整理',
      items: frequent.value,
      empty: '打开一个工具后，它会出现在这里。',
    },
    {
      id: 'all',
      title: '全部工具',
      description: '从一件小事开始，提高一点效率',
      items: tools,
      empty: '',
    },
  ]
  return section.value === 'home' ? list : list.filter((group) => group.id === section.value)
})
async function navigate(id: string) {
  section.value = id
  query.value = ''
  activeTool.value = undefined
  await nextTick()
  if (content.value) content.value.scrollTop = 0
  heading.value?.focus({ preventScroll: true })
}
async function openTool(tool: ToolDefinition) {
  const previous = saved.value.usage[tool.id]
  saved.value.usage[tool.id] = { count: (previous?.count ?? 0) + 1, lastUsed: Date.now() }
  activeTool.value = tool
  await nextTick()
  if (content.value) content.value.scrollTop = 0
  heading.value?.focus({ preventScroll: true })
}
function toggleFavorite(tool: ToolDefinition) {
  const index = saved.value.favorites.indexOf(tool.id)
  if (index < 0) saved.value.favorites.push(tool.id)
  else saved.value.favorites.splice(index, 1)
}
async function goBack() {
  activeTool.value = undefined
  await nextTick()
  if (content.value) content.value.scrollTop = 0
  heading.value?.focus({ preventScroll: true })
}
</script>

<template>
  <OsWindow
    v-model:minimized="minimized"
    class="xtools-window"
    :title="props.title"
    :icon="props.icon"
    :minimize-target="props.minimizeTarget"
    :visible="props.visible"
    @activate="emit('activate')"
    @close="emit('close')"
  >
    <template #sidebar>
      <aside class="xtools-sidebar">
        <div class="xtools-brand">
          <span class="xtools-brand__mark">x</span>
          <div><strong>xTools</strong><small>日常工具箱</small></div>
        </div>
        <nav aria-label="xTools 导航">
          <button
            v-for="item in navigation"
            :key="item.id"
            type="button"
            :aria-current="section === item.id && !activeTool ? 'page' : undefined"
            @click="navigate(item.id)"
          >
            <ToolIcon :name="item.icon" /><span>{{ item.name }}</span
            ><small v-if="item.id === 'favorites'">{{ favorites.length }}</small>
          </button>
        </nav>
        <div class="xtools-sidebar__foot">
          <ToolIcon name="check" /><span>文件在本地处理<br />无需上传，安心使用</span>
        </div>
      </aside>
    </template>
    <div ref="content" class="xtools-page">
      <p v-if="notice" class="xtools-notice" role="status">{{ notice }}</p>
      <template v-if="activeTool">
        <div class="xtools-breadcrumb">
          <button type="button" @click="goBack"><ToolIcon name="back" />返回工具列表</button
          ><span>{{ activeTool.category }}</span>
        </div>
        <header class="xtools-tool-heading">
          <div>
            <p class="xtools-eyebrow">FILE CONVERTER</p>
            <h1 ref="heading" tabindex="-1">{{ activeTool.name }}</h1>
          </div>
          <button
            class="xtools-favorite-button"
            type="button"
            :aria-pressed="saved.favorites.includes(activeTool.id)"
            @click="toggleFavorite(activeTool)"
          >
            <ToolIcon name="star" />{{
              saved.favorites.includes(activeTool.id) ? '已收藏' : '收藏工具'
            }}
          </button>
        </header>
        <component :is="modules[activeTool.id as keyof typeof modules]" />
      </template>
      <template v-else>
        <header class="xtools-intro">
          <div>
            <p class="xtools-eyebrow">YOUR EVERYDAY TOOLKIT</p>
            <h1 ref="heading" tabindex="-1">
              {{
                section === 'home'
                  ? '小工具，大用处。'
                  : section === 'favorites'
                    ? '我的收藏'
                    : '常用工具'
              }}
            </h1>
            <p>让琐碎更简单，把时间留给重要的事。</p>
          </div>
          <span class="xtools-total">{{ tools.length }} 个实用工具</span>
        </header>
        <form class="xtools-search" role="search" @submit.prevent>
          <label for="xtools-search"
            ><ToolIcon name="search" /><span class="xtools-sr-only">搜索工具</span></label
          >
          <input
            id="xtools-search"
            v-model="query"
            type="search"
            placeholder="搜索工具、用途或格式，如 PNG、JSON…"
            autocomplete="off"
          />
          <button v-if="query" type="button" aria-label="清除搜索" @click="query = ''">
            <ToolIcon name="close" />
          </button>
        </form>
        <p class="xtools-search-hint">支持按工具名称、用途和文件格式搜索</p>
        <div class="xtools-groups" aria-live="polite">
          <section
            v-for="group in groups"
            :key="group.id"
            :aria-labelledby="`xtools-${group.id}`"
            class="xtools-group"
          >
            <div class="xtools-group__heading">
              <div>
                <h2 :id="`xtools-${group.id}`">
                  {{ group.title }} <span>{{ group.items.length }}</span>
                </h2>
                <p>{{ group.description }}</p>
              </div>
            </div>
            <div v-if="group.items.length" class="xtools-grid">
              <ToolCard
                v-for="tool in group.items"
                :key="tool.id"
                :tool="tool"
                :compact="section === 'home' && group.id !== 'all'"
                :favorite="saved.favorites.includes(tool.id)"
                @open="openTool(tool)"
                @favorite="toggleFavorite(tool)"
              />
            </div>
            <div v-else class="xtools-empty">
              <ToolIcon
                :name="
                  group.id === 'favorites' ? 'star' : group.id === 'search' ? 'search' : 'clock'
                "
              />
              <p>{{ group.empty }}</p>
              <button v-if="group.id === 'search'" type="button" @click="query = ''">
                清除搜索
              </button>
            </div>
          </section>
        </div>
      </template>
    </div>
  </OsWindow>
</template>

<style scoped lang="scss">
.xtools-sidebar {
  display: flex;
  flex: 0 0 184px;
  flex-direction: column;
  gap: 28px;
  padding: 24px 12px 16px;
  border: 1px solid var(--material-stroke);
  border-radius: 12px;
  background: var(--material-sidebar);
  color: var(--app-text);
}
.xtools-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 10px;
}
.xtools-brand__mark {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  background: var(--app-accent);
  color: var(--app-on-accent);
  font-size: 28px;
  font-weight: 750;
  border-radius: 12px;
}
.xtools-brand strong {
  font-size: 22px;
  letter-spacing: -0.06em;
}
.xtools-brand small {
  display: block;
  color: var(--app-text-secondary);
  font-size: 12px;
  margin-top: 4px;
}
.xtools-sidebar nav {
  display: grid;
  gap: 6px;
}
.xtools-sidebar nav button {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 44px;
  padding: 10px 12px;
  border: 0;
  border-radius: 10px;
  background: transparent;
  color: var(--app-text-secondary);
  text-align: left;
  font-size: 14px;
}
.xtools-sidebar nav button:hover,
.xtools-sidebar nav button[aria-current] {
  background: var(--app-selected);
  color: var(--app-accent);
}
.xtools-sidebar nav button[aria-current] {
  font-weight: 650;
}
.xtools-sidebar nav svg {
  width: 19px;
  height: 19px;
  flex-shrink: 0;
}
.xtools-sidebar nav small {
  margin-left: auto;
}
.xtools-sidebar__foot {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: auto;
  padding: 16px 8px 0;
  border-top: 1px solid var(--material-stroke);
  color: var(--app-text-secondary);
  font-size: 12px;
  line-height: 1.8;
}
.xtools-sidebar__foot svg {
  width: 18px;
  height: 18px;
  color: var(--app-success);
  flex-shrink: 0;
}
.xtools-page {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 32px;
  color: var(--app-text);
  box-sizing: border-box;
}
.xtools-intro,
.xtools-tool-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}
.xtools-eyebrow {
  margin: 0 0 10px;
  color: var(--app-accent);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.14em;
}
h1 {
  margin: 0;
  font-size: clamp(24px, 3cqi, 32px);
  line-height: 1.3;
}
.xtools-intro p:last-child {
  margin: 12px 0 0;
  font-size: 14px;
  line-height: 1.8;
  color: var(--app-text-secondary);
}
.xtools-total {
  flex-shrink: 0;
  border: 1px solid var(--material-stroke);
  border-radius: 20px;
  padding: 8px 12px;
  color: var(--app-text-secondary);
  font-size: 12px;
}
.xtools-search {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 28px;
  padding: 4px 8px 4px 16px;
  min-height: 52px;
  border: 1px solid var(--app-border);
  border-radius: 14px;
  background: var(--material-control);
}
.xtools-search:focus-within {
  border-color: var(--app-accent);
}
.xtools-search label {
  display: flex;
  color: var(--app-text-secondary);
}
.xtools-search svg {
  width: 20px;
  height: 20px;
}
.xtools-search input {
  width: 100%;
  min-width: 0;
  border: 0;
  background: transparent;
  color: var(--app-text);
  font-size: 14px;
  outline: none;
}
.xtools-search input::placeholder {
  color: var(--app-text-secondary);
}
.xtools-search button {
  display: grid;
  place-items: center;
  border: 0;
  border-radius: 8px;
  min-width: 44px;
  height: 44px;
  background: transparent;
  color: var(--app-text-secondary);
}
.xtools-search-hint {
  margin: 10px 0 30px;
  color: var(--app-text-secondary);
  font-size: 12px;
}
.xtools-groups {
  display: grid;
  gap: 30px;
}
.xtools-group__heading {
  margin-bottom: 14px;
}
h2 {
  margin: 0;
  font-size: 18px;
}
h2 span {
  margin-left: 6px;
  color: var(--app-text-secondary);
  font-size: 12px;
  font-weight: 400;
}
.xtools-group__heading p {
  margin: 6px 0 0;
  color: var(--app-text-secondary);
  font-size: 12px;
}
.xtools-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(240px, 100%), 1fr));
  gap: 16px;
}
.xtools-empty {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  min-height: 72px;
  padding: 16px 20px;
  border: 1px dashed var(--app-border);
  border-radius: 14px;
  color: var(--app-text-secondary);
  font-size: 13px;
}
.xtools-empty svg {
  width: 22px;
  height: 22px;
  flex-shrink: 0;
}
.xtools-empty p {
  margin: 0;
  line-height: 1.7;
}
.xtools-empty button {
  border: 0;
  background: transparent;
  color: var(--app-accent);
  min-height: 44px;
}
.xtools-breadcrumb {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
  color: var(--app-text-secondary);
  font-size: 12px;
}
.xtools-breadcrumb button,
.xtools-favorite-button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 44px;
  padding: 8px 12px;
  border: 1px solid var(--material-stroke);
  border-radius: 10px;
  background: var(--material-control);
  color: var(--app-text-secondary);
  font-size: 13px;
}
.xtools-breadcrumb svg,
.xtools-favorite-button svg {
  width: 18px;
  height: 18px;
}
.xtools-favorite-button {
  flex-shrink: 0;
}
.xtools-favorite-button[aria-pressed='true'] {
  color: var(--app-warm);
}
.xtools-tool-heading {
  margin-bottom: 24px;
}
.xtools-notice {
  padding: 12px;
  border: 1px solid var(--app-border);
  border-radius: 10px;
  color: var(--app-text-secondary);
  font-size: 13px;
  line-height: 1.6;
}
.xtools-sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
@container os-window (max-width: 700px) {
  .xtools-page {
    padding: 24px 18px;
  }
  .xtools-sidebar {
    flex-basis: 150px;
    padding-inline: 8px;
  }
  .xtools-total {
    display: none;
  }
}
@container os-window (max-width: 560px) {
  .xtools-sidebar {
    flex: 0 0 auto;
    gap: 12px;
    padding: 12px;
  }
  .xtools-brand {
    display: none;
  }
  .xtools-sidebar nav {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 4px;
  }
  .xtools-sidebar nav button {
    flex: 1;
    white-space: nowrap;
    justify-content: center;
    padding: 10px 3px;
    font-size: 13px;
    gap: 6px;
  }
  .xtools-sidebar nav small {
    margin-left: 0;
  }
  .xtools-sidebar nav svg {
    display: none;
  }
  .xtools-sidebar__foot {
    display: none;
  }
  .xtools-page {
    padding: 24px 12px;
  }
  .xtools-tool-heading {
    align-items: flex-start;
    flex-wrap: wrap;
  }
  .xtools-tool-heading > div {
    flex: 1 0 100%;
  }
  .xtools-favorite-button {
    padding-inline: 8px;
  }
}
</style>

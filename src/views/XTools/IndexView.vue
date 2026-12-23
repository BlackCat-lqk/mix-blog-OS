<script setup lang="ts">
import {
  computed,
  defineAsyncComponent,
  nextTick,
  onMounted,
  onBeforeUnmount,
  ref,
  watch,
} from 'vue'
import type { AppWindowProps } from '@/tsInterface/index'
import OsWindow from '@/components/OsWindow/index.vue'
import ToolCard from './ToolCard.vue'
import ToolIcon from './ToolIcon.vue'
import toolsIcon from '@/assets/icons/app/tools.svg'
import { frequentTools, normalizeState, searchTools, tools, TOOLS_STORAGE_KEY } from './catalog'
import type { ToolDefinition } from './catalog'

const props = withDefaults(defineProps<AppWindowProps>(), { title: 'xTools', visible: true })
const minimized = defineModel<boolean>('minimized', { default: false })
const emit = defineEmits<{ activate: []; close: [] }>()
const modules = {
  'file-converter': defineAsyncComponent(() => import('./FileConverter.vue')),
  'image-slicer': defineAsyncComponent(() => import('./ImageSlicer.vue')),
}
const section = ref('home')
const category = ref('全部')
const categories = ['全部', '开发类', '文本类', '查询类', '图像类', '设计类', '学术类', '文件类']
const categoryBar = ref<HTMLElement>()
const categoryMeasure = ref<HTMLElement>()
const moreButton = ref<HTMLButtonElement>()
const moreContainer = ref<HTMLElement>()
const categoryMenu = ref<HTMLElement>()
const searchInput = ref<HTMLInputElement>()
const visibleCount = ref(categories.length)
const moreOpen = ref(false)
const menuLeft = ref(8)
const visibleCategories = computed(() => categories.slice(0, visibleCount.value))
const hiddenCategories = computed(() => categories.slice(visibleCount.value))
const hiddenSelected = computed(
  () =>
    section.value === 'home' &&
    !activeTool.value &&
    hiddenCategories.value.includes(category.value),
)
let categoryObserver: ResizeObserver | undefined
function measureCategories() {
  if (!categoryBar.value || !categoryMeasure.value) return
  const buttons = Array.from(categoryMeasure.value.querySelectorAll<HTMLElement>('button'))
  const widths = buttons
    .slice(0, categories.length)
    .map((button) => button.getBoundingClientRect().width)
  const available = categoryBar.value.clientWidth
  const gap = parseFloat(getComputedStyle(categoryBar.value).columnGap) || 4
  const total = widths.reduce((sum, width) => sum + width, 0) + gap * (categories.length - 1)
  let count = categories.length
  if (total > available) {
    const capacity = available - (buttons.at(-1)?.getBoundingClientRect().width ?? 64) - gap
    let used = 0
    count = 0
    for (const width of widths) {
      if (used + width > capacity) break
      used += width + gap
      count++
    }
  }
  if (visibleCount.value !== count) moreOpen.value = false
  visibleCount.value = count
}
async function openMore(last = false) {
  const trigger = moreButton.value?.getBoundingClientRect()
  const toolbar = moreContainer.value?.closest('.xtools-toolbar')?.getBoundingClientRect()
  if (trigger && toolbar)
    menuLeft.value = Math.max(8, Math.min(trigger.right - toolbar.left - 164, toolbar.width - 172))
  moreOpen.value = true
  await nextTick()
  const items = categoryMenu.value?.querySelectorAll<HTMLButtonElement>('button')
  if (items?.length) items[last ? items.length - 1 : 0]?.focus()
}
function closeMore(restoreFocus = false) {
  moreOpen.value = false
  if (restoreFocus) moreButton.value?.focus()
}
function menuKeys(event: KeyboardEvent) {
  const items = Array.from(categoryMenu.value?.querySelectorAll<HTMLButtonElement>('button') ?? [])
  const index = items.indexOf(document.activeElement as HTMLButtonElement)
  let next = index
  if (event.key === 'ArrowDown') next = (index + 1) % items.length
  else if (event.key === 'ArrowUp') next = (index - 1 + items.length) % items.length
  else if (event.key === 'Home') next = 0
  else if (event.key === 'End') next = items.length - 1
  else if (event.key === 'Escape') {
    event.preventDefault()
    closeMore(true)
    return
  } else if (event.key === 'Tab') {
    closeMore(true)
    return
  } else return
  event.preventDefault()
  items[next]?.focus()
}
function moreFocusOut(event: FocusEvent) {
  if (!(event.relatedTarget instanceof Node && moreContainer.value?.contains(event.relatedTarget)))
    closeMore()
}
function outsideMore(event: PointerEvent) {
  if (!moreContainer.value?.contains(event.target as Node)) closeMore()
}
onMounted(() => {
  categoryObserver = new ResizeObserver(measureCategories)
  if (categoryBar.value) categoryObserver.observe(categoryBar.value)
  if (categoryMeasure.value) categoryObserver.observe(categoryMeasure.value)
  measureCategories()
  void document.fonts.ready.then(measureCategories)
  document.addEventListener('pointerdown', outsideMore)
})
onBeforeUnmount(() => {
  categoryObserver?.disconnect()
  document.removeEventListener('pointerdown', outsideMore)
})
watch([minimized, () => props.visible], () => closeMore())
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
const favorites = computed(() => tools.filter((tool) => saved.value.favorites.includes(tool.id)))
const displayed = computed(() => {
  const source = section.value === 'frequent' ? frequentTools(saved.value) : tools
  const matches = searchTools(query.value)
  return source.filter(
    (tool) =>
      matches.includes(tool) &&
      (category.value === '全部' || tool.categories.includes(category.value)) &&
      (section.value !== 'favorites' || saved.value.favorites.includes(tool.id)),
  )
})
const listTitle = computed(() =>
  section.value === 'favorites'
    ? '我的收藏'
    : section.value === 'frequent'
      ? '常用工具'
      : query.value.trim()
        ? '搜索结果'
        : category.value === '全部'
          ? '全部工具'
          : category.value,
)
const emptyMessage = computed(() =>
  query.value.trim()
    ? '没有找到匹配的工具，试试“图片”或“JSON”。'
    : section.value === 'favorites'
      ? '还没有收藏工具。将鼠标移到卡片上，点击红心即可收藏。'
      : section.value === 'frequent'
        ? '打开工具后，会按使用次数显示在这里。'
        : '此分类暂时没有工具，先去“全部”看看吧。',
)
async function focusHeading() {
  await nextTick()
  if (content.value) content.value.scrollTop = 0
  heading.value?.focus({ preventScroll: true })
}
function navigate(id: string) {
  closeMore()
  section.value = id
  category.value = '全部'
  query.value = ''
  activeTool.value = undefined
  void focusHeading()
}
function selectCategory(value: string) {
  closeMore()
  category.value = value
  section.value = 'home'
  activeTool.value = undefined
  void focusHeading()
}
function search() {
  activeTool.value = undefined
  if (section.value === 'about') section.value = 'home'
  if (content.value) content.value.scrollTop = 0
}
function openTool(tool: ToolDefinition) {
  const previous = saved.value.usage[tool.id]
  saved.value.usage[tool.id] = { count: (previous?.count ?? 0) + 1, lastUsed: Date.now() }
  activeTool.value = tool
  void focusHeading()
}
function toggleFavorite(tool: ToolDefinition) {
  const index = saved.value.favorites.indexOf(tool.id)
  if (index < 0) saved.value.favorites.push(tool.id)
  else saved.value.favorites.splice(index, 1)
}
function goBack() {
  activeTool.value = undefined
  void focusHeading()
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
    <div class="xtools-layout">
      <img
        class="xtools-backdrop"
        :src="props.icon || toolsIcon"
        alt=""
        aria-hidden="true"
        :draggable="false"
      />
      <header class="xtools-toolbar">
        <form class="xtools-search" role="search" @submit.prevent="search">
          <label for="xtools-search" class="xtools-sr-only">搜索工具</label>
          <input
            ref="searchInput"
            id="xtools-search"
            v-model="query"
            type="search"
            placeholder="搜索工具…"
            autocomplete="off"
            @input="search"
          />
          <button
            v-if="query"
            type="button"
            aria-label="清除搜索"
            @click="
              query = '';
              search()
            "
          >
            <ToolIcon name="close" />
          </button>
          <button v-else type="button" aria-label="搜索工具" @click="searchInput?.focus()">
            <ToolIcon name="search" />
          </button>
        </form>
        <nav ref="categoryBar" class="xtools-categories" aria-label="工具分类">
          <button
            v-for="item in visibleCategories"
            :key="item"
            class="xtools-category-button"
            type="button"
            :aria-pressed="category === item && section === 'home' && !activeTool"
            @click="selectCategory(item)"
          >
            {{ item }}
          </button>
          <div
            v-if="hiddenCategories.length"
            ref="moreContainer"
            class="xtools-more"
            @focusout="moreFocusOut"
          >
            <button
              ref="moreButton"
              class="xtools-category-button xtools-more__trigger"
              :class="{ 'is-selected': hiddenSelected }"
              type="button"
              aria-label="更多分类"
              aria-haspopup="menu"
              :aria-expanded="moreOpen"
              aria-controls="xtools-category-menu"
              :title="hiddenSelected ? '当前分类：' + category : '更多分类'"
              @click="moreOpen ? closeMore() : openMore()"
              @keydown.down.prevent="openMore()"
              @keydown.up.prevent="openMore(true)"
            >
              更多<ToolIcon name="chevron" />
            </button>
            <div
              v-if="moreOpen"
              id="xtools-category-menu"
              ref="categoryMenu"
              class="xtools-category-menu"
              :style="{ left: menuLeft + 'px' }"
              role="menu"
              aria-label="更多分类"
              @keydown="menuKeys"
            >
              <button
                v-for="item in hiddenCategories"
                :key="item"
                type="button"
                role="menuitemradio"
                :aria-checked="category === item && section === 'home' && !activeTool"
                @click="selectCategory(item)"
              >
                <span>{{ item }}</span
                ><ToolIcon
                  v-if="category === item && section === 'home' && !activeTool"
                  name="check"
                />
              </button>
            </div>
          </div>
        </nav>
        <div ref="categoryMeasure" class="xtools-category-measure" aria-hidden="true" inert>
          <button
            v-for="item in categories"
            :key="item"
            class="xtools-category-button"
            type="button"
            tabindex="-1"
          >
            {{ item }}
          </button>
          <button class="xtools-category-button xtools-more__trigger" type="button" tabindex="-1">
            更多<ToolIcon name="chevron" />
          </button>
        </div>
        <nav class="xtools-actions" aria-label="工具导航">
          <button
            type="button"
            class="xtools-action xtools-action--favorites"
            title="我的收藏"
            aria-label="我的收藏"
            :aria-pressed="section === 'favorites' && !activeTool"
            @click="navigate(section === 'favorites' && !activeTool ? 'home' : 'favorites')"
          >
            <ToolIcon name="heart" /><span v-if="favorites.length" class="xtools-favorite-count">{{
              favorites.length
            }}</span>
          </button>
          <button
            type="button"
            class="xtools-action"
            title="常用工具"
            aria-label="常用工具"
            :aria-pressed="section === 'frequent' && !activeTool"
            @click="navigate('frequent')"
          >
            <ToolIcon name="clock" />
          </button>
          <button
            type="button"
            class="xtools-action xtools-action--about"
            title="关于说明"
            aria-label="关于说明"
            :aria-pressed="section === 'about'"
            @click="navigate(section === 'about' ? 'home' : 'about')"
          >
            <ToolIcon name="info" />
          </button>
        </nav>
      </header>
      <main ref="content" class="xtools-page">
        <p v-if="notice" class="xtools-notice" role="status">{{ notice }}</p>
        <template v-if="activeTool">
          <div class="xtools-workspace">
            <div class="xtools-breadcrumb">
              <button type="button" @click="goBack"><ToolIcon name="back" />返回工具列表</button
              ><span>{{ activeTool.category }}</span>
            </div>
            <header class="xtools-tool-heading">
              <h1 ref="heading" tabindex="-1">{{ activeTool.name }}</h1>
              <button
                class="xtools-favorite-button"
                type="button"
                :aria-pressed="saved.favorites.includes(activeTool.id)"
                @click="toggleFavorite(activeTool)"
              >
                <ToolIcon name="heart" />{{
                  saved.favorites.includes(activeTool.id) ? '已收藏' : '收藏工具'
                }}
              </button>
            </header>
            <component :is="modules[activeTool.id as keyof typeof modules]" />
          </div>
        </template>
        <section
          v-else-if="section === 'about'"
          class="xtools-about"
          aria-labelledby="xtools-about-title"
        >
          <p class="xtools-about__eyebrow">YOUR EVERYDAY TOOLKIT</p>
          <h1 id="xtools-about-title" ref="heading" tabindex="-1">关于 X-Tools</h1>
          <p>把日常用得上的小工具，放在一个地方。</p>
          <dl>
            <div>
              <dt>查找工具</dt>
              <dd>搜索名称、用途或文件格式，也可以按顶部分类浏览。</dd>
            </div>
            <div>
              <dt>收藏与常用</dt>
              <dd>
                点击卡片右上角的红心收藏工具；顶部红心查看收藏，时钟查看常用工具。记录保存在当前浏览器。
              </dd>
            </div>
            <div>
              <dt>文件格式转换</dt>
              <dd>
                支持 PNG、JPEG、WebP 图片与 JSON、CSV、TXT
                数据文件转换。全部在浏览器本地处理，无需上传文件。
              </dd>
            </div>
            <div>
              <dt>切图</dt>
              <dd>按自定义行列或九宫格切分图片，保留所有像素和透明区域，单独下载或打包为 ZIP。</dd>
            </div>
          </dl>
          <button type="button" class="xtools-return" @click="navigate('home')">
            浏览全部工具<ToolIcon name="arrow" />
          </button>
        </section>
        <template v-else>
          <h1 ref="heading" class="xtools-sr-only" tabindex="-1">{{ listTitle }}</h1>
          <p
            v-if="section !== 'home' || query.trim() || category !== '全部'"
            class="xtools-results"
            role="status"
          >
            {{ listTitle }}<span>{{ displayed.length }} 个工具</span>
          </p>
          <div class="xtools-grid">
            <ToolCard
              v-for="tool in displayed"
              :key="tool.id"
              :tool="tool"
              :favorite="saved.favorites.includes(tool.id)"
              @open="openTool(tool)"
              @favorite="toggleFavorite(tool)"
            />
          </div>
          <div v-if="!displayed.length" class="xtools-empty" role="status">
            <ToolIcon :name="section === 'favorites' ? 'heart' : 'search'" />
            <p>{{ emptyMessage }}</p>
            <button type="button" @click="navigate('home')">查看全部工具</button>
          </div>
        </template>
      </main>
    </div>
  </OsWindow>
</template>
<style scoped lang="scss" src="./xtools.scss"></style>

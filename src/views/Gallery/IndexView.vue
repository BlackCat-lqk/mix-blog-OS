<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { AppWindowProps, ManagedAlbum } from '@/tsInterface/index'
import OsWindow from '@/components/OsWindow/index.vue'
import ContentPagination from '@/components/ContentPagination.vue'
import { getAllContent } from '@/server/content'
import { useContentList } from '@/composables/useContentList'

withDefaults(defineProps<AppWindowProps>(), {
  title: '图库',
  visible: true,
})
const minimized = defineModel<boolean>('minimized', { default: false })
const emit = defineEmits<{ activate: []; close: [] }>()
const query = ref('')
const keyword = ref('')
const mediaType = ref('')
const density = ref('comfortable')
const albums = ref<ManagedAlbum[]>([])
const albumsLoading = ref(false)
const albumsError = ref('')
const {
  items: displayedMedia,
  total,
  loading,
  error,
  query: mediaQuery,
  pageCount,
  load,
  changePage,
} = useContentList('gallery/media')
const selectedAlbumId = ref<string | null>(null)
const filteredAlbums = computed(() => {
  const keyword = query.value.trim().toLocaleLowerCase()
  return albums.value.filter((album) => album.name.toLocaleLowerCase().includes(keyword))
})
const selectedAlbum = computed(() =>
  albums.value.find((album) => album.id === selectedAlbumId.value),
)
let albumsController: AbortController | undefined
async function loadAlbums() {
  albumsController?.abort()
  const controller = new AbortController()
  albumsController = controller
  albumsLoading.value = true
  albumsError.value = ''
  albums.value = []
  try {
    const result = await getAllContent('gallery/albums', controller.signal)
    if (controller.signal.aborted) return
    albums.value = result
    if (selectedAlbumId.value && !result.some((album) => album.id === selectedAlbumId.value))
      selectedAlbumId.value = null
  } catch (cause) {
    if (!controller.signal.aborted)
      albumsError.value = cause instanceof Error ? cause.message : '图集加载失败'
  } finally {
    if (!controller.signal.aborted) albumsLoading.value = false
  }
}
function searchMedia() {
  mediaQuery.keyword = keyword.value.trim()
  mediaQuery.type = mediaType.value || undefined
  mediaQuery.page = 1
  void load()
}
function changeMediaType(type: string) {
  mediaType.value = type
  searchMedia()
}
function refresh() {
  void loadAlbums()
  void load()
}
watch(selectedAlbumId, (id) => {
  mediaQuery.albumId = id ?? undefined
  mediaQuery.page = 1
  void load()
})
onMounted(refresh)
onBeforeUnmount(() => albumsController?.abort())

const selectSearchResult = (event: KeyboardEvent) => {
  if (event.isComposing) return
  const firstAlbum = filteredAlbums.value[0]
  if (firstAlbum) selectedAlbumId.value = firstAlbum.id
}
</script>

<template>
  <OsWindow
    v-model:minimized="minimized"
    class="photos-window"
    :title="title"
    :icon="icon"
    :minimize-target="minimizeTarget"
    :visible="visible"
    @activate="emit('activate')"
    @close="emit('close')"
  >
    <div class="photos-app">
      <div class="photos-layout">
        <aside class="gallery-sidebar" aria-label="图库导航">
          <div class="photos-brand">
            <div class="photos-flower" aria-hidden="true">
              <i
                v-for="(color, index) in [
                  '#f5b52e',
                  '#f19432',
                  '#eb625a',
                  '#dc66a3',
                  '#aa7bbd',
                  '#7897cb',
                  '#72b9b6',
                  '#91bd68',
                ]"
                :key="color"
                :style="{ background: color, transform: `rotate(${index * 45}deg)` }"
              ></i>
            </div>
            <span>相册</span>
          </div>
          <label class="gallery-search">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              aria-hidden="true"
            >
              <circle cx="10.5" cy="10.5" r="6.5" />
              <path d="m16 16 4 4" />
            </svg>
            <input
              v-model="query"
              type="search"
              placeholder="搜索相册"
              aria-label="搜索相册"
              autocomplete="off"
              @keydown.enter="selectSearchResult"
            />
          </label>

          <p class="gallery-sidebar__heading">资料库</p>
          <button
            class="library-button"
            :class="{ 'library-button--active': selectedAlbumId === null }"
            type="button"
            :aria-current="selectedAlbumId === null ? 'page' : undefined"
            @click="selectedAlbumId = null"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.6"
              aria-hidden="true"
            >
              <rect x="3" y="3" width="7" height="7" rx="1.5" />
              <rect x="14" y="3" width="7" height="7" rx="1.5" />
              <rect x="3" y="14" width="7" height="7" rx="1.5" />
              <rect x="14" y="14" width="7" height="7" rx="1.5" />
            </svg>
            <span>所有照片</span>
          </button>

          <h2 class="gallery-sidebar__heading album-heading">
            我的相簿<span>{{ albums.length }}</span>
          </h2>
          <nav class="album-list" aria-label="相簿分类">
            <button
              v-for="album in filteredAlbums"
              :key="album.id"
              type="button"
              class="album-button"
              :class="{ 'album-button--active': selectedAlbumId === album.id }"
              :aria-current="selectedAlbumId === album.id ? 'page' : undefined"
              @click="selectedAlbumId = album.id"
            >
              <img
                v-if="album.thumbnail"
                :src="album.thumbnail"
                alt=""
                width="40"
                height="40"
                decoding="async"
              />
              <span v-else class="album-placeholder" aria-hidden="true"
                ><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                  <rect x="3" y="4" width="18" height="16" rx="3" />
                  <circle cx="8" cy="9" r="1.5" />
                  <path d="m3 17 5-5 4 4 3-3 6 5" /></svg
              ></span>
              <span class="album-button__name" :title="album.name">{{ album.name }}</span>
            </button>
            <p v-if="albumsLoading" class="gallery-sidebar__empty" role="status">正在加载图集…</p>
            <p v-else-if="albumsError" class="gallery-sidebar__empty" role="alert">
              {{ albumsError }} <button type="button" @click="loadAlbums">重试</button>
            </p>
            <p v-else-if="!filteredAlbums.length" class="gallery-sidebar__empty" role="status">
              {{ query ? '未找到图集' : '暂无图集' }}
            </p>
          </nav>
          <div class="photos-sidebar-note">
            <span class="photos-status-dot"></span><span>珍藏每一个瞬间</span>
          </div>
        </aside>

        <section :key="selectedAlbumId ?? 'library'" class="gallery-content" aria-label="媒体展示">
          <div class="photos-topbar">
            <span>{{ selectedAlbum ? '我的相簿' : '资料库' }}</span>
            <div class="photos-view-controls" role="group" aria-label="照片网格大小">
              <button
                type="button"
                :aria-pressed="density === 'compact'"
                aria-label="紧凑网格"
                @click="density = 'compact'"
              >
                <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  <path
                    d="M3 3h3v3H3zm5.5 0h3v3h-3zM14 3h3v3h-3zM3 8.5h3v3H3zm5.5 0h3v3h-3zm5.5 0h3v3h-3zM3 14h3v3H3zm5.5 0h3v3h-3zm5.5 0h3v3h-3z"
                  />
                </svg></button
              ><button
                type="button"
                :aria-pressed="density === 'comfortable'"
                aria-label="舒适网格"
                @click="density = 'comfortable'"
              >
                <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  <rect x="3" y="3" width="6" height="6" rx="1" />
                  <rect x="11" y="3" width="6" height="6" rx="1" />
                  <rect x="3" y="11" width="6" height="6" rx="1" />
                  <rect x="11" y="11" width="6" height="6" rx="1" />
                </svg>
              </button>
            </div>
            <button
              class="photos-refresh"
              type="button"
              :disabled="loading || albumsLoading"
              aria-label="刷新图库"
              title="刷新图库"
              @click="refresh"
            >
              <svg
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"
                aria-hidden="true"
              >
                <path d="M16 5v5h-5M4 15v-5h5" />
                <path d="M5 6a6 6 0 0 1 10-1l1 5M4 10l1 5a6 6 0 0 0 10-1" />
              </svg>
            </button>
          </div>
          <div class="photos-scroll">
            <header class="gallery-content__header">
              <div>
                <p class="photos-eyebrow">{{ selectedAlbum ? '我的相簿' : '属于你的光影故事' }}</p>
                <h1>{{ selectedAlbum?.name ?? '所有照片' }}</h1>
                <p>{{ selectedAlbum ? '留住此刻，随时重温。' : '每一个瞬间，都值得珍藏。' }}</p>
              </div>
              <span class="gallery-content__count">{{ total }} 项</span>
            </header>
            <form class="gallery-toolbar" role="search" @submit.prevent="searchMedia">
              <label class="media-search"
                ><svg
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.5"
                  aria-hidden="true"
                >
                  <circle cx="8.5" cy="8.5" r="5.5" />
                  <path d="m13 13 4 4" /></svg
                ><input
                  v-model="keyword"
                  type="search"
                  placeholder="搜索照片或视频"
                  aria-label="搜索媒体名称"
                  maxlength="254"
                /><button type="submit" :disabled="loading">搜索</button></label
              >
              <div class="photos-filter" role="group" aria-label="媒体类型">
                <button
                  v-for="filter in [
                    { value: '', label: '全部' },
                    { value: 'image', label: '照片' },
                    { value: 'video', label: '视频' },
                  ]"
                  :key="filter.value"
                  type="button"
                  :aria-pressed="mediaType === filter.value"
                  :disabled="loading"
                  @click="changeMediaType(filter.value)"
                >
                  {{ filter.label }}
                </button>
              </div>
            </form>
            <div v-if="loading" class="gallery-content__empty" role="status">
              <span class="photos-spinner"></span>
              <p>正在加载照片…</p>
            </div>
            <div v-else-if="error" class="gallery-content__empty" role="alert">
              <svg
                viewBox="0 0 48 48"
                fill="none"
                stroke="currentColor"
                stroke-width="1.3"
                aria-hidden="true"
              >
                <rect x="7" y="9" width="34" height="30" rx="5" />
                <path d="M24 17v10m0 5v1" />
              </svg>
              <h2>暂时无法加载照片</h2>
              <p>{{ error }}</p>
              <button type="button" @click="load">重新加载</button>
            </div>
            <div
              v-else
              class="media-grid"
              :class="{ 'media-grid--compact': density === 'compact' }"
            >
              <figure v-for="item in displayedMedia" :key="item.id" class="media-item">
                <a
                  v-if="item.type === 'image'"
                  class="media-item__image"
                  :href="item.src"
                  target="_blank"
                  rel="noopener noreferrer"
                  :aria-label="`查看原图：${item.title}`"
                >
                  <img
                    :src="item.thumbnail || item.src"
                    :alt="item.title"
                    loading="lazy"
                    decoding="async"
                  />
                </a>
                <video
                  v-else
                  class="media-item__video"
                  :src="item.src"
                  :poster="item.thumbnail"
                  :aria-label="item.title"
                  controls
                  playsinline
                  preload="none"
                />
                <figcaption :title="item.title">{{ item.title }}</figcaption>
              </figure>
            </div>
            <div
              v-if="!loading && !error && !displayedMedia.length"
              class="gallery-content__empty"
              role="status"
            >
              <svg
                viewBox="0 0 48 48"
                fill="none"
                stroke="currentColor"
                stroke-width="1.3"
                aria-hidden="true"
              >
                <rect x="5" y="8" width="38" height="32" rx="5" />
                <circle cx="16" cy="18" r="4" />
                <path d="m5 34 11-10 9 8 7-7 11 11" />
              </svg>
              <h2>
                {{
                  mediaQuery.keyword || mediaQuery.type ? '没有找到相关内容' : '美好，等待被记录'
                }}
              </h2>
              <p>
                {{
                  mediaQuery.keyword || mediaQuery.type
                    ? '试试其他关键词，或切换媒体类型。'
                    : '相簿中的照片和视频会显示在这里。'
                }}
              </p>
            </div>
            <ContentPagination
              :page="mediaQuery.page"
              :page-count="pageCount"
              :total="total"
              :disabled="loading || !!error"
              @change="changePage"
            />
          </div>
        </section>
      </div>
    </div>
  </OsWindow>
</template>

<style scoped lang="scss" src="./gallery.scss"></style>

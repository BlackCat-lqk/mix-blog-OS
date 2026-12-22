<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { AppWindowProps, MusicSource } from '@/tsInterface/index'
import OsWindow from '@/components/OsWindow/index.vue'
import musicIcon from '@/assets/icons/app/music.webp'
import MusicLibrary from './components/MusicLibrary.vue'
import NowPlaying from './components/NowPlaying.vue'
import MusicIcon from './components/MusicIcon.vue'
import { useMusicPlayer } from './useMusicPlayer'
import { useContentList } from '@/composables/useContentList'

withDefaults(defineProps<AppWindowProps>(), {
  title: '音乐',
  icon: musicIcon,
  visible: true,
})
const minimized = defineModel<boolean>('minimized', { default: false })
const emit = defineEmits<{ activate: []; close: [] }>()
const source = ref<MusicSource>('local')
const mobilePanel = ref<'library' | 'player'>('library')
const {
  tracks,
  currentTrack,
  currentId,
  isPlaying,
  loading,
  currentTime,
  duration,
  volume,
  mode,
  error,
  lyricsLoading,
  lyricsError,
  importFiles,
  attachLyrics,
  attachCover,
  selectTrack,
  seek,
  setVolume,
  cycleMode,
  togglePlayback,
  next,
  previous,
  setOnlineTracks,
  retryLyrics,
} = useMusicPlayer()
const {
  items: onlineItems,
  total: onlineTotal,
  loading: onlineLoading,
  error: onlineError,
  query: onlineQuery,
  pageCount,
  load: loadOnline,
  changePage,
} = useContentList('music')
const libraryTracks = computed(() =>
  source.value === 'local'
    ? tracks.value.filter((track) => track.source === 'local')
    : onlineItems.value
        .map((item) => tracks.value.find((track) => track.id === item.id))
        .filter((track) => track !== undefined),
)
watch(onlineItems, setOnlineTracks)
watch(source, (value) => {
  if (value === 'online') void loadOnline()
})
function searchOnline(keyword: string) {
  onlineQuery.keyword = keyword.trim()
  onlineQuery.page = 1
  void loadOnline()
}
function playTrack(id: string) {
  selectTrack(id)
  mobilePanel.value = 'player'
}
</script>

<template>
  <OsWindow
    v-model:minimized="minimized"
    class="music-window"
    :title="title"
    :icon="icon"
    :minimize-target="minimizeTarget"
    :visible="visible"
    @activate="emit('activate')"
    @close="emit('close')"
  >
    <div class="music-app">
      <div class="music-layout">
        <aside class="music-sidebar" aria-label="音乐导航">
          <div class="music-brand"><MusicIcon name="music" /><span>Music</span></div>
          <div class="music-sidebar__intro">
            <span>随心聆听</span>
            <p>让每一天，都有好音乐。</p>
          </div>
          <p class="music-sidebar__label">资料库</p>
          <nav class="music-menu" aria-label="音乐来源">
            <button
              type="button"
              :class="{ selected: source === 'local' }"
              :aria-current="source === 'local' ? 'page' : undefined"
              @click="source = 'local'"
            >
              <MusicIcon name="music" /><span>本地音乐</span
              ><small>{{
                tracks.filter((track) => track.source === 'local').length
              }}</small></button
            ><button
              type="button"
              :class="{ selected: source === 'online' }"
              :aria-current="source === 'online' ? 'page' : undefined"
              @click="source = 'online'"
            >
              <MusicIcon name="cloud" /><span>在线音乐</span>
            </button>
          </nav>
          <div class="music-sidebar__footer">
            <span class="music-sidebar__disc"><MusicIcon name="music" /></span>
            <div>
              <strong>随心聆听</strong>
              <p>让此刻不同</p>
            </div>
          </div>
        </aside>
        <div class="music-content">
          <nav class="music-mobile-panels" aria-label="音乐视图">
            <button
              type="button"
              :aria-pressed="mobilePanel === 'library'"
              @click="mobilePanel = 'library'"
            >
              <MusicIcon name="library" />曲库</button
            ><button
              type="button"
              :aria-pressed="mobilePanel === 'player'"
              @click="mobilePanel = 'player'"
            >
              <MusicIcon name="headphones" />正在播放<span
                v-if="isPlaying"
                class="music-playing-dot"
              ></span>
            </button>
          </nav>
          <div class="music-columns" :class="`music-columns--${mobilePanel}`">
            <MusicLibrary
              :source="source"
              :tracks="libraryTracks"
              :current-id="currentId"
              :is-playing="isPlaying"
              :list-loading="onlineLoading"
              :list-error="onlineError"
              :total="onlineTotal"
              :page="onlineQuery.page"
              :page-count="pageCount"
              @import="importFiles"
              @play="playTrack"
              @search="searchOnline"
              @reload="loadOnline"
              @page="changePage"
            />
            <NowPlaying
              :track="currentTrack"
              :is-playing="isPlaying"
              :loading="loading"
              :current-time="currentTime"
              :duration="duration"
              :volume="volume"
              :mode="mode"
              :error="error"
              :lyrics-loading="lyricsLoading"
              :lyrics-error="lyricsError"
              :visible="!minimized && visible"
              @toggle="togglePlayback"
              @next="next"
              @previous="previous"
              @mode="cycleMode"
              @seek="seek"
              @volume="setVolume"
              @lyrics="attachLyrics"
              @cover="attachCover"
              @retry-lyrics="retryLyrics"
            />
          </div>
        </div>
      </div>
    </div>
  </OsWindow>
</template>

<style scoped lang="scss" src="./music.scss"></style>

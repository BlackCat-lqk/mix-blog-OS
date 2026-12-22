<script setup lang="ts">
import { computed, ref } from 'vue'
import type { MusicSource, MusicTrack } from '@/tsInterface/index'
import MusicIcon from './MusicIcon.vue'
import { formatTime } from '../lyrics'
import ContentPagination from '@/components/ContentPagination.vue'

const props = defineProps<{
  source: MusicSource
  tracks: readonly MusicTrack[]
  currentId: string
  isPlaying: boolean
  listLoading: boolean
  listError: string
  total: number
  page: number
  pageCount: number
}>()
const emit = defineEmits<{
  import: [files: File[]]
  play: [id: string]
  search: [keyword: string]
  reload: []
  page: [page: number]
}>()
const fileInput = ref<HTMLInputElement>()
const query = ref('')
const filteredTracks = computed(() => {
  if (props.source === 'online') return props.tracks
  const keyword = query.value.trim().toLowerCase()
  return props.tracks.filter((track) =>
    `${track.title} ${track.artist} ${track.fileName}`.toLowerCase().includes(keyword),
  )
})
const onFiles = (event: Event) => {
  const input = event.target as HTMLInputElement
  emit('import', Array.from(input.files ?? []))
  input.value = ''
}
</script>

<template>
  <section class="music-library" :aria-label="source === 'local' ? '本地音乐' : '在线音乐'">
    <header class="music-library__header">
      <div>
        <span class="music-library__eyebrow">{{
          source === 'local' ? '你的私人音乐收藏' : '发现更多好音乐'
        }}</span>
        <h1>{{ source === 'local' ? '本地音乐' : '在线音乐' }}</h1>
        <p>
          {{
            source === 'local'
              ? `${tracks.length} 首歌曲 · 让喜欢的旋律随时相伴`
              : `曲库共 ${total} 首歌曲`
          }}
        </p>
      </div>
      <button
        v-if="source === 'local'"
        class="music-library__add"
        type="button"
        @click="fileInput?.click()"
      >
        <MusicIcon name="plus" />
        添加音乐
      </button>
      <button
        v-else
        class="music-library__add"
        type="button"
        :disabled="listLoading"
        @click="emit('reload')"
      >
        刷新
      </button>
      <input
        ref="fileInput"
        class="music-library__file"
        type="file"
        multiple
        accept="audio/*,.mp3,.wav,.ogg,.m4a,.aac,.flac,.opus,.webm,.lrc,.txt,.jpg,.jpeg,.png,.webp,.gif,.avif,.bmp"
        aria-label="选择本地音乐、歌词和封面"
        @change="onFiles"
      />
    </header>
    <div class="music-library__feature" aria-hidden="true">
      <div>
        <span>YOUR DAILY SOUNDTRACK</span><strong>让此刻，有声有色。</strong>
        <p>
          {{
            source === 'local' ? '喜欢的旋律，就在你的收藏里。' : '发现下一首，想要单曲循环的歌。'
          }}
        </p>
      </div>
      <div class="music-library__vinyl"><i></i></div>
    </div>

    <div class="music-library__body">
      <form
        class="music-library__search"
        role="search"
        @submit.prevent="source === 'online' && emit('search', query)"
      >
        <MusicIcon name="search" />
        <input
          v-model="query"
          type="search"
          placeholder="搜索歌曲、歌手"
          :aria-label="source === 'local' ? '搜索本地歌曲' : '搜索在线歌曲'"
          :spellcheck="false"
          maxlength="254"
        />
        <button v-if="source === 'online'" type="submit" :disabled="listLoading">搜索</button>
      </form>
      <AppSkeleton v-if="source === 'online' && listLoading" :count="6" label="正在加载曲库…" />
      <div v-else-if="source === 'online' && listError" class="music-library__empty" role="alert">
        <p>{{ listError }}</p>
        <button class="music-library__add" type="button" @click="emit('reload')">重试</button>
      </div>
      <div v-else-if="!tracks.length" class="music-library__empty">
        <MusicIcon name="music" />
        <h2>{{ source === 'local' ? '把喜欢的音乐带进来' : '暂无相关歌曲' }}</h2>
        <template v-if="source === 'local'"
          ><p>点击「添加音乐」选择本地音频。</p>
          <p>可同时选择同名歌词和封面，自动匹配。</p></template
        >
        <p v-else>试试其他关键词，或稍后刷新曲库。</p>
        <button
          v-if="source === 'local'"
          class="music-library__add"
          type="button"
          @click="fileInput?.click()"
        >
          <MusicIcon name="plus" />选择本地音乐
        </button>
      </div>
      <p v-else-if="!filteredTracks.length" class="music-library__empty" role="status">
        没有找到相关歌曲
      </p>
      <div
        v-if="
          tracks.length &&
          !(source === 'online' && (listLoading || listError)) &&
          filteredTracks.length
        "
        class="music-library__table-heading"
        aria-hidden="true"
      >
        <span>歌曲</span><span>时长</span>
      </div>
      <ol
        v-if="filteredTracks.length && !(source === 'online' && (listLoading || listError))"
        class="music-library__list"
        v-reveal="filteredTracks"
        aria-label="歌曲列表"
      >
        <li v-for="(track, index) in filteredTracks" :key="track.id">
          <button
            class="music-library__track"
            :class="{ 'music-library__track--current': currentId === track.id }"
            type="button"
            :aria-label="`播放 ${track.title}`"
            :aria-current="currentId === track.id ? 'true' : undefined"
            @click="emit('play', track.id)"
          >
            <span class="music-library__number">
              <MusicIcon v-if="currentId === track.id && isPlaying" name="volume" />
              <span v-else>{{ String(index + 1).padStart(2, '0') }}</span>
            </span>
            <img
              v-if="track.coverUrl"
              class="music-library__cover"
              :src="track.coverUrl"
              alt=""
              width="40"
              height="40"
            />
            <span v-else class="music-library__cover music-library__cover--empty"
              ><MusicIcon name="music"
            /></span>
            <span class="music-library__track-info">
              <span class="music-library__title">{{ track.title }}</span>
              <span class="music-library__artist">{{ track.artist }}</span>
            </span>
            <span class="music-library__duration">{{
              track.duration ? formatTime(track.duration) : '--:--'
            }}</span>
          </button>
        </li>
      </ol>
      <p v-if="source === 'local'" class="music-library__hint">
        文件仅在本地播放，关闭音乐应用后需重新添加。
      </p>
      <ContentPagination
        v-else
        :page="page"
        :page-count="pageCount"
        :total="total"
        :disabled="listLoading || !!listError"
        @change="emit('page', $event)"
      />
    </div>
  </section>
</template>

<style scoped lang="scss" src="./library.scss"></style>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type { MusicPlayMode, MusicTrack } from '@/tsInterface/index'
import { findLyricIndex, formatTime } from '../lyrics'
import MusicIcon from './MusicIcon.vue'
import { useLyricScroll } from '../useLyricScroll'

const props = defineProps<{
  track?: MusicTrack
  isPlaying: boolean
  loading: boolean
  currentTime: number
  duration: number
  volume: number
  mode: MusicPlayMode
  error: string
  lyricsLoading: boolean
  lyricsError: string
  visible: boolean
}>()
const emit = defineEmits<{
  toggle: []
  next: []
  previous: []
  mode: []
  seek: [time: number]
  volume: [value: number]
  lyrics: [file: File]
  cover: [file: File]
  retryLyrics: []
}>()
const coverInput = ref<HTMLInputElement>()
const lyricInput = ref<HTMLInputElement>()
const lyricsBody = ref<HTMLElement>()
const modeLabels: Record<MusicPlayMode, string> = {
  loop: '列表循环',
  single: '单曲循环',
  shuffle: '随机播放',
}
const activeLyric = computed(() =>
  findLyricIndex(props.track?.lyrics.lines ?? [], props.currentTime),
)
const onAsset = (event: Event, kind: 'lyrics' | 'cover') => {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (file) {
    if (kind === 'lyrics') emit('lyrics', file)
    else emit('cover', file)
  }
  input.value = ''
}
const { following, resume, browse, onKeydown } = useLyricScroll(
  lyricsBody,
  activeLyric,
  () => props.visible,
  () => [props.track?.lyrics, props.lyricsLoading, props.lyricsError],
  () => props.track?.id,
)
function seekLyric(time: number) {
  void resume()
  emit('seek', time)
}
</script>

<template>
  <section class="now-playing" aria-label="正在播放">
    <div class="now-playing__topline">
      <span>NOW PLAYING · 正在播放</span
      ><span class="now-playing__live" :class="{ 'now-playing__live--active': isPlaying }"
        ><i></i><i></i><i></i><i></i
      ></span>
    </div>
    <header class="now-playing__song">
      <button
        class="now-playing__cover"
        type="button"
        :disabled="!track || track.source === 'online'"
        title="选择当前歌曲的封面"
        aria-label="选择当前歌曲的封面"
        @click="coverInput?.click()"
      >
        <img v-if="track?.coverUrl" :src="track.coverUrl" alt="歌曲封面" width="96" height="96" />
        <MusicIcon v-else name="music" />
        <span v-if="track?.source === 'local'" class="now-playing__cover-label">更换封面</span>
      </button>
      <input
        ref="coverInput"
        class="now-playing__file"
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,image/avif,image/bmp"
        aria-label="选择封面图片"
        @change="onAsset($event, 'cover')"
      />
      <div class="now-playing__info">
        <span class="now-playing__eyebrow">{{ isPlaying ? '正在播放' : '当前歌曲' }}</span>
        <h2 :title="track?.title">{{ track?.title || '等待一首好音乐' }}</h2>
        <p>{{ track?.artist || '选择歌曲，开始聆听' }}</p>
      </div>
    </header>

    <div class="now-playing__lyrics-header">
      <span
        >{{ track?.lyrics.lines.length ? '同步歌词' : '歌词'
        }}<small v-if="track?.lyrics.lines.length">点击任意一句跳转播放</small></span
      >
      <button
        v-if="!following && track?.lyrics.lines.length"
        type="button"
        class="now-playing__follow"
        @click="resume"
      >
        回到当前歌词
      </button>
      <button
        v-if="track?.source !== 'online'"
        type="button"
        :disabled="!track"
        @click="lyricInput?.click()"
      >
        导入歌词
      </button>
      <input
        ref="lyricInput"
        class="now-playing__file"
        type="file"
        accept=".lrc,.txt"
        aria-label="选择当前歌曲的歌词"
        @change="onAsset($event, 'lyrics')"
      />
    </div>
    <div
      ref="lyricsBody"
      class="now-playing__lyrics"
      :class="{
        'now-playing__lyrics--synced': track?.lyrics.lines.length && !lyricsLoading && !lyricsError,
      }"
      role="region"
      tabindex="0"
      aria-label="歌曲歌词"
      @wheel.passive="browse"
      @touchstart.passive="browse"
      @keydown="onKeydown"
    >
      <div data-lyrics-content class="now-playing__lyrics-content">
        <AppSkeleton v-if="lyricsLoading" variant="text" :count="4" label="正在加载歌词…" />
        <div v-else-if="lyricsError" role="alert">
          {{ lyricsError }} <button type="button" @click="emit('retryLyrics')">重试</button>
        </div>
        <template v-else-if="track?.lyrics.lines.length">
          <button
            v-for="(line, index) in track.lyrics.lines"
            :key="index"
            class="now-playing__lyric"
            :class="{ 'now-playing__lyric--active': activeLyric === index }"
            type="button"
            :aria-current="activeLyric === index ? 'true' : undefined"
            :aria-label="`跳转到 ${formatTime(line.time)}，${line.text || '间奏'}`"
            @click="seekLyric(line.time)"
          >
            {{ line.text || '♪' }}
          </button>
        </template>
        <p v-else-if="track?.lyrics.text" class="now-playing__plain">{{ track.lyrics.text }}</p>
        <div v-else class="now-playing__no-lyrics">
          <p>{{ track ? '在旋律里，慢慢听' : '音乐与歌词，即将在这里相遇' }}</p>
          <span>{{
            track?.source === 'online'
              ? '这首歌曲暂无歌词'
              : track
                ? '导入 LRC 歌词，跟随音乐同步显示'
                : '选择一首喜欢的歌曲'
          }}</span>
        </div>
      </div>
    </div>

    <div class="now-playing__player">
      <p v-if="error" class="now-playing__error" role="alert">{{ error }}</p>
      <p v-else-if="loading" class="now-playing__status" role="status">正在准备播放…</p>
      <label class="now-playing__progress">
        <span class="now-playing__sr-only">播放进度</span>
        <input
          type="range"
          min="0"
          :max="duration || 1"
          step="0.1"
          :value="currentTime"
          :style="{
            '--range-progress': `${duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0}%`,
          }"
          :disabled="!track || duration <= 0"
          :aria-valuetext="`${formatTime(currentTime)} / ${formatTime(duration)}`"
          @input="seekLyric(Number(($event.target as HTMLInputElement).value))"
        />
      </label>
      <div class="now-playing__times">
        <span>{{ formatTime(currentTime) }}</span><span>{{ formatTime(duration) }}</span>
      </div>
      <div class="now-playing__controls">
        <button
          class="now-playing__control"
          type="button"
          :disabled="!track"
          aria-label="上一首"
          title="上一首"
          @click="emit('previous')"
        >
          <MusicIcon name="previous" />
        </button>
        <button
          class="now-playing__play"
          type="button"
          :disabled="!track"
          :aria-label="isPlaying || loading ? '暂停' : '播放'"
          :title="isPlaying || loading ? '暂停' : '播放'"
          @click="emit('toggle')"
        >
          <MusicIcon :name="isPlaying || loading ? 'pause' : 'play'" />
        </button>
        <button
          class="now-playing__control"
          type="button"
          :disabled="!track"
          aria-label="下一首"
          title="下一首"
          @click="emit('next')"
        >
          <MusicIcon name="next" />
        </button>
      </div>
      <div class="now-playing__options">
        <button
          class="now-playing__mode"
          type="button"
          :aria-label="`播放模式：${modeLabels[mode]}，点击切换`"
          :title="`播放模式：${modeLabels[mode]}，点击切换`"
          @click="emit('mode')"
        >
          <MusicIcon :name="mode" /><span>{{ modeLabels[mode] }}</span>
        </button>
        <label class="now-playing__volume"
          ><MusicIcon name="volume" /><input
            type="range"
            min="0"
            max="1"
            step="0.01"
            :value="volume"
            :style="{ '--range-progress': `${volume * 100}%` }"
            aria-label="音量"
            :aria-valuetext="`${Math.round(volume * 100)}%`"
            @input="emit('volume', Number(($event.target as HTMLInputElement).value))"
        /></label>
      </div>
    </div>
  </section>
</template>

<style scoped lang="scss" src="./player.scss"></style>

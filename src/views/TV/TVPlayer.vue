<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { TVMovie, TVProgress } from '@/tsInterface/index'
import { playbackProgress } from './library'

const props = defineProps<{ movie: TVMovie; progress?: TVProgress; suspended: boolean }>()
const emit = defineEmits<{ close: []; progress: [value: TVProgress, id: string] }>()
const video = ref<HTMLVideoElement>()
const back = ref<HTMLButtonElement>()
const error = ref('')
const hint = ref('')
const loading = ref(true)
let lastSaved = 0
let disposed = false
let restored = false
let restoreTime = props.progress && !props.progress.completed ? props.progress.time : 0

function save(force = false, completed = video.value?.ended ?? false) {
  const element = video.value
  if (!element || disposed || !restored) return
  const progress = playbackProgress(element.currentTime, element.duration, completed)
  if (progress && (force || Date.now() - lastSaved >= 5000)) {
    lastSaved = Date.now()
    emit('progress', progress, props.movie.id)
  }
}
async function play() {
  if (props.suspended || disposed) return
  try {
    await video.value?.play()
    hint.value = ''
  } catch {
    if (!disposed && !error.value) hint.value = '点击播放器中的播放按钮开始观看'
  }
}
function loaded() {
  loading.value = false
  if (video.value && restoreTime > 0 && Number.isFinite(video.value.duration)) {
    video.value.currentTime = Math.min(restoreTime, Math.max(0, video.value.duration - 1))
  }
  restored = true
  void play()
}
function failed() {
  loading.value = false
  error.value =
    props.movie.source === 'local'
      ? '浏览器无法播放此视频编码，请尝试 H.264 MP4 或 WebM 文件。'
      : '视频暂时无法加载，请检查网络后重试。'
}
function retry() {
  restoreTime = video.value?.currentTime || restoreTime
  restored = false
  loading.value = true
  error.value = ''
  hint.value = ''
  video.value?.load()
}
watch(
  () => props.suspended,
  (suspended) => {
    if (suspended) {
      video.value?.pause()
      save(true)
    }
  },
)
function onPageHide() {
  save(true)
}
onMounted(async () => {
  window.addEventListener('pagehide', onPageHide)
  await nextTick()
  back.value?.focus({ preventScroll: true })
})
onBeforeUnmount(() => {
  save(true, video.value?.ended)
  disposed = true
  window.removeEventListener('pagehide', onPageHide)
  video.value?.pause()
  video.value?.removeAttribute('src')
  video.value?.load()
})
</script>

<template>
  <section
    v-reveal.self
    class="tv-player"
    aria-label="视频播放器"
    @keydown.esc.stop="emit('close')"
  >
    <header class="player-header">
      <button ref="back" type="button" @click="emit('close')">
        <span aria-hidden="true">‹</span> 返回 TV
      </button>
      <div>
        <strong>{{ movie.title }}</strong
        ><small>{{
          movie.source === 'sample' ? '官方预告片 · Blender 开放电影' : '本地视频'
        }}</small>
      </div>
      <span class="player-quality">{{ movie.source === 'sample' ? '预告片' : '本地' }}</span>
    </header>
    <div class="player-screen">
      <video
        ref="video"
        :src="movie.url"
        :poster="movie.poster || undefined"
        :aria-label="movie.title"
        controls
        playsinline
        preload="metadata"
        @loadedmetadata="loaded"
        @timeupdate="save()"
        @pause="save(true)"
        @ended="save(true, true)"
        @error="failed"
        @playing="loading = false"
      />
      <div v-if="loading" class="player-loading" role="status"><span></span>正在加载视频…</div>
      <div v-if="error" class="player-error" role="alert">
        <p>{{ error }}</p>
        <button type="button" @click="retry">重新加载</button>
      </div>
    </div>
    <p v-if="hint" class="player-hint" role="status">{{ hint }}</p>
    <footer class="player-footer">
      <span>{{ movie.creator }}<template v-if="movie.year"> · {{ movie.year }}</template></span
      ><a v-if="movie.creditUrl" :href="movie.creditUrl" target="_blank" rel="noopener noreferrer"
        >了解影片与授权 ↗</a
      ><span v-else>视频不会上传服务器</span>
    </footer>
  </section>
</template>

<style scoped lang="scss">
.tv-player {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  background: #080808;
  color: #f5f5f7;
}
.player-header {
  display: flex;
  align-items: center;
  gap: 14px;
  flex-shrink: 0;
  min-height: 66px;
  padding: 12px 22px;
}
.player-header button {
  display: flex;
  align-items: center;
  gap: 8px;
  border: 0;
  border-radius: 6px;
  padding: 6px 8px;
  background: #ffffff0c;
  color: #e9e9ed;
  cursor: pointer;
  font-size: 12px;
}
.player-header button > span {
  font-size: 23px;
  line-height: 1;
}
.player-header > div {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}
.player-header strong {
  font-size: 13px;
  font-weight: 500;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.player-header small {
  color: #88888f;
  font-size: 12px;
}
.player-quality {
  font-size: 12px;
  color: #a4a4aa;
  border: 1px solid #ffffff30;
  padding: 2px 5px;
  border-radius: 3px;
}
.player-screen {
  position: relative;
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  min-height: 0;
  background: #000;
}
.player-screen video {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
  min-height: 0;
}
.player-loading {
  position: absolute;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 20px;
  border-radius: 20px;
  background: #000b;
  pointer-events: none;
  color: #ccc;
  font-size: 12px;
}
.player-loading span {
  width: 16px;
  height: 16px;
  border: 2px solid #ffffff40;
  border-top-color: #fff;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}
.player-error {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 18px;
  padding: 30px;
  text-align: center;
  background: #101012ed;
  font-size: 12px;
  color: #b9b9c0;
}
.player-error button {
  padding: 8px 18px;
  border: 0;
  border-radius: 7px;
  background: #f5f5f7;
  color: #111;
  cursor: pointer;
  font-size: 12px;
}
.player-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding: 13px 22px;
  color: #77777f;
  font-size: 12px;
}
.player-footer a {
  color: #a4a4ab;
  text-decoration: none;
}
.player-hint {
  padding: 10px;
  text-align: center;
  color: #aaa;
  font-size: 12px;
}
button:focus-visible,
a:focus-visible,
video:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 3px;
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
@media (prefers-reduced-motion: reduce) {
  .player-loading span {
    animation: none;
  }
}

.player-header {
  flex-wrap: wrap;
  padding: 12px 16px;
}
.player-header button {
  min-height: 40px;
  padding: 8px 12px;
}
.player-header strong {
  font-size: 14px;
}
.player-error p {
  max-width: 440px;
  line-height: 1.8;
  overflow-wrap: anywhere;
}
.player-error button {
  min-height: 40px;
  padding-inline: 20px;
}
.player-footer {
  padding: 14px 16px;
  line-height: 1.8;
}
</style>
<style scoped>
.tv-player {
  color: var(--app-text);
  background: var(--app-surface-soft);
}
.player-header button {
  color: var(--app-text);
  background: var(--app-input-bg);
}
.player-header small,
.player-quality,
.player-footer,
.player-footer a,
.player-hint {
  color: var(--app-text-secondary);
}
.player-quality {
  border-color: var(--app-border);
}
.player-screen {
  color-scheme: dark;
  color: #f5f5f7;
}
.player-error {
  color: #d0d0d8;
}
.player-header button:focus-visible,
.player-footer a:focus-visible {
  outline-color: var(--app-accent);
}
</style>

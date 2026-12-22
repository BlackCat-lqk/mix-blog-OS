<script setup lang="ts">
import { computed, nextTick, onUnmounted, ref } from 'vue'
import type { AppWindowProps, TVMovie, TVProgress, TVSavedState } from '@/tsInterface/index'
import OsWindow from '@/components/OsWindow/index.vue'
import TVPoster from './TVPoster.vue'
import TVPlayer from './TVPlayer.vue'
import { sampleMovies } from './data'
import { formatTime, loadTVState, localMovie, progressPercent, saveTVState } from './library'

const props = withDefaults(defineProps<AppWindowProps>(), { title: 'TV', visible: true })
const minimized = defineModel<boolean>('minimized', { default: false })
const emit = defineEmits<{ activate: []; close: [] }>()
const loaded = loadTVState()
const saved = ref<TVSavedState>(loaded.state)
const error = ref(loaded.error)
const localMovies = ref<TVMovie[]>([])
const section = ref('home')
const query = ref('')
const genre = ref('全部')
const featuredIndex = ref(0)
const playerMovie = ref<TVMovie>()
const input = ref<HTMLInputElement>()
const heading = ref<HTMLElement>()
const notice = ref('')
const allMovies = computed(() => [...sampleMovies, ...localMovies.value])
const featured = computed(() => sampleMovies[featuredIndex.value % sampleMovies.length]!)
const title = computed(() =>
  query.value.trim()
    ? '搜索结果'
    : section.value === 'watchlist'
      ? '待看清单'
      : section.value === 'library'
        ? '我的资料库'
        : '首页',
)
const isHome = computed(() => section.value === 'home' && !query.value.trim())
const displayed = computed(() => {
  const keyword = query.value.trim().toLocaleLowerCase()
  return allMovies.value.filter(
    (movie) =>
      (section.value !== 'library' || movie.source === 'local') &&
      (section.value !== 'watchlist' || saved.value.watchlist.includes(movie.id)) &&
      (genre.value === '全部' || movie.genre === genre.value) &&
      (!keyword ||
        `${movie.title} ${movie.originalTitle} ${movie.genre}`
          .toLocaleLowerCase()
          .includes(keyword)),
  )
})
const continuing = computed(() =>
  allMovies.value
    .filter((movie) => {
      const progress = saved.value.progress[movie.id]
      return progress && !progress.completed && progress.time >= 1
    })
    .sort((a, b) => saved.value.progress[b.id]!.updatedAt - saved.value.progress[a.id]!.updatedAt),
)
const watchlistCount = computed(
  () => allMovies.value.filter((movie) => saved.value.watchlist.includes(movie.id)).length,
)

function persist(next: TVSavedState) {
  saved.value = next
  try {
    saveTVState(next)
    error.value = ''
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : '观看记录保存失败'
  }
}
function toggleWatchlist(movie: TVMovie) {
  const exists = saved.value.watchlist.includes(movie.id)
  persist({
    ...saved.value,
    watchlist: exists
      ? saved.value.watchlist.filter((id) => id !== movie.id)
      : [...saved.value.watchlist, movie.id],
  })
}
function recordProgress(progress: TVProgress, id: string) {
  persist({ ...saved.value, progress: { ...saved.value.progress, [id]: progress } })
}
function playMovie(movie: TVMovie) {
  playerMovie.value = movie
  notice.value = ''
}
async function closePlayer() {
  playerMovie.value = undefined
  await nextTick()
  heading.value?.focus({ preventScroll: true })
}
function navigate(value: string) {
  section.value = value
  query.value = ''
  genre.value = '全部'
  notice.value = ''
}
function importVideos(event: Event) {
  const target = event.target as HTMLInputElement
  const files = Array.from(target.files ?? [])
  target.value = ''
  if (!files.length) return
  const failures: string[] = []
  let added = 0
  for (const file of files) {
    try {
      const movie = localMovie(file)
      if (localMovies.value.some((item) => item.id === movie.id)) {
        URL.revokeObjectURL(movie.url)
        continue
      }
      localMovies.value.push(movie)
      added++
    } catch (cause) {
      failures.push(
        cause instanceof Error ? `${file.name}：${cause.message}` : `${file.name}：无法打开`,
      )
    }
  }
  if (added) {
    navigate('library')
    notice.value = `已添加 ${added} 个本地视频。本地文件在关闭应用后需重新选择。`
  }
  error.value = failures.join('；')
}
onUnmounted(() => localMovies.value.forEach((movie) => URL.revokeObjectURL(movie.url)))
</script>

<template>
  <OsWindow
    v-model:minimized="minimized"
    class="tv-window"
    :title="props.title"
    :icon="icon"
    :minimize-target="minimizeTarget"
    :visible="visible"
    @activate="emit('activate')"
    @close="emit('close')"
  >
    <div class="tv-app">
      <div v-if="error" class="tv-alert" role="alert">
        <span>{{ error }}</span
        ><button type="button" aria-label="关闭提示" @click="error = ''">×</button>
      </div>
      <TVPlayer
        v-if="playerMovie"
        :key="playerMovie.id"
        :movie="playerMovie"
        :progress="saved.progress[playerMovie.id]"
        :suspended="minimized || !visible"
        @close="closePlayer"
        @progress="recordProgress"
      />
      <div v-else class="tv-layout">
        <aside class="tv-sidebar" aria-label="TV 导航">
          <div class="tv-brand">
            <svg
              viewBox="0 0 42 32"
              fill="none"
              stroke="currentColor"
              stroke-width="1.7"
              aria-hidden="true"
            >
              <rect x="2" y="3" width="38" height="25" rx="5" />
              <path d="M15 31h12" /></svg
            ><span>tv</span>
          </div>
          <label class="tv-search"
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
              v-model="query"
              type="search"
              placeholder="搜索"
              aria-label="搜索影片"
              autocomplete="off"
          /></label>
          <nav class="tv-nav" aria-label="影片分类">
            <button
              type="button"
              :class="{ selected: section === 'home' }"
              :aria-current="section === 'home' ? 'page' : undefined"
              @click="navigate('home')"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.6"
                aria-hidden="true"
              >
                <path d="m3 11 9-8 9 8v10h-6v-7H9v7H3Z" /></svg
              ><span>首页</span>
            </button>
            <button
              type="button"
              :class="{ selected: section === 'watchlist' }"
              :aria-current="section === 'watchlist' ? 'page' : undefined"
              @click="navigate('watchlist')"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.6"
                aria-hidden="true"
              >
                <path d="M6 3h12v18l-6-4-6 4Z" /></svg
              ><span>待看清单</span><small>{{ watchlistCount }}</small>
            </button>
            <p class="nav-label">资料库</p>
            <button
              type="button"
              :class="{ selected: section === 'library' }"
              :aria-current="section === 'library' ? 'page' : undefined"
              @click="navigate('library')"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.6"
                aria-hidden="true"
              >
                <rect x="3" y="5" width="18" height="15" rx="2" />
                <path d="m10 9 6 3.5-6 3.5ZM7 2h10" /></svg
              ><span>我的视频</span><small>{{ localMovies.length }}</small>
            </button>
          </nav>
          <div class="sidebar-bottom">
            <div class="profile-icon">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"
                aria-hidden="true"
              >
                <circle cx="12" cy="8" r="3" />
                <path d="M5 21v-3a7 7 0 0 1 14 0v3" />
              </svg>
            </div>
            <div><strong>私人影院</strong><small>好故事，随时开场</small></div>
          </div>
        </aside>

        <main class="tv-main">
          <div v-reveal="section" class="tv-scroll">
            <header class="tv-header">
              <h1 ref="heading" tabindex="-1">{{ title }}</h1>
              <button class="open-local" type="button" @click="input?.click()">
                <span aria-hidden="true">＋</span>打开视频
              </button>
            </header>
            <p v-if="notice" class="tv-notice" role="status">{{ notice }}</p>

            <section v-if="isHome" class="tv-hero" aria-label="精选预告片">
              <TVPoster :key="featured.id" class="hero-backdrop" :movie="featured" eager />
              <div class="hero-shade"></div>
              <div class="hero-topline">
                <span class="originals-mark">tv <span>精选</span></span
                ><span class="hero-edition">BLENDER OPEN MOVIE</span>
              </div>
              <div v-reveal="featured.id" class="hero-content">
                <p class="hero-eyebrow">开放电影 · 官方预告片</p>
                <h2 :class="{ 'hero-title--long': featured.originalTitle.length > 12 }">
                  {{ featured.originalTitle }}
                </h2>
                <p class="hero-tagline">{{ featured.tagline }}</p>
                <div class="hero-meta">
                  <span>{{ featured.year }}</span><span>{{ featured.genre }}</span
                  ><span class="quality-badge">预告片</span>
                </div>
                <div class="hero-actions">
                  <button class="play-button" type="button" @click="playMovie(featured)">
                    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                      <path d="m4 2 10 6-10 6Z" /></svg
                    >{{
                      saved.progress[featured.id] && !saved.progress[featured.id]?.completed
                        ? '继续观看'
                        : '播放预告片'
                    }}</button
                  ><button
                    class="hero-watchlist"
                    type="button"
                    :aria-label="
                      saved.watchlist.includes(featured.id)
                        ? '将精选影片移出待看'
                        : '将精选影片加入待看'
                    "
                    :aria-pressed="saved.watchlist.includes(featured.id)"
                    @click="toggleWatchlist(featured)"
                  >
                    {{ saved.watchlist.includes(featured.id) ? '✓' : '＋' }}
                  </button>
                </div>
              </div>
              <div class="hero-pagination" role="group" aria-label="切换精选影片">
                <button
                  v-for="(movie, index) in sampleMovies"
                  :key="movie.id"
                  type="button"
                  :class="{ active: featuredIndex === index }"
                  :aria-label="`精选：${movie.title}`"
                  :aria-pressed="featuredIndex === index"
                  @click="featuredIndex = index"
                ></button>
              </div>
            </section>

            <section
              v-if="isHome && continuing.length"
              class="tv-row continue-row"
              aria-label="继续观看"
            >
              <div class="row-heading">
                <h2>继续观看</h2>
                <span>精彩，从上次停下的地方继续。</span>
              </div>
              <div class="continue-list">
                <button
                  v-for="movie in continuing"
                  :key="movie.id"
                  type="button"
                  class="continue-card"
                  :aria-label="`继续观看《${movie.title}》`"
                  @click="playMovie(movie)"
                >
                  <div class="continue-poster">
                    <TVPoster :movie="movie" /><span class="continue-play" aria-hidden="true"
                      >▶</span
                    ><span class="progress-track"
                      ><i :style="{ width: `${progressPercent(saved.progress[movie.id])}%` }"></i
                    ></span>
                  </div>
                  <span class="continue-title">{{ movie.title }}</span
                  ><small
                    >已观看 {{ formatTime(saved.progress[movie.id]?.time) }} /
                    {{ formatTime(saved.progress[movie.id]?.duration) }}</small
                  >
                </button>
              </div>
            </section>

            <section class="tv-row" aria-label="影片列表">
              <div class="row-heading">
                <div>
                  <h2>
                    {{
                      isHome
                        ? '值得一看的开放电影'
                        : section === 'library'
                          ? '我的视频'
                          : query.trim()
                            ? `“${query.trim()}”`
                            : '留给下次的精彩'
                    }}
                  </h2>
                  <p>
                    {{ isHome ? '从一支预告片，走进另一个世界。' : `${displayed.length} 部影片` }}
                  </p>
                </div>
                <label v-if="section !== 'library'" class="genre-filter"
                  ><span class="sr-only">影片类型</span
                  ><select v-model="genre" aria-label="影片类型">
                    <option>全部</option>
                    <option>奇幻冒险</option>
                    <option>动画喜剧</option>
                    <option v-if="localMovies.length">本地视频</option>
                  </select></label
                >
              </div>
              <div
                v-if="displayed.length"
                v-reveal="`${section}:${query}:${genre}`"
                class="movie-grid"
              >
                <article v-for="movie in displayed" :key="movie.id" class="movie-card">
                  <button
                    type="button"
                    class="poster-button"
                    :aria-label="`播放《${movie.title}》`"
                    @click="playMovie(movie)"
                  >
                    <TVPoster :movie="movie" /><span class="poster-play" aria-hidden="true">▶</span
                    ><span class="card-edition">{{
                      movie.source === 'sample' ? '官方预告片' : '本地视频'
                    }}</span>
                  </button>
                  <div class="movie-card-info">
                    <div>
                      <button type="button" class="movie-title" @click="playMovie(movie)">
                        {{ movie.title }}
                      </button>
                      <p>
                        {{ movie.genre }}<template v-if="movie.year"> · {{ movie.year }}</template
                        ><span v-if="saved.progress[movie.id]?.completed"> · 已看完</span>
                      </p>
                    </div>
                    <button
                      type="button"
                      class="card-watchlist"
                      :aria-label="`${saved.watchlist.includes(movie.id) ? '移出待看' : '加入待看'}《${movie.title}》`"
                      :aria-pressed="saved.watchlist.includes(movie.id)"
                      @click="toggleWatchlist(movie)"
                    >
                      {{ saved.watchlist.includes(movie.id) ? '✓' : '＋' }}
                    </button>
                  </div>
                </article>
              </div>
              <div v-else class="tv-empty" role="status">
                <svg
                  viewBox="0 0 48 48"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.2"
                  aria-hidden="true"
                >
                  <rect x="5" y="9" width="38" height="28" rx="5" />
                  <path d="m20 17 12 6-12 6ZM16 42h16" />
                </svg>
                <h3>
                  {{
                    query.trim() || genre !== '全部'
                      ? '没有找到相关影片'
                      : section === 'watchlist'
                        ? '下一部精彩，留在这里'
                        : '把你的收藏，搬上大银幕'
                  }}
                </h3>
                <p>
                  {{
                    query.trim() || genre !== '全部'
                      ? '试试其他影片名称或类型。'
                      : section === 'watchlist'
                        ? '点击影片旁的加号，加入你的待看清单。'
                        : '打开本地视频，开始你的私人放映。'
                  }}
                </p>
                <button v-if="section === 'library'" type="button" @click="input?.click()">
                  选择本地视频</button
                ><button
                  v-else-if="!query.trim() && genre === '全部'"
                  type="button"
                  @click="navigate('home')"
                >
                  发现影片 →
                </button>
              </div>
            </section>

            <section v-if="isHome" class="cinema-banner">
              <div class="cinema-icon">
                <svg
                  viewBox="0 0 40 32"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.3"
                  aria-hidden="true"
                >
                  <rect x="2" y="2" width="36" height="25" rx="4" />
                  <path d="m17 9 9 5-9 5ZM13 31h14" />
                </svg>
              </div>
              <div>
                <h2>你的收藏，你的影院。</h2>
                <p>打开本地视频，让每一块屏幕都有好故事。</p>
              </div>
              <button type="button" @click="input?.click()">
                打开视频 <span aria-hidden="true">↗</span>
              </button>
            </section>
            <footer class="tv-footer">
              <span class="footer-logo">tv</span>
              <p>示例内容为 Blender 开放电影官方预告片，视频与海报由 W3C 媒体站点提供。</p>
              <div>
                <a href="https://durian.blender.org/" target="_blank" rel="noopener noreferrer"
                  >Sintel</a
                ><span>·</span
                ><a href="https://peach.blender.org/" target="_blank" rel="noopener noreferrer"
                  >Big Buck Bunny</a
                >
              </div>
              <small>本地视频不上传 · 待看清单与观看进度保存在当前浏览器</small>
            </footer>
          </div>
        </main>
      </div>
      <input
        ref="input"
        class="sr-only"
        type="file"
        accept=".mp4,.m4v,.webm,.ogv,.ogg,.mov,video/*"
        multiple
        tabindex="-1"
        aria-label="选择本地视频"
        @change="importVideos"
      />
    </div>
  </OsWindow>
</template>

<style scoped lang="scss">
.tv-window {
  background: #19191c;
  :deep(.os-window__titlebar) {
    color: #e7e7ec;
    background: #19191c;
  }
  :deep(.os-window__btn img) {
    filter: brightness(0) invert(1);
  }
  :deep(.os-window__body) {
    padding: 0;
    gap: 0;
  }
  :deep(.os-window__content) {
    border-radius: 0;
    background: transparent;
  }
  :deep(.os-window__content)::before,
  :deep(.os-window__content)::after {
    display: none;
  }
}
.tv-app {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  color: #f5f5f7;
  background: #101012;
  font-family:
    -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif;
  container: tv / inline-size;
}
.tv-layout {
  display: flex;
  flex: 1;
  min-height: 0;
}
button {
  color: inherit;
  font: inherit;
  cursor: pointer;
}
button:focus-visible,
a:focus-visible,
select:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 3px;
}
button:disabled {
  cursor: default;
  opacity: 0.5;
}
.tv-sidebar {
  display: flex;
  flex-direction: column;
  flex: 0 0 174px;
  min-width: 0;
  padding: 20px 12px 16px;
  border-right: 1px solid #ffffff06;
  background: #1b1b1e;
  overflow-y: auto;
  scrollbar-width: thin;
}
.tv-brand {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 0 10px;
  margin-bottom: 27px;
}
.tv-brand svg {
  width: 31px;
  height: 26px;
}
.tv-brand > span {
  font-size: 38px;
  font-weight: 600;
  line-height: 1;
  letter-spacing: -3px;
}
.tv-search {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px;
  border: 1px solid #ffffff09;
  border-radius: 7px;
  background: #ffffff05;
}
.tv-search svg {
  flex-shrink: 0;
  width: 14px;
  height: 14px;
  color: #89898f;
}
.tv-search input {
  width: 100%;
  min-width: 0;
  padding: 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: #eee;
  font-size: 12px;
  color-scheme: dark;
}
.tv-search input::placeholder {
  color: #86868e;
}
.tv-search:focus-within {
  outline: 2px solid #9d9da8;
  outline-offset: 2px;
}
.tv-nav {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-top: 18px;
}
.tv-nav button {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 10px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: #b6b6bd;
  font-size: 12px;
  text-align: left;
}
.tv-nav button svg {
  width: 17px;
  height: 17px;
  flex-shrink: 0;
  color: #a0a0aa;
}
.tv-nav button small {
  margin-left: auto;
  color: #85858d;
  font-size: 12px;
}
.tv-nav button:hover {
  background: #ffffff06;
}
.tv-nav button.selected {
  color: #fff;
  background: #ffffff12;
}
.tv-nav button.selected svg {
  color: #fff;
}
.nav-label {
  padding: 24px 10px 7px;
  color: #6d6d76;
  font-size: 12px;
  font-weight: 500;
}
.sidebar-bottom {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 28px 6px 0;
  margin-top: auto;
}
.profile-icon {
  display: grid;
  place-items: center;
  width: 29px;
  height: 29px;
  border: 1px solid #ffffff14;
  border-radius: 50%;
  background: #ffffff05;
  color: #83838c;
}
.profile-icon svg {
  width: 20px;
  height: 20px;
}
.sidebar-bottom strong {
  font-size: 12px;
  font-weight: 500;
  color: #aeafb6;
}
.sidebar-bottom small {
  display: block;
  margin-top: 3px;
  font-size: 12px;
  color: #66666f;
}
.tv-main {
  flex: 1;
  min-width: 0;
  min-height: 0;
  container: tv-main / inline-size;
}
.tv-scroll {
  height: 100%;
  overflow-y: auto;
  padding: 19px 24px 18px;
  scrollbar-width: thin;
  scrollbar-color: #ffffff2b transparent;
}
.tv-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 19px;
}
.tv-header h1 {
  font-size: 24px;
  font-weight: 650;
  letter-spacing: -0.6px;
}
.open-local {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 7px 11px;
  border: 1px solid #ffffff16;
  border-radius: 18px;
  background: #ffffff04;
  color: #c9c9d0;
  font-size: 12px;
}
.open-local > span {
  font-size: 15px;
  line-height: 1;
}
.open-local:hover {
  background: #ffffff12;
}
.tv-hero {
  position: relative;
  min-height: 290px;
  aspect-ratio: 2.25;
  overflow: hidden;
  border-radius: 11px;
  background: #242d30;
  isolation: isolate;
}
.hero-backdrop {
  position: absolute;
  inset: 0;
  height: 100%;
  aspect-ratio: auto;
}
.hero-backdrop :deep(img) {
  object-position: 60% 42%;
}
.hero-backdrop :deep(.poster-label) {
  display: none;
}
.hero-shade {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(90deg, #050809d9, #0508094d 65%, #05080910),
    linear-gradient(0deg, #050809e0, transparent 70%);
}
.hero-topline {
  position: absolute;
  inset: 18px 22px auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.originals-mark {
  font-size: 26px;
  font-weight: 600;
  letter-spacing: -1.5px;
}
.originals-mark > span {
  padding-left: 5px;
  font-size: 12px;
  font-weight: 500;
  letter-spacing: 3px;
}
.hero-edition {
  color: #ffffffa3;
  font-size: 12px;
  letter-spacing: 2px;
  text-shadow: 0 1px 8px #000;
}
.hero-content {
  position: absolute;
  z-index: 1;
  bottom: 28px;
  left: 26px;
  max-width: calc(100% - 45px);
}
.hero-eyebrow {
  font-size: 12px;
  letter-spacing: 2px;
  color: #d2d4d5;
}
.hero-content h2 {
  margin-top: 7px;
  font-family: Georgia, 'Times New Roman', serif;
  font-size: clamp(38px, 8.5cqw, 92px);
  font-weight: 400;
  line-height: 1.1;
  letter-spacing: 0.16em;
  text-shadow: 0 2px 20px #0005;
}
.hero-content h2.hero-title--long {
  font-size: clamp(25px, 5cqw, 55px);
  letter-spacing: 0.04em;
}
.hero-tagline {
  margin-top: 9px;
  font-size: 12px;
  font-weight: 400;
  letter-spacing: 1px;
  color: #e4e4e7;
}
.hero-meta {
  display: flex;
  align-items: center;
  gap: 9px;
  margin-top: 10px;
  color: #a2a7ab;
  font-size: 12px;
}
.quality-badge {
  padding: 1px 4px;
  border: 1px solid #ffffff3b;
  border-radius: 3px;
  font-size: 12px;
}
.hero-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 17px;
}
.play-button {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 114px;
  justify-content: center;
  padding: 10px 15px;
  border: 0;
  border-radius: 7px;
  color: #151517;
  background: #f5f5f7;
  font-size: 12px;
  font-weight: 600;
}
.play-button svg {
  width: 12px;
  height: 12px;
}
.play-button:hover {
  background: #dcdce0;
}
.hero-watchlist {
  display: grid;
  place-items: center;
  width: 35px;
  height: 35px;
  border: 1px solid #ffffff14;
  border-radius: 50%;
  background: #ffffff26;
  color: #fff;
  font-size: 22px;
  backdrop-filter: blur(6px);
}
.hero-watchlist[aria-pressed='true'] {
  font-size: 15px;
  background: #ffffff35;
}
.hero-pagination {
  display: flex;
  align-items: center;
  gap: 6px;
  position: absolute;
  right: 20px;
  bottom: 18px;
  z-index: 2;
}
.hero-pagination button {
  width: 6px;
  height: 6px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: #ffffff50;
}
.hero-pagination button.active {
  width: 17px;
  border-radius: 5px;
  background: #f5f5f7;
}
.tv-row {
  margin-top: 24px;
}
.row-heading {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
}
.row-heading h2 {
  font-size: 17px;
  font-weight: 600;
  letter-spacing: -0.3px;
}
.row-heading p {
  margin-top: 5px;
  color: #74747e;
  font-size: 12px;
}
.row-heading > span {
  color: #777780;
  font-size: 12px;
}
.genre-filter select {
  max-width: 105px;
  padding: 4px 6px;
  border: 1px solid #ffffff0e;
  border-radius: 6px;
  color: #9898a2;
  background: #19191d;
  font-size: 12px;
  cursor: pointer;
}
.movie-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px 16px;
}
.movie-card {
  min-width: 0;
}
.poster-button {
  display: block;
  position: relative;
  width: 100%;
  padding: 0;
  border: 0;
  border-radius: 8px;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  background: #202024;
  transition: transform 0.18s;
}
.poster-button:hover {
  transform: scale(1.015);
}
.poster-button::after {
  content: '';
  position: absolute;
  inset: 50% 0 0;
  background: linear-gradient(0deg, #0008, transparent);
  pointer-events: none;
}
.poster-play {
  position: absolute;
  z-index: 1;
  top: calc(50% - 19px);
  left: calc(50% - 19px);
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  padding-left: 3px;
  border: 1px solid #ffffff50;
  border-radius: 50%;
  color: #fff;
  background: #0005;
  opacity: 0;
  transition: opacity 0.18s;
  font-size: 12px;
}
.poster-button:hover .poster-play,
.poster-button:focus-visible .poster-play {
  opacity: 1;
}
.card-edition {
  position: absolute;
  z-index: 1;
  bottom: 10px;
  left: 12px;
  font-size: 12px;
  color: #e3e3e9;
}
.movie-card-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  margin-top: 9px;
}
.movie-card-info > div {
  min-width: 0;
}
.movie-title {
  display: block;
  max-width: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  font-size: 12px;
  font-weight: 500;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  text-align: left;
}
.movie-card-info p {
  margin-top: 5px;
  color: #74747d;
  font-size: 12px;
}
.card-watchlist {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 25px;
  height: 25px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: #ffffff07;
  color: #a4a4ae;
  font-size: 19px;
}
.card-watchlist[aria-pressed='true'] {
  color: #eee;
  font-size: 13px;
}
.card-watchlist:hover {
  background: #ffffff18;
}
.continue-list {
  display: flex;
  gap: 14px;
  overflow-x: auto;
  padding: 2px 2px 10px;
  scrollbar-width: thin;
  scrollbar-color: #ffffff2b transparent;
}
.continue-card {
  flex: 0 0 210px;
  min-width: 0;
  padding: 0;
  border: 0;
  border-radius: 7px;
  background: transparent;
  text-align: left;
}
.continue-poster {
  position: relative;
  height: 118px;
  overflow: hidden;
  border-radius: 7px;
}
.continue-play {
  display: grid;
  place-items: center;
  position: absolute;
  left: 10px;
  bottom: 12px;
  width: 25px;
  height: 25px;
  padding-left: 2px;
  border-radius: 50%;
  background: #ffffffed;
  color: #111;
  font-size: 12px;
}
.progress-track {
  position: absolute;
  inset: auto 0 0;
  height: 3px;
  background: #ffffff35;
}
.progress-track i {
  display: block;
  height: 100%;
  background: #f5f5f7;
}
.continue-title {
  display: block;
  padding: 9px 0 4px;
  font-size: 12px;
}
.continue-card > small {
  color: #797982;
  font-size: 12px;
}
.cinema-banner {
  display: flex;
  align-items: center;
  gap: 18px;
  padding: 23px;
  margin-top: 30px;
  border: 1px solid #ffffff08;
  border-radius: 10px;
  background: linear-gradient(110deg, #1a1b20, #16161a);
}
.cinema-icon {
  color: #8e929c;
}
.cinema-icon svg {
  width: 39px;
  height: 34px;
}
.cinema-banner > div:nth-child(2) {
  flex: 1;
}
.cinema-banner h2 {
  font-size: 15px;
  font-weight: 500;
  letter-spacing: 0.5px;
}
.cinema-banner p {
  margin-top: 6px;
  color: #70707b;
  font-size: 12px;
}
.cinema-banner button {
  flex-shrink: 0;
  padding: 8px 12px;
  border: 1px solid #ffffff10;
  border-radius: 6px;
  color: #b5b5be;
  background: #ffffff05;
  font-size: 12px;
}
.cinema-banner button span {
  padding-left: 10px;
}
.tv-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 50px 18px;
  text-align: center;
}
.tv-empty > svg {
  width: 55px;
  height: 55px;
  color: #62626d;
}
.tv-empty h3 {
  margin-top: 21px;
  font-size: 20px;
  font-weight: 500;
}
.tv-empty p {
  margin-top: 12px;
  font-size: 12px;
  color: #85858e;
}
.tv-empty button {
  margin-top: 24px;
  padding: 10px 18px;
  border: 0;
  border-radius: 7px;
  background: #f5f5f7;
  color: #151517;
  font-size: 12px;
}
.tv-footer {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  margin-top: 30px;
  padding: 22px 12px 8px;
  border-top: 1px solid #ffffff08;
  text-align: center;
  color: #606069;
}
.footer-logo {
  color: #83838c;
  font-size: 26px;
  font-weight: 600;
  letter-spacing: -1.5px;
}
.tv-footer p,
.tv-footer small {
  font-size: 12px;
  line-height: 1.8;
}
.tv-footer > div {
  display: flex;
  gap: 10px;
  font-size: 12px;
}
.tv-footer a {
  color: #85858d;
  text-decoration: none;
}
.tv-footer a:hover {
  text-decoration: underline;
}
.tv-alert {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 9px 16px;
  flex-shrink: 0;
  color: #e5c09c;
  background: #3b2c24;
  font-size: 12px;
}
.tv-alert > span {
  flex: 1;
}
.tv-alert button {
  padding: 0 4px;
  border: 0;
  background: transparent;
  font-size: 19px;
}
.tv-notice {
  margin-bottom: 16px;
  font-size: 12px;
  color: #a6b9a6;
  line-height: 1.8;
}
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
@container tv-main (min-width: 1000px) {
  .tv-scroll {
    padding: 24px max(36px, calc((100% - 1200px) / 2));
  }
  .tv-hero {
    aspect-ratio: 2.5;
  }
  .hero-content {
    left: 40px;
    bottom: 40px;
  }
  .hero-topline {
    inset: 24px 34px auto;
  }
  .hero-tagline {
    font-size: 14px;
  }
  .hero-eyebrow {
    font-size: 12px;
  }
  .hero-meta {
    font-size: 12px;
    margin-top: 15px;
  }
  .hero-actions {
    margin-top: 24px;
  }
  .play-button {
    padding: 12px 20px;
    font-size: 12px;
  }
  .hero-watchlist {
    width: 40px;
    height: 40px;
  }
  .movie-grid {
    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  }
  .tv-row {
    margin-top: 28px;
  }
}
@container tv (max-width: 600px) {
  .tv-layout {
    flex-direction: column;
  }
  .tv-sidebar {
    display: flex;
    flex: 0 0 auto;
    flex-direction: row;
    align-items: center;
    flex-wrap: wrap;
    gap: 12px;
    padding: 12px 14px 0;
    border-right: 0;
    border-bottom: 1px solid #ffffff08;
    overflow: visible;
  }
  .tv-brand {
    margin: 0;
    padding: 0;
  }
  .tv-brand > span {
    font-size: 29px;
  }
  .tv-brand svg {
    width: 25px;
    height: 21px;
  }
  .tv-search {
    flex: 1;
  }
  .tv-nav {
    flex: 1 0 100%;
    flex-direction: row;
    gap: 6px;
    margin-top: 0;
    padding-bottom: 9px;
  }
  .tv-nav button {
    flex: 1;
    justify-content: center;
    gap: 6px;
    padding: 8px;
    font-size: 12px;
    white-space: nowrap;
  }
  .tv-nav button svg {
    width: 15px;
    height: 15px;
  }
  .tv-nav small,
  .nav-label,
  .sidebar-bottom {
    display: none;
  }
}
@container tv-main (max-width: 440px) {
  .tv-scroll {
    padding: 16px;
  }
  .tv-header {
    margin-bottom: 15px;
  }
  .tv-header h1 {
    font-size: 23px;
  }
  .tv-hero {
    min-height: 330px;
    aspect-ratio: auto;
  }
  .hero-backdrop :deep(img) {
    object-position: 65% center;
  }
  .hero-shade {
    background: linear-gradient(0deg, #050809f5 5%, #0508095c 80%);
  }
  .hero-content {
    left: 20px;
    bottom: 30px;
  }
  .hero-content h2 {
    font-size: 43px;
  }
  .hero-content h2.hero-title--long {
    font-size: 27px;
    max-width: 220px;
  }
  .hero-topline {
    inset: 15px 18px auto;
  }
  .hero-edition {
    display: none;
  }
  .hero-tagline {
    font-size: 12px;
  }
  .row-heading h2 {
    font-size: 16px;
  }
  .row-heading > span {
    display: none;
  }
  .movie-grid {
    grid-template-columns: 1fr;
    gap: 22px;
  }
  .cinema-banner {
    gap: 10px;
    padding: 18px 14px;
    flex-wrap: wrap;
  }
  .cinema-icon svg {
    width: 29px;
    height: 25px;
  }
  .cinema-banner h2 {
    font-size: 13px;
  }
  .cinema-banner button {
    margin-left: 39px;
  }
  .tv-footer {
    padding-inline: 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .poster-button,
  .poster-play {
    transition: none;
  }
}

.tv-search {
  min-height: 40px;
}
.tv-search input {
  font-size: 14px;
}
.tv-nav button {
  min-height: 40px;
  font-size: 13px;
}
.tv-header {
  flex-wrap: wrap;
}
.tv-header h1 {
  font-size: 28px;
}
.open-local {
  min-height: 40px;
  border-radius: 10px;
  padding: 9px 14px;
  font-size: 13px;
}
.hero-watchlist {
  width: 44px;
  height: 44px;
}
.play-button {
  min-height: 44px;
  font-size: 14px;
}
.hero-pagination {
  gap: 0;
  bottom: 10px;
}
.hero-pagination button,
.hero-pagination button.active {
  position: relative;
  width: 28px;
  height: 28px;
  background: transparent;
}
.hero-pagination button::after {
  content: '';
  position: absolute;
  top: 11px;
  left: 11px;
  width: 6px;
  height: 6px;
  border-radius: 6px;
  background: #ffffff80;
}
.hero-pagination button.active::after {
  left: 5px;
  width: 18px;
  background: white;
}
.row-heading {
  flex-wrap: wrap;
}
.row-heading h2 {
  font-size: 20px;
}
.genre-filter select {
  max-width: 150px;
  min-height: 36px;
}
.movie-title {
  font-size: 14px;
  line-height: 1.6;
}
.card-watchlist {
  width: 36px;
  height: 36px;
}
.tv-hero,
.poster-button,
.cinema-banner {
  border-radius: 14px;
}
.tv-empty p {
  max-width: 360px;
  line-height: 1.8;
}
@container tv-main (max-width: 380px) {
  .hero-content {
    left: 18px;
    right: 18px;
    max-width: none;
  }
  .hero-content h2 {
    font-size: 36px;
  }
  .hero-meta {
    flex-wrap: wrap;
    gap: 6px;
  }
  .cinema-banner button {
    margin-left: 0;
    min-height: 40px;
  }
}
</style>
<style scoped lang="scss" src="./theme.scss"></style>

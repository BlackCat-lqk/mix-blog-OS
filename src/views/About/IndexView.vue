<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import type { AppWindowProps } from '@/tsInterface/index'
import OsWindow from '@/components/OsWindow/index.vue'
import { useAboutPage } from './useAboutPage'
import { aboutStats } from './content'

const props = withDefaults(defineProps<AppWindowProps>(), { title: '关于', visible: true })
const minimized = defineModel<boolean>('minimized', { default: false })
const emit = defineEmits<{ activate: []; close: [] }>()
const { document: page, loading, error, load } = useAboutPage()
const content = computed(() => page.value?.content)
const now = ref(new Date())
const stats = computed(() =>
  content.value ? aboutStats(content.value, now.value) : { days: 0, progress: 0 },
)
const failed = ref<Record<string, boolean>>({})
watch(page, () => {
  failed.value = {}
})
let timer: ReturnType<typeof setInterval> | undefined
onMounted(() => {
  timer = setInterval(() => {
    now.value = new Date()
  }, 60_000)
})
onUnmounted(() => clearInterval(timer))
const displayDate = (value: string) => value.slice(0, 10).replaceAll('-', '.')
</script>

<template>
  <OsWindow
    class="about-window"
    v-model:minimized="minimized"
    :title="props.title"
    :icon="props.icon"
    :minimize-target="props.minimizeTarget"
    :visible="props.visible"
    @activate="emit('activate')"
    @close="emit('close')"
  >
    <div class="about-view">
      <div class="about-scroll">
        <div v-if="!content && loading" class="about-loading" role="status">
          <AppSkeleton /><span class="sr-only">正在加载关于页面</span>
        </div>
        <div v-if="error" class="about-error" role="alert">
          <div>
            <strong>关于页面暂时无法更新</strong>
            <p>{{ error }}</p>
          </div>
          <button type="button" :disabled="loading" @click="load">重新加载</button>
        </div>
        <article v-if="content" class="about-page">
          <header class="about-topline">
            <span>{{ content.intro.eyebrow }}</span>
            <div>
              <span class="about-site-name">{{ content.site.name }}</span
              ><button
                class="about-refresh"
                type="button"
                :disabled="loading"
                :aria-label="loading ? '正在刷新关于页面' : '刷新关于页面'"
                @click="load"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.6"
                  aria-hidden="true"
                >
                  <path d="M20 7v5h-5M4 17v-5h5" />
                  <path d="M6 7a7 7 0 0 1 12-1l2 3M4 15l2 3a7 7 0 0 0 12-1" />
                </svg>
              </button>
            </div>
          </header>

          <section class="about-hero" aria-label="个人介绍">
            <div class="about-hero__copy">
              <p v-if="content.profile.status" class="about-status">
                <i aria-hidden="true"></i>{{ content.profile.status }}
              </p>
              <h1>
                {{ content.intro.title
                }}<em v-if="content.intro.highlight">{{ content.intro.highlight }}</em>
              </h1>
              <p v-if="content.profile.bio" class="about-bio">{{ content.profile.bio }}</p>
              <div class="about-person">
                <span class="about-monogram" aria-hidden="true">{{
                  content.profile.name.slice(0, 1)
                }}</span>
                <div>
                  <strong>{{ content.profile.name }}</strong
                  ><span>{{ content.profile.location || content.site.name }}</span>
                </div>
                <span class="about-person__line" aria-hidden="true"></span>
              </div>
            </div>
            <figure class="about-cover">
              <img
                v-if="content.profile.coverUrl && !failed.cover"
                :src="content.profile.coverUrl"
                :alt="content.profile.coverAlt"
                width="560"
                height="420"
                decoding="async"
                @error="failed.cover = true"
              />
              <div
                v-else
                class="about-cover__placeholder"
                role="img"
                :aria-label="content.profile.coverAlt || content.profile.name"
              >
                {{ content.profile.name.slice(0, 1) }}
              </div>
              <figcaption v-if="content.profile.coverAlt">
                {{ content.profile.coverAlt }}
              </figcaption>
            </figure>
          </section>

          <div class="about-facts" aria-label="站点概览">
            <div>
              <strong>{{ stats.days.toLocaleString() }}<small>天</small></strong
              ><span>从 {{ displayDate(content.site.startDate) }} 开始记录</span>
            </div>
            <div>
              <strong>{{ content.timeline.length }}<small>次记录</small></strong
              ><span>{{ content.labels.timeline }}</span>
            </div>
            <div>
              <strong>{{ content.photos.length }}<small>张照片</small></strong
              ><span>{{ content.labels.photos }}</span>
            </div>
          </div>

          <section class="about-story" aria-labelledby="about-story-title">
            <div class="about-section-title">
              <span aria-hidden="true">01 /</span>
              <h2 id="about-story-title">{{ content.labels.story }}</h2>
            </div>
            <p>{{ content.intro.description }}</p>
          </section>

          <section
            v-if="content.wishes.length"
            class="about-wishes"
            aria-labelledby="about-wishes-title"
          >
            <h2 id="about-wishes-title">{{ content.labels.wishes }}</h2>
            <ul>
              <li v-for="(wish, index) in content.wishes" :key="index">
                <span aria-hidden="true"></span>{{ wish }}
              </li>
            </ul>
          </section>

          <section
            v-if="content.photos.length"
            class="about-photos"
            aria-labelledby="about-photos-title"
          >
            <div class="about-section-title">
              <span aria-hidden="true">02 /</span>
              <h2 id="about-photos-title">{{ content.labels.photos }}</h2>
            </div>
            <div class="about-photo-grid">
              <figure v-for="photo in content.photos" :key="photo.id">
                <div class="about-photo-frame">
                  <img
                    v-if="!failed[`photo:${photo.id}`]"
                    :src="photo.src"
                    :alt="photo.alt"
                    width="640"
                    height="480"
                    loading="lazy"
                    decoding="async"
                    @error="failed[`photo:${photo.id}`] = true"
                  /><span v-else class="about-photo-fallback" role="img" :aria-label="photo.alt"
                    >图片暂不可用</span
                  >
                </div>
                <figcaption>{{ photo.caption || photo.alt }}</figcaption>
              </figure>
            </div>
          </section>

          <div class="about-bottom-grid">
            <section class="about-history" aria-labelledby="about-timeline-title">
              <div class="about-section-title">
                <span aria-hidden="true">03 /</span>
                <h2 id="about-timeline-title">{{ content.labels.timeline }}</h2>
              </div>
              <ol v-if="content.timeline.length">
                <li v-for="entry in content.timeline" :key="entry.id">
                  <div class="about-history__marker" aria-hidden="true"></div>
                  <time v-if="entry.date" :datetime="entry.date">{{
                    displayDate(entry.date)
                  }}</time>
                  <h3>{{ entry.title }}</h3>
                  <p>{{ entry.description }}</p>
                </li>
              </ol>
              <p v-else class="about-muted">还没有公开的更新记录。</p>
            </section>

            <aside class="about-commitment" aria-labelledby="about-commitment-title">
              <span class="about-commitment__symbol" aria-hidden="true">↗</span>
              <p class="about-commitment__eyebrow">{{ content.site.name }}</p>
              <h2 id="about-commitment-title">{{ content.labels.commitment }}</h2>
              <p class="about-commitment__copy">{{ content.site.promise }}</p>
              <div class="about-commitment__number">
                {{ stats.progress.toFixed(1) }}<small>%</small>
              </div>
              <div
                class="about-progress"
                role="progressbar"
                :aria-label="content.labels.commitment"
                :aria-valuenow="Number(stats.progress.toFixed(1))"
                :aria-valuemin="0"
                :aria-valuemax="100"
              >
                <span :style="{ width: `${stats.progress}%` }"></span>
              </div>
              <div class="about-progress-dates">
                <time :datetime="content.site.startDate">{{
                  displayDate(content.site.startDate)
                }}</time
                ><time :datetime="content.site.anniversaryDate">{{
                  displayDate(content.site.anniversaryDate)
                }}</time>
              </div>
            </aside>
          </div>
          <footer class="about-footer">
            <strong>{{ content.site.name }}</strong
            ><span v-if="page"
              >更新于
              <time :datetime="page.updatedAt">{{ displayDate(page.updatedAt) }}</time></span
            >
          </footer>
        </article>
      </div>
    </div>
  </OsWindow>
</template>

<style scoped lang="scss" src="./about.scss"></style>

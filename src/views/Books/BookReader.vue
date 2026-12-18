<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import type { Book } from '@/tsInterface/index'
import { bookPages } from './library'
import SelectionTranslator from './SelectionTranslator.vue'
import { publicStore } from '@/stores/public'

const props = withDefaults(defineProps<{ book: Book; visible?: boolean }>(), { visible: true })
const emit = defineEmits<{ close: []; turn: [page: number]; finish: [] }>()
const fontSize = ref(18)
const appearance = publicStore()
const readingTheme = ref<'paper' | 'night'>()
const theme = computed({
  get: () => readingTheme.value ?? (appearance.theme === 'dark' ? 'night' : 'paper'),
  set: (value: 'paper' | 'night') => { readingTheme.value = value },
})
watch(() => appearance.theme, () => { readingTheme.value = undefined })
const reader = ref<HTMLElement>()
const article = ref<HTMLElement>()
const pages = computed(() => bookPages(props.book.text))
const paragraphs = computed(() => (pages.value[props.book.page] ?? '').split('\n\n'))
watch(
  () => props.book.page,
  () => article.value?.scrollTo({ top: 0 }),
)
onMounted(async () => {
  await nextTick()
  reader.value?.focus({ preventScroll: true })
})
function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    emit('close')
    return
  }
  if (
    (event.target as HTMLElement).closest('button, select, input') ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey
  )
    return
  if (event.key === 'ArrowRight' && props.book.page < pages.value.length - 1) {
    event.preventDefault()
    emit('turn', props.book.page + 1)
  }
  if (event.key === 'ArrowLeft' && props.book.page > 0) {
    event.preventDefault()
    emit('turn', props.book.page - 1)
  }
}
</script>

<template>
  <section
    ref="reader"
    class="book-reader"
    v-reveal.self
    :class="`book-reader--${theme}`"
    aria-label="图书阅读器"
    tabindex="-1"
    @keydown="onKeydown"
  >
    <header class="reader-toolbar">
      <button class="back-button" type="button" @click="emit('close')">
        <svg
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          stroke-width="1.6"
          aria-hidden="true"
        >
          <path d="m12 4-6 6 6 6" /></svg
        ><span>书库</span>
      </button>
      <span class="reader-toolbar__title">{{ book.title }}</span>
      <div class="reader-options">
        <button
          type="button"
          aria-label="减小字号"
          :disabled="fontSize <= 14"
          @click="fontSize -= 2"
        >
          A−
        </button>
        <button
          type="button"
          aria-label="增大字号"
          :disabled="fontSize >= 28"
          @click="fontSize += 2"
        >
          A+
        </button>
        <button
          type="button"
          :aria-label="theme === 'paper' ? '切换深色阅读' : '切换浅色阅读'"
          :aria-pressed="theme === 'night'"
          @click="theme = theme === 'paper' ? 'night' : 'paper'"
        >
          {{ theme === 'paper' ? '◐' : '☀' }}
        </button>
      </div>
    </header>
    <div class="reader-edition">
      {{ book.source === 'sample' ? '经典试读 · 节选' : '我的藏书 · TXT'
      }}<span>{{ book.author }}</span>
    </div>
    <p class="reader-translation-tip">选中文字可翻译 · 支持中文 / English</p>
    <article
      ref="article"
      class="reader-article"
      :style="{ fontSize: `${fontSize}px` }"
      tabindex="0"
      aria-label="图书正文"
    >
      <div v-reveal="`${book.id}:${book.page}`" class="reader-page">
        <h1 v-if="book.page === 0">{{ book.title }}</h1>
        <p v-for="(paragraph, index) in paragraphs" :key="index">{{ paragraph }}</p>
        <div v-if="book.page === pages.length - 1" class="reader-end">
          <span>· · ·</span>
          <p>{{ book.source === 'sample' ? '本篇试读已结束' : '全书完' }}</p>
          <button type="button" :disabled="book.finished" @click="emit('finish')">
            {{ book.finished ? '已标记为读完 ✓' : '标记为已读完' }}
          </button>
        </div>
      </div>
    </article>
    <footer class="reader-footer">
      <button type="button" :disabled="book.page === 0" @click="emit('turn', book.page - 1)">
        上一页
      </button>
      <span aria-live="polite"
        >{{ book.page + 1 }} / {{ pages.length }}<small>阅读位置自动保存</small></span
      >
      <button
        type="button"
        :disabled="book.page >= pages.length - 1"
        @click="emit('turn', book.page + 1)"
      >
        下一页
      </button>
    </footer>
    <SelectionTranslator
      :article="article"
      :container="reader"
      :context-key="`${book.id}:${book.page}:${fontSize}`"
      :active="visible"
    />
  </section>
</template>

<style scoped lang="scss">
.book-reader {
  --reader-paper: #faf6ee;
  --reader-ink: #3d352d;
  --reader-muted: #756b60;
  position: relative;
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  color: var(--reader-ink);
  background: var(--reader-paper);
  outline: none;
}
.book-reader--night {
  --reader-paper: #242321;
  --reader-ink: #d9d1c3;
  --reader-muted: #aaa093;
}
.reader-toolbar {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 12px;
  min-height: 52px;
  padding: 10px 20px;
  border-bottom: 1px solid #92836b20;
}
button {
  color: inherit;
  background: transparent;
  border: 0;
  cursor: pointer;
  border-radius: 5px;
  padding: 5px 8px;
  font-size: 12px;
}
button:hover {
  background: #92836b15;
}
button:disabled {
  opacity: 0.35;
  cursor: default;
}
button:focus-visible,
article:focus-visible {
  outline: 2px solid #b75a2b;
  outline-offset: 2px;
}
.back-button {
  display: flex;
  align-items: center;
  gap: 3px;
  padding-left: 0;
  color: #bd5a2a;
}
.back-button svg {
  width: 18px;
  height: 18px;
}
.reader-toolbar__title {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12px;
  color: var(--reader-muted);
  text-align: center;
}
.reader-options {
  display: flex;
  flex-shrink: 0;
  gap: 3px;
}
.reader-edition {
  display: flex;
  flex-shrink: 0;
  justify-content: space-between;
  gap: 8px;
  padding: 12px 26px 0;
  color: var(--reader-muted);
  font-size: 12px;
  letter-spacing: 1px;
}
.reader-translation-tip {
  flex-shrink: 0;
  padding: 8px 26px 0;
  color: var(--reader-muted);
  font-size: 12px;
  letter-spacing: 0.3px;
}
.reader-article {
  flex: 1;
  min-height: 0;
  padding: 24px clamp(24px, 7%, 90px);
  overflow-y: auto;
  scrollbar-width: thin;
  line-height: 2.1;
  font-family: 'Iowan Old Style', 'Songti SC', 'Noto Serif SC', SimSun, Georgia, serif;
}
.reader-page {
  max-width: 680px;
  margin: auto;
}
.reader-page h1 {
  margin: 0 0 26px;
  font-size: 1.7em;
  font-weight: 500;
  text-align: center;
}
.reader-page > p {
  margin-bottom: 1.2em;
  white-space: pre-line;
  overflow-wrap: anywhere;
  text-align: justify;
}
.reader-footer {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: space-between;
  padding: 10px 20px 14px;
  border-top: 1px solid #92836b20;
}
.reader-footer > span {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  font-size: 12px;
  color: var(--reader-muted);
}
.reader-footer small {
  font-size: 12px;
}
.reader-end {
  padding: 24px 0;
  text-align: center;
  font-family: -apple-system, BlinkMacSystemFont, sans-serif;
  font-size: 12px;
  color: var(--reader-muted);
}
.reader-end > span {
  letter-spacing: 8px;
}
.reader-end button {
  margin-top: 10px;
  padding: 6px 14px;
  border: 1px solid #ae713150;
  color: #b76231;
}


.reader-toolbar { gap: 8px; }
.reader-options button { min-width: 36px; min-height: 36px; }
.reader-footer button { min-height: 40px; padding-inline: 14px; border: 1px solid #92836b40; border-radius: 8px; }
.reader-toolbar__title { min-width: 0; }
@container books (max-width: 380px) {
  .reader-toolbar { padding: 8px 12px; flex-wrap: wrap; }
  .reader-toolbar__title { flex-basis: calc(100% - 70px); text-align: right; }
  .reader-options { width: 100%; justify-content: flex-end; }
  .reader-article { padding: 20px; }
  .reader-footer { padding: 12px; gap: 8px; flex-wrap: wrap; }
  .reader-footer small { max-width: 112px; text-align: center; }
}
</style>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import type {
  LanguageArticle,
  LanguageReadingLevel,
  LanguageReadingState,
} from '@/tsInterface/index'
import SelectionTranslator from '@/views/Books/SelectionTranslator.vue'
import LanguageIcon from './LanguageIcon.vue'
import { articles, readingLevels } from './articles'
import {
  filterArticles,
  loadReadingState,
  READING_STORAGE_KEY,
  readingFontSizes,
  readingMinutes,
  readingPercent,
  recordReading,
  saveReadingState,
  wordCount,
} from './reading'
import { useSpeech } from './useSpeech'

const props = defineProps<{ suspended: boolean }>()
const loaded = loadReadingState()
const saved = ref(loaded.state)
const error = ref(loaded.error)
const query = ref('')
const shelf = ref('all')
const active = ref<LanguageArticle>()
const readerView = ref<HTMLElement>()
const readingHost = ref<HTMLElement>()
const articleText = ref<HTMLElement>()
const articleTitle = ref<HTMLElement>()
const shelfHeading = ref<HTMLElement>()
const notesOpen = ref(false)
const answers = ref<Record<number, number>>({})
const checked = ref(false)
const { speak, stop, speaking, speechError } = useSpeech(() => props.suspended)
const selectedLevel = computed(() => readingLevels.find((level) => level.id === saved.value.level)!)
const displayed = computed(() =>
  filterArticles(
    saved.value.level,
    query.value,
    shelf.value === 'bookmarks' ? saved.value.bookmarks : undefined,
  ).filter((article) => shelf.value !== 'started' || saved.value.records[article.id]),
)
const completedCount = computed(
  () => Object.values(saved.value.records).filter((record) => record.completed).length,
)
const quizScore = computed(
  () =>
    active.value?.questions.filter((question, index) => answers.value[index] === question.answer)
      .length ?? 0,
)
let scrollTimer: ReturnType<typeof setTimeout> | undefined
let resizeObserver: ResizeObserver | undefined

function persist(state: LanguageReadingState) {
  saved.value = state
  try {
    saveReadingState(state)
    error.value = ''
  } catch {
    error.value = '阅读进度暂时无法保存，当前窗口内仍可继续阅读。'
  }
}
function chooseLevel(level: LanguageReadingLevel) {
  persist({ ...saved.value, level })
}
function resetFilters() {
  shelf.value = 'all'
  query.value = ''
}
function toggleBookmark(id: string) {
  persist({
    ...saved.value,
    bookmarks: saved.value.bookmarks.includes(id)
      ? saved.value.bookmarks.filter((item) => item !== id)
      : [...saved.value.bookmarks, id],
  })
}
function savePosition() {
  clearTimeout(scrollTimer)
  const article = active.value,
    element = articleText.value
  if (!article || !element || props.suspended || notesOpen.value) return
  const threshold = element.getBoundingClientRect().top + Math.min(80, element.clientHeight * 0.25)
  let paragraph = 0
  for (const node of element.querySelectorAll<HTMLElement>('[data-reading-paragraph]')) {
    if (node.getBoundingClientRect().top <= threshold)
      paragraph = Number(node.dataset.readingParagraph)
  }
  if (saved.value.records[article.id]?.paragraph !== paragraph)
    persist(recordReading(saved.value, article.id, paragraph))
}
function onScroll() {
  clearTimeout(scrollTimer)
  scrollTimer = setTimeout(savePosition, 180)
}
async function openArticle(article: LanguageArticle) {
  stop()
  if (active.value) savePosition()
  active.value = article
  answers.value = {}
  checked.value = false
  notesOpen.value = false
  chooseLevel(article.level)
  const paragraph = saved.value.records[article.id]?.paragraph ?? 0
  persist(recordReading(saved.value, article.id, paragraph))
  await nextTick()
  articleTitle.value?.focus({ preventScroll: true })
  if (paragraph)
    articleText.value
      ?.querySelector(`[data-reading-paragraph="${paragraph}"]`)
      ?.scrollIntoView({ block: 'start' })
  else if (articleText.value) articleText.value.scrollTop = 0
}
async function closeArticle() {
  savePosition()
  stop()
  active.value = undefined
  await nextTick()
  shelfHeading.value?.focus({ preventScroll: true })
}
function changeVersion(event: Event) {
  const level = (event.target as HTMLSelectElement).value
  const article = articles.find(
    (article) => article.series === active.value?.series && article.level === level,
  )
  if (article) void openArticle(article)
}
function markComplete() {
  if (!active.value) return
  persist(recordReading(saved.value, active.value.id, active.value.paragraphs.length - 1, true))
}
function sync(event: StorageEvent) {
  if (event.key !== READING_STORAGE_KEY && event.key !== null) return
  const loaded = loadReadingState()
  saved.value = loaded.state
  error.value = loaded.error
}
onMounted(() => {
  window.addEventListener('storage', sync)
  resizeObserver = new ResizeObserver(([entry]) => {
    if (entry && entry.contentRect.width > 800) notesOpen.value = false
  })
  if (readingHost.value) resizeObserver.observe(readingHost.value)
})
onBeforeUnmount(() => {
  savePosition()
  clearTimeout(scrollTimer)
  window.removeEventListener('storage', sync)
  resizeObserver?.disconnect()
})
</script>

<template>
  <section ref="readingHost" class="graded-reading" aria-label="分级文章阅读">
    <div v-if="error" class="language-alert" role="alert">
      <span>{{ error }}</span
      ><button class="text-button" type="button" @click="persist(saved)">重试保存</button>
    </div>
    <template v-if="!active">
      <div class="reading-shelf-scroll">
        <div class="reading-library-intro">
          <span class="reading-mini-icon"><LanguageIcon name="article" /></span>
          <div>
            <span class="eyebrow">READ AT YOUR OWN PACE</span>
            <h2 ref="shelfHeading" tabindex="-1">找到刚刚好的阅读难度</h2>
            <p>同一个故事，六种难度。从读懂一句，到读懂言外之意。</p>
          </div>
          <span class="reading-total">已读 {{ completedCount }} / {{ articles.length }} 篇</span>
        </div>
        <div class="reading-levels" role="group" aria-label="阅读等级">
          <button
            v-for="level in readingLevels"
            :key="level.id"
            type="button"
            :aria-pressed="saved.level === level.id"
            :class="{ selected: saved.level === level.id }"
            @click="chooseLevel(level.id)"
          >
            <strong>{{ level.id }}</strong><span>{{ level.label }}</span>
          </button>
        </div>
        <p class="reading-level-description">
          <strong>{{ selectedLevel.id }} · {{ selectedLevel.label }}</strong
          >{{ selectedLevel.description }}
        </p>
        <div class="reading-shelf-tools">
          <label class="word-search"
            ><LanguageIcon name="search" /><input
              v-model="query"
              type="search"
              aria-label="搜索分级文章"
              placeholder="搜索文章、主题或内容"
          /></label>
          <div class="word-filters" role="group" aria-label="文章筛选">
            <button
              v-for="item in [
                { id: 'all', label: '全部文章' },
                { id: 'bookmarks', label: '我的收藏' },
                { id: 'started', label: '阅读记录' },
              ]"
              :key="item.id"
              type="button"
              :aria-pressed="shelf === item.id"
              :class="{ selected: shelf === item.id }"
              @click="shelf = item.id"
            >
              {{ item.label }}
            </button>
          </div>
        </div>
        <div v-if="displayed.length" class="reading-card-grid">
          <article v-for="article in displayed" :key="article.id" class="reading-card">
            <div class="reading-card-art" :class="`reading-card-art--${article.series}`">
              <LanguageIcon :name="article.series === 'cafe' ? 'coffee' : 'leaf'" /><span>{{
                article.topic
              }}</span
              ><button
                class="icon-button"
                type="button"
                :aria-label="`${saved.bookmarks.includes(article.id) ? '取消收藏文章' : '收藏文章'} ${article.title}`"
                :aria-pressed="saved.bookmarks.includes(article.id)"
                @click="toggleBookmark(article.id)"
              >
                <LanguageIcon name="star" />
              </button>
            </div>
            <div class="reading-card-copy">
              <span class="pill">{{ article.level }} · {{ selectedLevel.label }}</span>
              <h3 lang="en">{{ article.title }}</h3>
              <p class="reading-card-subtitle">{{ article.subtitle }}</p>
              <p class="reading-card-summary">{{ article.summary }}</p>
              <div class="reading-card-meta">
                <span>{{ wordCount(article) }} 词 · 约 {{ readingMinutes(article) }} 分钟</span
                ><span v-if="saved.records[article.id]">{{
                  saved.records[article.id]!.completed
                    ? '已读完'
                    : `进度 ${readingPercent(saved, article.id)}%`
                }}</span>
              </div>
              <div v-if="saved.records[article.id]" class="progress-track">
                <i :style="{ width: `${readingPercent(saved, article.id)}%` }" />
              </div>
              <button
                class="reading-open-button"
                type="button"
                :aria-label="`${saved.records[article.id]?.completed ? '重新阅读' : saved.records[article.id] ? '继续阅读' : '开始阅读'} ${article.title}`"
                @click="openArticle(article)"
              >
                {{
                  saved.records[article.id]?.completed
                    ? '重新阅读'
                    : saved.records[article.id]
                      ? '继续阅读'
                      : '开始阅读'
                }}<LanguageIcon name="arrow" />
              </button>
            </div>
          </article>
        </div>
        <div v-else class="large-empty">
          <LanguageIcon name="article" />
          <h2>{{ query ? '换个关键词看看' : '这个等级下还没有记录' }}</h2>
          <p>
            {{
              query ? '支持搜索中英文标题、主题和简介。' : '可以切换等级，或回到全部文章开始阅读。'
            }}
          </p>
          <button class="secondary-button" type="button" @click="resetFilters">查看全部文章</button>
        </div>
        <p class="reading-editor-note">
          12 篇原创学习短文 · 中译与词汇注释可离线阅读。分级参照 CEFR
          的语言难度，由编辑整理，仅供选文参考，不代替能力测评。
        </p>
      </div>
    </template>
    <div v-else ref="readerView" class="graded-reader" :class="{ 'notes-open': notesOpen }">
      <div class="reading-toolbar">
        <button class="text-button" type="button" @click="closeArticle">← 返回书架</button
        ><label class="version-picker"
          ><span>难度</span
          ><select :value="active.level" aria-label="切换文章难度" @change="changeVersion">
            <option v-for="level in readingLevels" :key="level.id" :value="level.id">
              {{ level.id }} · {{ level.label }}
            </option>
          </select></label
        >
        <div class="reading-toolbar-actions">
          <button
            class="icon-button"
            type="button"
            :aria-label="saved.bookmarks.includes(active.id) ? '取消收藏当前文章' : '收藏当前文章'"
            :aria-pressed="saved.bookmarks.includes(active.id)"
            @click="toggleBookmark(active.id)"
          >
            <LanguageIcon name="star" /></button
          ><button v-if="speaking" class="text-button" type="button" @click="stop">停止朗读</button
          ><button
            v-else
            class="text-button"
            type="button"
            @click="speak(active.paragraphs.map((paragraph) => paragraph.en).join(' '))"
          >
            <LanguageIcon name="sound" />朗读
          </button>
        </div>
      </div>
      <div class="reading-preferences">
        <label
          ><input
            :checked="saved.bilingual"
            type="checkbox"
            @change="persist({ ...saved, bilingual: ($event.target as HTMLInputElement).checked })"
          />中英对照</label
        ><label
          >字号<select
            :value="saved.fontSize"
            aria-label="阅读字号"
            @change="
              persist({ ...saved, fontSize: Number(($event.target as HTMLSelectElement).value) })
            "
          >
            <option v-for="size in readingFontSizes" :key="size" :value="size">
              {{ size }} px
            </option>
          </select></label
        ><button
          class="text-button vocabulary-toggle"
          type="button"
          :aria-pressed="notesOpen"
          @click="notesOpen = !notesOpen"
        >
          {{ notesOpen ? '返回正文' : `重点词汇 · ${active.vocabulary.length}` }}</button
        ><span>选中正文可查词翻译</span>
      </div>
      <p v-if="speechError" class="inline-message" role="status">{{ speechError }}</p>
      <div class="article-reading-layout">
        <article
          :key="active.id"
          ref="articleText"
          class="graded-article"
          :style="{ '--reading-font-size': `${saved.fontSize}px` }"
          tabindex="0"
          aria-label="英语文章正文"
          @scroll.passive="onScroll"
        >
          <header class="graded-article-heading">
            <span class="eyebrow"
              >{{ active.level }} / {{ active.topic }} / {{ wordCount(active) }} WORDS</span
            >
            <h2 ref="articleTitle" tabindex="-1" lang="en">{{ active.title }}</h2>
            <p>{{ active.subtitle }}</p>
          </header>
          <section
            v-for="(paragraph, index) in active.paragraphs"
            :key="index"
            class="graded-paragraph"
            :data-reading-paragraph="index"
          >
            <div class="paragraph-label">
              <span>0{{ index + 1 }}</span
              ><button
                class="icon-button"
                type="button"
                :aria-label="`朗读第 ${index + 1} 段`"
                @click="speak(paragraph.en)"
              >
                <LanguageIcon name="sound" />
              </button>
            </div>
            <p lang="en">{{ paragraph.en }}</p>
            <p v-if="saved.bilingual" class="paragraph-translation" lang="zh-CN">
              {{ paragraph.zh }}
            </p>
          </section>
          <section class="reading-quiz reader-end">
            <div class="section-heading">
              <div>
                <span class="eyebrow">A MOMENT TO REFLECT</span>
                <h3>读懂了吗？试两题</h3>
              </div>
              <span>可选理解自测</span>
            </div>
            <fieldset v-for="(question, index) in active.questions" :key="index">
              <legend>{{ index + 1 }}. {{ question.prompt }}</legend>
              <label
                v-for="(option, choice) in question.options"
                :key="choice"
                :class="{
                  'quiz-correct': checked && choice === question.answer,
                  'quiz-wrong': checked && answers[index] === choice && choice !== question.answer,
                }"
                ><input
                  v-model="answers[index]"
                  type="radio"
                  :name="`reading-question-${active.id}-${index}`"
                  :value="choice"
                  :disabled="checked"
                />{{ option }}</label
              >
              <p v-if="checked" class="quiz-explanation">
                {{ answers[index] === question.answer ? '回答正确。' : '再留意一下。'
                }}{{ question.explanation }}
              </p>
            </fieldset>
            <p v-if="checked" class="quiz-score" role="status">
              答对 {{ quizScore }} /
              {{ active.questions.length }} 题。理解的每一点进步，都值得记住。
            </p>
            <button
              v-if="!checked"
              class="secondary-button"
              type="button"
              :disabled="Object.keys(answers).length < active.questions.length"
              @click="checked = true"
            >
              检查理解</button
            ><button v-else class="text-button" type="button" @click="checked = false">
              重新作答
            </button>
          </section>
          <div class="reading-finish reader-end">
            <LanguageIcon name="leaf" />
            <p>
              {{
                saved.records[active.id]?.completed
                  ? '这篇文章已记入你的阅读记录。'
                  : '读到这里，也为自己留下一枚成长的书签。'
              }}
            </p>
            <button
              class="primary-button"
              type="button"
              :disabled="saved.records[active.id]?.completed"
              @click="markComplete"
            >
              <LanguageIcon name="check" />{{
                saved.records[active.id]?.completed ? '已读完' : '标记读完'
              }}
            </button>
          </div>
        </article>
        <aside class="article-notes" aria-label="文章重点词汇">
          <span class="eyebrow">WORDS TO TAKE WITH YOU</span>
          <h3>带走几个新表达</h3>
          <div v-for="word in active.vocabulary" :key="word.en" class="reading-vocabulary">
            <div>
              <strong lang="en">{{ word.en }}</strong
              ><button
                class="icon-button"
                type="button"
                :aria-label="`朗读 ${word.en}`"
                @click="speak(word.en)"
              >
                <LanguageIcon name="sound" />
              </button>
            </div>
            <p>{{ word.zh }}</p>
            <small>{{ word.note }}</small>
          </div>
          <div class="reading-notes-tip">
            <LanguageIcon name="sun" />
            <p>先尝试从上下文猜词，再看注释。选中正文中的单词或短句，还可以按需在线翻译。</p>
          </div>
        </aside>
      </div>
      <SelectionTranslator
        preference-key="mix-os-language-reading-translation-target"
        :article="articleText"
        :container="readerView"
        :context-key="active.id"
        :active="!props.suspended && !notesOpen"
      />
    </div>
  </section>
</template>

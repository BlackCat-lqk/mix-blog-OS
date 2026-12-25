<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type {
  AppWindowProps,
  LanguageLesson,
  LanguageProgress,
  LanguageSessionResult,
  LanguageTerm,
  LanguageUnit,
} from '@/tsInterface/index'
import OsWindow from '@/components/OsWindow/index.vue'
import LanguageIcon from './LanguageIcon.vue'
import LessonSession from './LessonSession.vue'
import LearningJourney from './LearningJourney.vue'
import GradedReading from './GradedReading.vue'
import TranslationWorkspace from './TranslationWorkspace.vue'
import { allTerms, chapters, lessons, termChapters, units } from './curriculum'
import {
  completeLesson,
  completeReview,
  completeCheckpoint,
  currentStreak,
  dayKey,
  dueTerms,
  isLessonUnlocked,
  isCheckpointUnlocked,
  LANGUAGE_STORAGE_KEY,
  loadProgress,
  recordMistake,
  saveProgress,
} from './learning'
import { courseScore, createDailyPlan, dailyTasks, stageForScore } from './journey'
import { useSpeech } from './useSpeech'

const props = withDefaults(defineProps<AppWindowProps>(), { title: 'Language', visible: true })
const minimized = defineModel<boolean>('minimized', { default: false })
const emit = defineEmits<{ activate: []; close: [] }>()
const loaded = loadProgress()
const saved = ref<LanguageProgress>(loaded.progress)
const error = ref(loaded.error)
const page = ref('learn')
const query = ref('')
const wordFilter = ref('all')
const wordStage = ref('')
const wordPage = ref(1)
const expandedWord = ref('')
const now = ref(Date.now())
const pageHeading = ref<HTMLElement>()
const activeSession = ref<{
  lesson?: LanguageLesson
  checkpoint?: LanguageUnit
  terms: LanguageTerm[]
  review: boolean
}>()
const sessionReward = ref(0)
const sessionKey = ref(0)
const { speechError, speak, stop } = useSpeech(() => minimized.value || !props.visible)
const navigation = [
  { id: 'learn', name: '学习路径', en: 'Learn', icon: 'book', heading: '每天一点，世界大一点。' },
  { id: 'reading', name: '分级阅读', en: 'Read', icon: 'article', heading: '一篇一篇，读懂世界。' },
  {
    id: 'translate',
    name: '中英翻译',
    en: 'Translate',
    icon: 'translate',
    heading: '好奇的每一句，都读懂。',
  },
  { id: 'review', name: '温故知新', en: 'Review', icon: 'repeat', heading: '再见面，记得更牢。' },
  {
    id: 'words',
    name: '我的词句',
    en: 'Wordbook',
    icon: 'layers',
    heading: '把新表达，装进口袋。',
  },
  { id: 'progress', name: '成长记录', en: 'Progress', icon: 'chart', heading: '每一步，都算数。' },
]
const currentPage = computed(() => navigation.find((item) => item.id === page.value)!)
const due = computed(() => dueTerms(saved.value, now.value))
const today = computed(
  () => saved.value.days[dayKey(new Date(now.value))] ?? { xp: 0, lessons: 0, reviews: 0 },
)
const totalXP = computed(() =>
  Object.values(saved.value.days).reduce((sum, day) => sum + day.xp, 0),
)
const streak = computed(() => currentStreak(saved.value, new Date(now.value)))
const score = computed(() => courseScore(saved.value))
const scoreStage = computed(() => stageForScore(score.value))
const courseFinished = computed(
  () =>
    saved.value.completed.length === lessons.length &&
    saved.value.checkpoints.length === units.length,
)
const learned = computed(() =>
  allTerms.filter(
    (term) => saved.value.reviews[term.id] || saved.value.bookmarks.includes(term.id),
  ),
)
const mistakes = computed(() =>
  learned.value
    .filter((term) => (saved.value.reviews[term.id]?.mistakes ?? 0) > 0)
    .sort((a, b) => saved.value.reviews[b.id]!.mistakes - saved.value.reviews[a.id]!.mistakes),
)
const nextDue = computed(() =>
  Math.min(
    ...Object.values(saved.value.reviews)
      .map((review) => review.due)
      .filter((date) => date > now.value),
  ),
)
const filteredWords = computed(() =>
  allTerms.filter(
    (term) =>
      (!wordStage.value || termChapters.get(term.id)?.id === wordStage.value) &&
      (wordFilter.value !== 'learned' || !!saved.value.reviews[term.id]) &&
      (wordFilter.value !== 'bookmarks' || saved.value.bookmarks.includes(term.id)) &&
      (wordFilter.value !== 'mistakes' || (saved.value.reviews[term.id]?.mistakes ?? 0) > 0) &&
      `${term.en} ${term.zh}`.toLowerCase().includes(query.value.trim().toLowerCase()),
  ),
)
const wordPageCount = computed(() => Math.max(1, Math.ceil(filteredWords.value.length / 24)))
const visibleWords = computed(() =>
  filteredWords.value.slice((wordPage.value - 1) * 24, wordPage.value * 24),
)
watch([query, wordFilter, wordStage], () => {
  wordPage.value = 1
  expandedWord.value = ''
})
watch(wordPageCount, (count) => {
  wordPage.value = Math.min(wordPage.value, count)
})
const week = computed(() =>
  Array.from({ length: 7 }, (_, index) => {
    const date = new Date(now.value)
    date.setDate(date.getDate() - 6 + index)
    const key = dayKey(date)
    return {
      key,
      date: date.getDate(),
      label: ['日', '一', '二', '三', '四', '五', '六'][date.getDay()],
      xp: saved.value.days[key]?.xp ?? 0,
      today: index === 6,
    }
  }),
)

function persist(progress: LanguageProgress) {
  if (
    progress.dailyPlan?.date !== dayKey(new Date(now.value)) ||
    progress.dailyPlan.goal !== progress.goal
  )
    progress = { ...progress, dailyPlan: createDailyPlan(progress, now.value) }
  else
    progress = {
      ...progress,
      dailyPlan: { ...progress.dailyPlan, tasks: dailyTasks(progress, now.value) },
    }
  saved.value = progress
  try {
    saveProgress(progress)
    error.value = ''
  } catch {
    error.value = '学习记录暂时无法保存。当前窗口内可继续学习，请检查浏览器存储设置后重试。'
  }
}
async function navigate(id: string) {
  stop()
  page.value = id
  await nextTick()
  pageHeading.value?.focus({ preventScroll: true })
}
function startLesson(lesson: LanguageLesson) {
  if (!isLessonUnlocked(saved.value, lesson.id)) return
  stop()
  sessionReward.value = saved.value.completed.includes(lesson.id) ? 5 : 20
  activeSession.value = { lesson, terms: lesson.terms, review: false }
  sessionKey.value++
}
function startReview() {
  if (!due.value.length) return
  stop()
  const terms = due.value.slice(0, 10)
  sessionReward.value = terms.length * 5
  activeSession.value = { terms, review: true }
  sessionKey.value++
}
function startPlannedReview(ids: string[]) {
  const terms = due.value.filter((term) => ids.includes(term.id)).slice(0, 10)
  if (!terms.length) return
  stop()
  sessionReward.value = terms.length * 5
  activeSession.value = { terms, review: true }
  sessionKey.value++
}
function startCheckpoint(unit: LanguageUnit) {
  if (!isCheckpointUnlocked(saved.value, unit.id)) return
  stop()
  sessionReward.value = saved.value.checkpoints.includes(unit.id) ? 0 : 30
  activeSession.value = {
    checkpoint: unit,
    terms: unit.lessons.flatMap((lesson) => lesson.terms),
    review: false,
  }
  sessionKey.value++
}
function bookmark(id: string) {
  const exists = saved.value.bookmarks.includes(id)
  persist({
    ...saved.value,
    bookmarks: exists
      ? saved.value.bookmarks.filter((value) => value !== id)
      : [...saved.value.bookmarks, id],
  })
}
function finishSession(result: LanguageSessionResult) {
  const session = activeSession.value
  if (!session) return
  const before = totalXP.value
  const completedAt = Date.now()
  now.value = completedAt
  persist(
    session.checkpoint
      ? completeCheckpoint(saved.value, session.checkpoint.id, result, completedAt)
      : session.review
        ? completeReview(
            saved.value,
            session.terms.map((term) => term.id),
            result.incorrect,
            completedAt,
          )
        : completeLesson(saved.value, session.lesson!.id, completedAt),
  )
  sessionReward.value = totalXP.value - before
}
async function exitSession() {
  activeSession.value = undefined
  now.value = Date.now()
  await nextTick()
  pageHeading.value?.focus({ preventScroll: true })
}
function reviewLabel(id: string) {
  const review = saved.value.reviews[id]
  if (!review) return '未完成学习'
  return review.due <= now.value
    ? '待复习'
    : `${new Intl.DateTimeFormat('zh-CN', { month: 'short', day: 'numeric' }).format(review.due)}复习`
}
function syncStorage(event: StorageEvent) {
  if (event.key !== LANGUAGE_STORAGE_KEY && event.key !== null) return
  const loaded = loadProgress()
  saved.value = loaded.progress
  error.value = loaded.error
  now.value = Date.now()
}
let timer: ReturnType<typeof setInterval> | undefined
onMounted(() => {
  if (
    !error.value &&
    (saved.value.dailyPlan?.date !== dayKey(new Date(now.value)) ||
      saved.value.dailyPlan.goal !== saved.value.goal)
  )
    persist(saved.value)
  timer = setInterval(() => {
    now.value = Date.now()
    if (!error.value && saved.value.dailyPlan?.date !== dayKey(new Date(now.value)))
      persist(saved.value)
  }, 30_000)
  window.addEventListener('storage', syncStorage)
})
onBeforeUnmount(() => {
  clearInterval(timer)
  window.removeEventListener('storage', syncStorage)
})
</script>

<template>
  <OsWindow
    v-model:minimized="minimized"
    class="language-window"
    :title="props.title"
    :icon="props.icon"
    :minimize-target="props.minimizeTarget"
    :visible="props.visible"
    @activate="emit('activate')"
    @close="emit('close')"
  >
    <div class="language-app">
      <div v-if="error" class="language-alert" role="alert">
        <span>{{ error }}</span
        ><button class="text-button" type="button" @click="persist(saved)">重试保存</button>
      </div>
      <LessonSession
        v-if="activeSession"
        :key="sessionKey"
        :lesson="activeSession.lesson"
        :checkpoint="activeSession.checkpoint"
        :terms="activeSession.terms"
        :review="activeSession.review"
        :reward="sessionReward"
        :bookmarks="saved.bookmarks"
        :suspended="minimized || !props.visible"
        @mistake="persist(recordMistake(saved, $event))"
        @bookmark="bookmark"
        @complete="finishSession"
        @exit="exitSession"
        @retry="sessionKey++"
      />
      <div v-else class="language-layout">
        <aside class="language-sidebar">
          <div class="language-brand">
            <span class="brand-mark">L<span>↗</span></span
            ><span>Language<span class="brand-dot">.</span></span>
          </div>
          <div class="language-pair">
            <span class="pair-symbol">文<span>A</span></span>
            <div><strong>English</strong><span>以中文学习 · A1–C2</span></div>
            <span class="pair-check"><LanguageIcon name="check" /></span>
          </div>
          <nav aria-label="Language 导航" class="language-nav">
            <button
              v-for="item in navigation"
              :key="item.id"
              type="button"
              :class="{ selected: page === item.id }"
              :aria-current="page === item.id ? 'page' : undefined"
              @click="navigate(item.id)"
            >
              <LanguageIcon :name="item.icon" /><span>{{ item.name }}</span
              ><small v-if="item.id === 'review' && due.length">{{ due.length }}</small>
            </button>
          </nav>
          <div class="sidebar-note">
            <LanguageIcon name="leaf" />
            <p>不必一下子走很远。<br />每天一点，就很好。</p>
            <span>A LITTLE EVERY DAY.</span>
          </div>
          <div class="learner-profile">
            <span class="learner-avatar">L</span>
            <div><strong>终身学习者</strong><small>你的英语之旅，从这里开始</small></div>
          </div>
        </aside>
        <main class="language-main">
          <div
            class="language-scroll"
            :class="{ 'language-scroll--reading': page === 'reading' }"
            :key="page"
          >
            <header class="language-header">
              <div>
                <span class="eyebrow"
                  >YOUR ENGLISH JOURNEY / {{ currentPage.en.toUpperCase() }}</span
                >
                <h1 ref="pageHeading" tabindex="-1">
                  {{ currentPage.heading }}
                </h1>
              </div>
              <div class="header-stats">
                <span :title="`当前连续学习 ${streak} 天`"
                  ><LanguageIcon name="flame" />{{ streak }} <small>天</small></span
                ><span title="累计学习经验"
                  ><LanguageIcon name="star" />{{ totalXP }} <small>XP</small></span
                >
              </div>
            </header>

            <GradedReading v-if="page === 'reading'" :suspended="minimized || !props.visible" />
            <TranslationWorkspace
              v-else-if="page === 'translate'"
              :suspended="minimized || !props.visible"
            />
            <LearningJourney
              v-else-if="page === 'learn'"
              :progress="saved"
              :now="now"
              @lesson="startLesson"
              @checkpoint="startCheckpoint"
              @review="startPlannedReview"
              @update="persist"
            />
            <template v-else-if="page === 'review'">
              <section class="review-feature">
                <span class="review-symbol"><LanguageIcon name="repeat" /></span>
                <div>
                  <span class="eyebrow">A FAMILIAR HELLO</span>
                  <h2>
                    {{
                      due.length
                        ? `${due.length} 个词句，等你来重逢。`
                        : learned.length
                          ? '记忆正在慢慢扎根。'
                          : '先相识，再重逢。'
                    }}
                  </h2>
                  <p>
                    {{
                      due.length
                        ? '用几分钟巩固记忆。每轮最多 10 个，答错的会再练一次。'
                        : learned.length
                          ? '现在没有到期词句，可以继续学习新课。'
                          : '完成第一课后，这里会为你安排间隔复习。'
                    }}
                  </p>
                  <button
                    v-if="due.length"
                    class="primary-button"
                    type="button"
                    @click="startReview"
                  >
                    开始复习 · {{ Math.min(10, due.length) }} 个词句<LanguageIcon
                      name="arrow"
                    /></button
                  ><button v-else class="secondary-button" type="button" @click="navigate('learn')">
                    回到学习路径<LanguageIcon name="arrow" /></button
                  ><small v-if="!due.length && Number.isFinite(nextDue)"
                    >下次复习：{{
                      new Intl.DateTimeFormat('zh-CN', {
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      }).format(nextDue)
                    }}</small
                  >
                </div>
              </section>
              <div class="review-principle">
                <LanguageIcon name="sun" />
                <p>
                  答对后，复习间隔会逐步延长至 2、4、8 天，最长 30 天；答错后先重练，再从 1 天开始。
                </p>
              </div>
              <section v-if="due.length" class="content-section">
                <div class="section-heading">
                  <h2>本次待复习</h2>
                  <span>{{ due.length }} 个词句</span>
                </div>
                <div class="review-preview">
                  <div v-for="term in due.slice(0, 10)" :key="term.id">
                    <span lang="en">{{ term.en }}</span><span>{{ term.zh }}</span>
                  </div>
                </div>
                <p v-if="due.length > 10" class="muted-note">
                  完成本轮后，还可以继续复习剩余 {{ due.length - 10 }} 个词句。
                </p>
              </section>
              <section class="content-section">
                <div class="section-heading">
                  <h2>多留意一下</h2>
                  <span>{{ mistakes.length }} 个曾答错的词句</span>
                </div>
                <div v-if="mistakes.length" class="word-list">
                  <article v-for="term in mistakes" :key="term.id" class="word-row">
                    <div>
                      <strong lang="en">{{ term.en }}</strong
                      ><span>{{ term.zh }} · 曾错 {{ saved.reviews[term.id]!.mistakes }} 次</span>
                    </div>
                    <span class="word-status">{{ reviewLabel(term.id) }}</span
                    ><button
                      class="icon-button"
                      type="button"
                      :aria-label="`朗读 ${term.en}`"
                      @click="speak(term.en)"
                    >
                      <LanguageIcon name="sound" />
                    </button>
                  </article>
                </div>
                <div v-else class="quiet-empty">
                  <LanguageIcon name="leaf" />
                  <p>每一次尝试都会有收获。需要留意的表达，会出现在这里。</p>
                </div>
              </section>
            </template>

            <template v-else-if="page === 'words'">
              <div class="wordbook-toolbar">
                <label class="word-search"
                  ><LanguageIcon name="search" /><input
                    v-model="query"
                    type="search"
                    placeholder="搜索英文或中文含义"
                    aria-label="搜索全部阶段词句" /></label
                ><span>{{ filteredWords.length }} / {{ allTerms.length }} 个词句</span>
              </div>
              <label class="word-stage-filter"
                ><span>词汇阶段</span
                ><select v-model="wordStage" aria-label="选择词汇阶段">
                  <option value="">全部 10 个阶段</option>
                  <option v-for="item in chapters" :key="item.id" :value="item.id">
                    {{ item.minScore }}–{{ item.maxScore }} 分 · {{ item.title }}
                  </option>
                </select></label
              >
              <div class="word-filters" role="group" aria-label="词句筛选">
                <button
                  v-for="filter in [
                    { id: 'all', name: '全部词句' },
                    { id: 'learned', name: '已经学过' },
                    { id: 'bookmarks', name: '我的收藏' },
                    { id: 'mistakes', name: '曾经答错' },
                  ]"
                  :key="filter.id"
                  type="button"
                  :aria-pressed="wordFilter === filter.id"
                  :class="{ selected: wordFilter === filter.id }"
                  @click="wordFilter = filter.id"
                >
                  {{ filter.name }}
                </button>
              </div>
              <div v-if="filteredWords.length" class="word-list">
                <article v-for="term in visibleWords" :key="term.id" class="word-entry">
                  <div class="word-row">
                    <button
                      class="word-expand"
                      type="button"
                      :aria-expanded="expandedWord === term.id"
                      @click="expandedWord = expandedWord === term.id ? '' : term.id"
                    >
                      <strong lang="en">{{ term.en }}</strong
                      ><span>{{ term.zh }} <small lang="en">{{ term.ipa }}</small></span></button
                    ><span class="word-status"
                      >{{ termChapters.get(term.id)?.title }}<br />{{ reviewLabel(term.id) }}</span
                    ><button
                      class="icon-button"
                      type="button"
                      :aria-label="`朗读 ${term.en}`"
                      @click="speak(term.en)"
                    >
                      <LanguageIcon name="sound" /></button
                    ><button
                      class="icon-button"
                      type="button"
                      :aria-label="
                        saved.bookmarks.includes(term.id)
                          ? `取消收藏 ${term.en}`
                          : `收藏 ${term.en}`
                      "
                      :aria-pressed="saved.bookmarks.includes(term.id)"
                      @click="bookmark(term.id)"
                    >
                      <LanguageIcon name="star" />
                    </button>
                  </div>
                  <div v-if="expandedWord === term.id" class="word-example">
                    <p lang="en">{{ term.example }}</p>
                    <p>{{ term.translation }}</p>
                    <button class="text-button" type="button" @click="speak(term.example)">
                      <LanguageIcon name="sound" />朗读例句
                    </button>
                  </div>
                </article>
              </div>
              <nav v-if="filteredWords.length" class="word-pagination" aria-label="词库分页">
                <span role="status">第 {{ wordPage }} / {{ wordPageCount }} 页 · 每页 24 词句</span>
                <div>
                  <button type="button" :disabled="wordPage <= 1" @click="wordPage--">上一页</button
                  ><button type="button" :disabled="wordPage >= wordPageCount" @click="wordPage++">
                    下一页
                  </button>
                </div>
              </nav>
              <div v-if="!filteredWords.length" class="large-empty">
                <LanguageIcon :name="wordFilter === 'bookmarks' ? 'star' : 'book'" />
                <h2>
                  {{
                    query
                      ? '还没有找到这个表达'
                      : wordFilter === 'bookmarks'
                        ? '留住你喜欢的表达'
                        : wordFilter === 'mistakes'
                          ? '这里还没有错题'
                          : '你的第一句话，马上出发'
                  }}
                </h2>
                <p>
                  {{
                    query
                      ? '换个关键词试试，支持搜索英文和中文。'
                      : wordFilter === 'bookmarks'
                        ? '在学习卡片或词句列表点击星标，即可加入收藏。'
                        : '学习过程中遇见的词句，会自动收录在这里。'
                  }}
                </p>
                <button
                  v-if="!learned.length && !query"
                  class="primary-button"
                  type="button"
                  @click="navigate('learn')"
                >
                  去学第一课<LanguageIcon name="arrow" />
                </button>
              </div>
            </template>

            <template v-else>
              <section class="growth-stats">
                <div>
                  <span>课程分数</span><strong>{{ score }}<small>/ 160</small></strong>
                  <p>{{ scoreStage.title }} · 累计 {{ totalXP }} XP</p>
                </div>
                <div>
                  <span>已完成课程</span
                  ><strong
                    >{{ saved.completed.length }}<small>/ {{ lessons.length }}</small></strong
                  >
                  <p>正在建立表达的底气</p>
                </div>
                <div>
                  <span>连续学习</span><strong>{{ streak }}<small>天</small></strong>
                  <p>{{ streak ? '保持节奏，也记得享受过程' : '今天，就是很好的开始' }}</p>
                </div>
              </section>
              <section class="activity-card">
                <div class="section-heading">
                  <div>
                    <span class="eyebrow">SHOWING UP IS PROGRESS</span>
                    <h2>最近七天</h2>
                  </div>
                  <span>今日 {{ today.xp }} XP</span>
                </div>
                <div class="activity-week">
                  <div
                    v-for="day in week"
                    :key="day.key"
                    :class="{ 'is-today': day.today, 'has-activity': day.xp > 0 }"
                  >
                    <span>周{{ day.label }}</span
                    ><span class="activity-day" :aria-label="`${day.key}，${day.xp} XP`"
                      ><LanguageIcon v-if="day.xp" name="check" /><span v-else>{{
                        day.date
                      }}</span></span
                    ><small>{{ day.xp }} XP</small>
                  </div>
                </div>
              </section>
              <section class="goal-settings">
                <div>
                  <LanguageIcon name="target" />
                  <div>
                    <h2>给自己一个刚好的目标</h2>
                    <p>新课 +20 XP · 重学 +5 XP · 小测首次通过 +30 XP · 到期复习每词 +5 XP</p>
                  </div>
                </div>
                <label
                  ><span>每日目标</span
                  ><select
                    :value="saved.goal"
                    @change="
                      persist({
                        ...saved,
                        goal: Number(($event.target as HTMLSelectElement).value),
                      })
                    "
                  >
                    <option :value="20">20 XP · 轻松起步</option>
                    <option :value="40">40 XP · 稳步前进</option>
                    <option :value="60">60 XP · 多学一点</option>
                  </select></label
                >
              </section>
              <section class="content-section">
                <div class="section-heading">
                  <h2>小小里程碑</h2>
                  <span>慢慢来，总会到达</span>
                </div>
                <div class="milestones">
                  <div :class="{ achieved: saved.completed.length >= 1 }">
                    <LanguageIcon name="sun" />
                    <h3>第一声 Hello</h3>
                    <p>
                      {{ saved.completed.length >= 1 ? '已达成 · 完成第一课' : '完成你的第一节课' }}
                    </p>
                  </div>
                  <div :class="{ achieved: streak >= 3 }">
                    <LanguageIcon name="flame" />
                    <h3>让学习成为日常</h3>
                    <p>当前连续学习 {{ streak }} / 3 天</p>
                  </div>
                  <div :class="{ achieved: courseFinished }">
                    <LanguageIcon name="compass" />
                    <h3>看见更多可能</h3>
                    <p>完成 {{ lessons.length }} 节课程与 {{ units.length }} 次单元小测</p>
                  </div>
                </div>
              </section>
              <div class="local-record-note">
                <LanguageIcon name="layers" />
                <p>
                  学习记录保存在当前浏览器，关闭窗口后仍会保留。暂不支持账户同步；清除浏览器数据会清除记录。
                  0–160 分表示本课程的通关进度，A1–C2 为词汇难度参考，不提供等级认证。
                </p>
              </div>
            </template>
            <p v-if="speechError" class="inline-message" role="status">{{ speechError }}</p>
          </div>
        </main>
      </div>
    </div>
  </OsWindow>
</template>

<style lang="scss" src="./language.scss"></style>
<style lang="scss" src="./reading.scss"></style>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import type {
  LanguageLesson,
  LanguageQuestion,
  LanguageSessionResult,
  LanguageTerm,
  LanguageUnit,
} from '@/tsInterface/index'
import LanguageIcon from './LanguageIcon.vue'
import { isAnswerCorrect, makeQuestions, questionFor } from './learning'
import { useSpeech } from './useSpeech'

const props = defineProps<{
  lesson?: LanguageLesson
  terms: LanguageTerm[]
  review: boolean
  reward: number
  bookmarks: string[]
  suspended: boolean
  checkpoint?: LanguageUnit
}>()
const emit = defineEmits<{
  exit: []
  complete: [result: LanguageSessionResult]
  bookmark: [id: string]
  mistake: [id: string]
  retry: []
}>()
const stage = ref<'learn' | 'practice' | 'complete'>(
  props.review || props.checkpoint ? 'practice' : 'learn',
)
const cardIndex = ref(0)
const queue = ref<LanguageQuestion[]>(
  makeQuestions(props.terms, props.review || !!props.checkpoint),
)
const originalCount = queue.value.length
const questionIndex = ref(0)
const resolved = ref(new Set<string>())
const missedQuestions = ref(new Set<string>())
const missedTerms = ref(new Set<string>())
const response = ref('')
const feedback = ref<'' | 'correct' | 'incorrect'>('')
const leaving = ref(false)
const heading = ref<HTMLElement>()
const answerInput = ref<HTMLInputElement>()
const actionButton = ref<HTMLButtonElement>()
const { supported, speaking, speechError, speak, stop } = useSpeech(() => props.suspended)
const card = computed(() => props.terms[cardIndex.value]!)
const question = computed(() => queue.value[questionIndex.value]!)
const term = computed(() => props.terms.find((item) => item.id === question.value.termId)!)
const progress = computed(() => Math.round((resolved.value.size / originalCount) * 100))
const accuracy = computed(() =>
  Math.round(((originalCount - missedQuestions.value.size) / originalCount) * 100),
)
const passed = computed(() => !props.checkpoint || accuracy.value >= 80)
const questionTitle = computed(() =>
  question.value.type === 'meaning'
    ? '选择正确的中文含义'
    : question.value.type === 'listen'
      ? '听一听，选择你听到的表达'
      : '试着用 English 写出来',
)

async function focusQuestion() {
  await nextTick()
  heading.value?.focus({ preventScroll: true })
}
async function nextCard() {
  stop()
  if (cardIndex.value < props.terms.length - 1) cardIndex.value++
  else stage.value = 'practice'
  await focusQuestion()
}
async function previousCard() {
  if (!cardIndex.value) return
  stop()
  cardIndex.value--
  await focusQuestion()
}
function checkAnswer() {
  if (!response.value.trim() || feedback.value) return
  stop()
  const correct = isAnswerCorrect(response.value, question.value.answer)
  feedback.value = correct ? 'correct' : 'incorrect'
  if (correct) resolved.value.add(question.value.id)
  else {
    missedQuestions.value.add(question.value.id)
    missedTerms.value.add(question.value.termId)
    emit('mistake', question.value.termId)
  }
  nextTick(() => actionButton.value?.focus())
}
async function nextQuestion() {
  if (!feedback.value) return
  if (feedback.value === 'incorrect' && !props.checkpoint)
    queue.value.push({ ...question.value, options: [...question.value.options] })
  stop()
  if (questionIndex.value === queue.value.length - 1) {
    stage.value = 'complete'
    emit('complete', {
      incorrect: [...missedTerms.value],
      correct: originalCount - missedQuestions.value.size,
      total: originalCount,
    })
  } else questionIndex.value++
  feedback.value = ''
  response.value = ''
  await focusQuestion()
}
function useTextQuestion() {
  stop()
  const replacement = questionFor(term.value, 'meaning', props.terms)
  queue.value[questionIndex.value] = { ...replacement, id: question.value.id }
  response.value = ''
  focusQuestion()
}
watch(leaving, (value) => {
  if (value) stop()
})
onMounted(focusQuestion)
</script>

<template>
  <section
    class="lesson-session"
    :aria-label="checkpoint ? `${checkpoint.title}单元小测` : review ? '间隔复习' : lesson?.title"
  >
    <header class="session-header">
      <button
        class="icon-button"
        type="button"
        :aria-label="stage === 'complete' ? '返回学习' : '退出练习'"
        @click="stage === 'complete' ? emit('exit') : (leaving = !leaving)"
      >
        <LanguageIcon name="close" />
      </button>
      <div>
        <span class="eyebrow">{{
          checkpoint ? 'UNIT CHECKPOINT' : review ? 'REVIEW & REMEMBER' : 'A LITTLE EVERY DAY'
        }}</span>
        <p>
          {{
            checkpoint ? `${checkpoint.title} · 单元小测` : review ? '温故，知新。' : lesson?.title
          }}
        </p>
      </div>
      <span class="session-mode">{{
        checkpoint && stage !== 'complete'
          ? '8 题 · 至少答对 7 题'
          : stage === 'learn'
            ? '词句学习'
            : stage === 'complete'
              ? '已完成'
              : '巩固练习'
      }}</span>
    </header>
    <div v-if="leaving && stage !== 'complete'" class="leave-notice" role="alert">
      <p>要暂时离开吗？已记录的错题会保留，本次练习下次需重新开始。</p>
      <div>
        <button class="secondary-button" type="button" @click="leaving = false">继续学习</button
        ><button class="text-button" type="button" @click="emit('exit')">退出练习</button>
      </div>
    </div>
    <div v-else class="session-content">
      <template v-if="stage === 'learn'">
        <div class="session-step">
          <span>先认识几个新表达</span><span>{{ cardIndex + 1 }} / {{ terms.length }}</span>
        </div>
        <div class="progress-track">
          <i :style="{ width: `${((cardIndex + 1) / terms.length) * 100}%` }" />
        </div>
        <article :key="card.id" class="word-flashcard">
          <div class="flashcard-top">
            <span class="pill">NEW EXPRESSION</span
            ><button
              class="icon-button"
              type="button"
              :aria-label="bookmarks.includes(card.id) ? '取消收藏' : '收藏词句'"
              :aria-pressed="bookmarks.includes(card.id)"
              @click="emit('bookmark', card.id)"
            >
              <LanguageIcon name="star" />
            </button>
          </div>
          <h1 ref="heading" tabindex="-1" lang="en">{{ card.en }}</h1>
          <div class="pronunciation">
            <span lang="en">{{ card.ipa }}</span
            ><button
              class="icon-button"
              type="button"
              :aria-label="`朗读 ${card.en}`"
              @click="speak(card.en)"
            >
              <LanguageIcon name="sound" />
            </button>
          </div>
          <p class="word-meaning">{{ card.zh }}</p>
          <div class="example-sentence">
            <span>放进句子里</span>
            <p lang="en">{{ card.example }}</p>
            <p>{{ card.translation }}</p>
            <button class="text-button" type="button" @click="speak(card.example)">
              <LanguageIcon name="sound" /> 朗读例句
            </button>
          </div>
        </article>
        <p v-if="speechError" class="inline-message" role="status">{{ speechError }}</p>
        <p v-if="!supported" class="muted-note">此浏览器不支持朗读，仍可完成全部文字练习。</p>
        <div class="session-actions">
          <button
            class="text-button"
            type="button"
            :disabled="cardIndex === 0"
            @click="previousCard"
          >
            上一个</button
          ><button class="primary-button" type="button" @click="nextCard">
            {{ cardIndex === terms.length - 1 ? '开始练习' : '记住了，下一个'
            }}<LanguageIcon name="arrow" />
          </button>
        </div>
      </template>
      <template v-else-if="stage === 'practice'">
        <div class="session-step">
          <span>{{
            questionIndex >= originalCount ? '再试一次，让记忆更牢固' : '每一次练习，都在进步'
          }}</span><span>已掌握 {{ resolved.size }} / {{ originalCount }} 题</span>
        </div>
        <div
          class="progress-track"
          role="progressbar"
          aria-label="练习进度"
          :aria-valuenow="progress"
          :aria-valuemin="0"
          :aria-valuemax="100"
        >
          <i :style="{ width: `${progress}%` }" />
        </div>
        <form
          :key="`${questionIndex}-${question.type}`"
          class="exercise"
          @submit.prevent="feedback ? nextQuestion() : checkAnswer()"
        >
          <span class="eyebrow">{{
            question.type === 'listen'
              ? 'LISTEN CLOSELY'
              : question.type === 'typing'
                ? 'YOUR TURN TO WRITE'
                : 'MAKE A CONNECTION'
          }}</span>
          <h1 ref="heading" tabindex="-1">{{ questionTitle }}</h1>
          <div v-if="question.type === 'listen'" class="listen-prompt">
            <button
              class="listen-button"
              type="button"
              :aria-label="speaking ? '重新播放英语' : '播放英语'"
              @click="speak(term.en)"
            >
              <LanguageIcon name="sound" />
            </button>
            <button class="text-button" type="button" @click="speak(term.en, true)">
              慢速播放
            </button>
            <button
              v-if="!feedback"
              class="text-button muted-note"
              type="button"
              @click="useTextQuestion"
            >
              无法播放？改做词义题
            </button>
          </div>
          <p v-else class="exercise-prompt" :lang="question.type === 'meaning' ? 'en' : 'zh-CN'">
            {{ question.type === 'meaning' ? term.en : term.zh }}
          </p>
          <p v-if="speechError" class="inline-message" role="status">{{ speechError }}</p>
          <div
            v-if="question.type !== 'typing'"
            class="answer-options"
            role="group"
            aria-label="答案选项"
          >
            <button
              v-for="(option, index) in question.options"
              :key="option"
              type="button"
              :disabled="!!feedback"
              :aria-pressed="response === option"
              :class="{
                chosen: response === option,
                'answer-correct': !!feedback && option === question.answer,
                'answer-incorrect': feedback === 'incorrect' && response === option,
              }"
              @click="response = option"
            >
              <span>{{ String.fromCharCode(65 + index) }}</span>{{ option
              }}<LanguageIcon v-if="feedback && option === question.answer" name="check" />
            </button>
          </div>
          <label v-else class="typing-answer"
            ><span>输入对应的英文表达</span
            ><input
              ref="answerInput"
              v-model="response"
              :disabled="!!feedback"
              type="text"
              lang="en"
              autocomplete="off"
              autocapitalize="none"
              :spellcheck="false"
              placeholder="Type your answer here…"
          /></label>
          <div v-if="feedback" class="answer-feedback" :class="feedback" role="status">
            <strong>{{
              feedback === 'correct' ? '答对了，做得不错！' : '没关系，一起再记一遍'
            }}</strong>
            <p><span lang="en">{{ term.en }}</span> · {{ term.zh }}</p>
            <p v-if="feedback === 'incorrect'">
              {{ checkpoint ? '已加入错题，测验后可以去复习。' : '这道题会在稍后再练一次。' }}
            </p>
          </div>
          <div class="session-actions">
            <span class="muted-note">{{
              feedback
                ? ''
                : question.type === 'typing'
                  ? '大小写和句末标点不影响判断'
                  : '选择答案后，点击检查'
            }}</span
            ><button
              ref="actionButton"
              class="primary-button"
              type="submit"
              :disabled="!response.trim()"
            >
              {{ feedback ? '继续' : '检查答案' }}<LanguageIcon name="arrow" />
            </button>
          </div>
        </form>
      </template>
      <div v-else class="session-complete">
        <div class="completion-emblem"><LanguageIcon name="leaf" /></div>
        <span class="eyebrow">SMALL STEPS, REAL PROGRESS</span>
        <h1 ref="heading" tabindex="-1">
          {{
            checkpoint
              ? passed
                ? '这一站，顺利通过！'
                : '再巩固一下，就更有把握。'
              : review
                ? '熟悉的，又记牢了一点。'
                : '又向前迈进了一小步。'
          }}
        </h1>
        <p>
          {{
            checkpoint
              ? passed
                ? '单元已通关，可以前往下一站了。'
                : '单元小测需要至少 80% 正确率。先温习错题，准备好后随时重试。'
              : review
                ? '复习词句已安排下一次见面的时间。'
                : '课程已完成。带上新表达，继续探索吧。'
          }}
        </p>
        <div class="completion-stats">
          <div><strong>+{{ reward }}</strong><span>获得 XP</span></div>
          <div><strong>{{ accuracy }}%</strong><span>首次作答正确率</span></div>
          <div>
            <strong>{{ terms.length }}</strong
            ><span>{{ checkpoint ? '测验词句' : review ? '复习词句' : '学习词句' }}</span>
          </div>
        </div>
        <div v-if="lesson" class="learning-tip">
          <LanguageIcon name="sun" />
          <div>
            <strong>带走一个小知识</strong>
            <p>{{ lesson.tip }}</p>
          </div>
        </div>
        <button
          v-if="checkpoint && !passed"
          class="secondary-button checkpoint-retry"
          type="button"
          @click="emit('retry')"
        >
          再试一次
        </button>
        <button class="primary-button" type="button" @click="emit('exit')">
          {{ review ? '返回复习' : '返回学习路径' }}<LanguageIcon name="arrow" />
        </button>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type {
  LanguageDailyTask,
  LanguageLesson,
  LanguageProgress,
  LanguageUnit,
} from '@/tsInterface/index'
import { allTerms, chapters, lessons, units } from './curriculum'
import { currentStreak, dayKey, dueTerms, isCheckpointUnlocked, isLessonUnlocked } from './learning'
import { courseScore, dailyTasks, nextStep, stageForScore, weeklyActivity } from './journey'
import LanguageIcon from './LanguageIcon.vue'

const props = defineProps<{ progress: LanguageProgress; now: number }>()
const emit = defineEmits<{
  lesson: [lesson: LanguageLesson]
  checkpoint: [unit: LanguageUnit]
  review: [ids: string[]]
  update: [progress: LanguageProgress]
}>()
const step = computed(() => nextStep(props.progress))
const score = computed(() => courseScore(props.progress))
const scoreStage = computed(() => stageForScore(score.value))
const initialStep = step.value
const selectedChapter = ref(
  initialStep.kind === 'complete'
    ? chapters.length - 1
    : Math.max(
        0,
        chapters.findIndex((chapter) =>
          chapter.units.some((unit) => unit.id === initialStep.unit.id),
        ),
      ),
)
const chapter = computed(() => chapters[selectedChapter.value]!)
const tasks = computed(() => dailyTasks(props.progress, props.now))
const today = computed(
  () => props.progress.days[dayKey(new Date(props.now))] ?? { xp: 0, lessons: 0, reviews: 0 },
)
const goalPercent = computed(() =>
  Math.min(100, Math.round((today.value.xp / props.progress.goal) * 100)),
)
const week = computed(() => weeklyActivity(props.progress, new Date(props.now)))
const activeDays = computed(() => week.value.filter((day) => day.xp > 0).length)
const due = computed(() => dueTerms(props.progress, props.now))
const currentTask = computed(() => tasks.value.find((task) => !task.done && !task.locked))
const finished = computed(
  () =>
    props.progress.checkpoints.length === units.length &&
    props.progress.completed.length === lessons.length,
)
const learningDays = computed(() =>
  Math.ceil(
    ((lessons.length - props.progress.completed.length) * 20 +
      (units.length - props.progress.checkpoints.length) * 30) /
      props.progress.goal,
  ),
)
const heading = computed(
  () =>
    currentTask.value?.title ??
    (finished.value
      ? '新的表达，已经在你手里。'
      : goalPercent.value >= 100
        ? '今天的进步，已经记下。'
        : '下一小步，就从这里开始。'),
)

function runTask(task: LanguageDailyTask) {
  if (task.done || task.locked) return
  if (task.kind === 'review') emit('review', task.target.split(','))
  else if (task.kind === 'checkpoint') {
    const unit = units.find((item) => item.id === task.target)
    if (unit) emit('checkpoint', unit)
  } else {
    const lesson = lessons.find((item) => item.id === task.target)
    if (lesson) emit('lesson', lesson)
  }
}
function continueJourney() {
  if (currentTask.value) return runTask(currentTask.value)
  const next = step.value
  if (next.kind === 'lesson') emit('lesson', next.lesson)
  else if (next.kind === 'checkpoint') emit('checkpoint', next.unit)
  else if (due.value.length)
    emit(
      'review',
      due.value.slice(0, 10).map((term) => term.id),
    )
  else emit('lesson', lessons[0]!)
}
function setGoal(goal: number) {
  emit('update', { ...props.progress, goal })
}
function setWeeklyDays(event: Event) {
  emit('update', {
    ...props.progress,
    weeklyDays: Number((event.target as HTMLSelectElement).value),
  })
}
function chapterProgress(index: number) {
  return chapters[index]!.units.filter((unit) => props.progress.checkpoints.includes(unit.id))
    .length
}
</script>

<template>
  <div class="learning-journey">
    <section class="journey-banner">
      <div class="journey-banner-copy">
        <span class="journey-kicker"><i /> YOUR NEXT LITTLE ADVENTURE</span>
        <h2>{{ heading }}</h2>
        <p>
          {{
            currentTask?.detail ??
            (finished
              ? '保持复习，让英语慢慢成为生活的一部分。'
              : '跟着自己的节奏，向更自在的英语表达出发。')
          }}
        </p>
        <button class="primary-button" type="button" @click="continueJourney">
          {{
            currentTask
              ? '开始今日任务'
              : finished
                ? due.length
                  ? '复习到期词句'
                  : '温习第一课'
                : '继续探索'
          }}<LanguageIcon name="arrow" />
        </button>
        <span class="banner-caption"
          >{{ lessons.length }} 节短课 · {{ units.length }} 次单元小测 ·
          {{ allTerms.length }} 个实用词句</span
        >
      </div>
      <svg class="journey-landscape" viewBox="0 0 280 210" fill="none" aria-hidden="true">
        <circle cx="208" cy="43" r="23" fill="currentColor" opacity=".28" />
        <path d="M6 168 77 49l59 80 40-60 95 99H6Z" fill="currentColor" opacity=".13" />
        <path d="m54 168 72-95 73 95H54Z" fill="currentColor" opacity=".22" />
        <path d="M22 188h239" stroke="currentColor" stroke-width="2" opacity=".45" />
        <path
          d="M105 188c-58-35 95-25 54-54s-61-5-44-37"
          stroke="currentColor"
          stroke-width="10"
          stroke-linecap="round"
          opacity=".65"
        />
        <path
          d="M115 99V39m0 0c21-19 34 16 55-1v35c-21 17-34-18-55 1V39Z"
          stroke="currentColor"
          stroke-width="3"
          stroke-linejoin="round"
        />
        <path
          d="m34 99 3-8 3 8 8 3-8 3-3 8-3-8-8-3 8-3Zm192 23 2-6 3 6 6 3-6 2-3 6-2-6-6-2 6-3Z"
          fill="currentColor"
        />
      </svg>
    </section>

    <section class="course-score-card" aria-label="课程分数与当前阶段">
      <div>
        <span class="eyebrow">YOUR COURSE SCORE</span
        ><strong>{{ score }}<small> / 160</small></strong>
      </div>
      <div class="course-score-detail">
        <p>
          <strong>{{ scoreStage.title }}</strong
          ><span
            >{{ scoreStage.minScore }}–{{ scoreStage.maxScore }} 分 ·
            {{ progress.checkpoints.length }} / {{ units.length }} 单元通关</span
          >
        </p>
        <div
          class="progress-track"
          role="progressbar"
          aria-label="课程分数"
          :aria-valuenow="score"
          :aria-valuemin="0"
          :aria-valuemax="160"
        >
          <i :style="{ width: `${(score / 160) * 100}%` }" />
        </div>
        <small>按连续通关进度计算，与 XP 分开记录。阶段为课程难度参考。</small>
      </div>
    </section>
    <div class="journey-workspace">
      <section class="journey-route" aria-labelledby="journey-route-title">
        <div class="route-title">
          <div>
            <span class="eyebrow">YOUR LEARNING PATH</span>
            <h2 id="journey-route-title">一站一站，走向更远</h2>
          </div>
          <span>{{ progress.completed.length }} / {{ lessons.length }} 课</span>
        </div>
        <div class="chapter-switch" role="group" aria-label="选择学习阶段">
          <button
            v-for="(item, index) in chapters"
            :key="item.id"
            type="button"
            :aria-pressed="selectedChapter === index"
            :class="{ selected: selectedChapter === index }"
            @click="selectedChapter = index"
          >
            <span>阶段 {{ String(index + 1).padStart(2, '0') }}</span
            ><strong>{{ item.title }}</strong
            ><span class="chapter-score-range">{{ item.minScore }}–{{ item.maxScore }} 分</span
            ><small
              >{{
                item.units.flatMap((unit) => unit.lessons).flatMap((lesson) => lesson.terms).length
              }}
              词句 · {{ chapterProgress(index) }} / {{ item.units.length }} 单元</small
            >
          </button>
        </div>
        <div class="chapter-summary">
          <LanguageIcon name="compass" />
          <p><strong>{{ chapter.subtitle }}</strong><span>{{ chapter.outcome }}</span></p>
        </div>
        <ol class="journey-units">
          <li
            v-for="unit in chapter.units"
            :key="unit.id"
            class="journey-unit"
            :class="{
              'is-current': step.kind !== 'complete' && step.unit.id === unit.id,
              'is-passed': progress.checkpoints.includes(unit.id),
            }"
          >
            <div class="journey-unit-heading">
              <span class="unit-number">{{
                String(units.findIndex((item) => item.id === unit.id) + 1).padStart(2, '0')
              }}</span>
              <div>
                <h3>{{ unit.title }}</h3>
                <p>{{ unit.description }}</p>
              </div>
              <span class="unit-state"
                ><LanguageIcon
                  :name="progress.checkpoints.includes(unit.id) ? 'check' : unit.icon"
                />{{
                  progress.checkpoints.includes(unit.id)
                    ? '已通关'
                    : step.kind !== 'complete' && step.unit.id === unit.id
                      ? '当前单元'
                      : '待探索'
                }}</span
              >
            </div>
            <ol class="journey-stops">
              <li v-for="(lesson, index) in unit.lessons" :key="lesson.id">
                <button
                  type="button"
                  :disabled="!isLessonUnlocked(progress, lesson.id)"
                  :class="{
                    'stop-complete': progress.completed.includes(lesson.id),
                    'stop-current': step.kind === 'lesson' && step.lesson.id === lesson.id,
                  }"
                  :aria-current="
                    step.kind === 'lesson' && step.lesson.id === lesson.id ? 'step' : undefined
                  "
                  @click="emit('lesson', lesson)"
                >
                  <span class="route-node"
                    ><LanguageIcon
                      :name="
                        progress.completed.includes(lesson.id)
                          ? 'check'
                          : isLessonUnlocked(progress, lesson.id)
                            ? 'star'
                            : 'lock'
                      "
                  /></span>
                  <span class="route-stop-copy"
                    ><small>LESSON {{ index + 1 }} · 约 5 分钟</small
                    ><strong>{{ lesson.title }}</strong><span>{{ lesson.subtitle }}</span></span
                  >
                  <span class="stop-status">{{
                    progress.completed.includes(lesson.id)
                      ? '再练习'
                      : isLessonUnlocked(progress, lesson.id)
                        ? '开始'
                        : index === 0 && unit.id !== units[0]!.id
                          ? '通过上一单元小测解锁'
                          : '完成上一课解锁'
                  }}</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  class="checkpoint-stop"
                  :class="{
                    'stop-complete': progress.checkpoints.includes(unit.id),
                    'stop-current': step.kind === 'checkpoint' && step.unit.id === unit.id,
                  }"
                  :disabled="!isCheckpointUnlocked(progress, unit.id)"
                  @click="emit('checkpoint', unit)"
                >
                  <span class="route-node"
                    ><LanguageIcon
                      :name="
                        progress.checkpoints.includes(unit.id)
                          ? 'check'
                          : isCheckpointUnlocked(progress, unit.id)
                            ? 'flag'
                            : 'lock'
                      "
                  /></span>
                  <span class="route-stop-copy"
                    ><small>UNIT CHECKPOINT</small><strong>单元小测</strong
                    ><span>8 道题 · 至少答对 7 题通关</span></span
                  >
                  <span class="stop-status">{{
                    progress.checkpoints.includes(unit.id)
                      ? '已通过 · 可重测'
                      : isCheckpointUnlocked(progress, unit.id)
                        ? '+30 XP'
                        : '完成本单元两课解锁'
                  }}</span>
                </button>
              </li>
            </ol>
          </li>
        </ol>
        <div class="journey-course-note">
          <LanguageIcon name="leaf" />
          <p>
            以中文学习英语 · A1–C2 分级词汇<br />到「我的词句」浏览全部阶段词库，结合分级阅读练习应用。
          </p>
        </div>
      </section>

      <aside class="journey-planner" aria-label="我的学习计划">
        <section class="planner-card daily-planner">
          <div class="planner-heading">
            <h2>今天的一小步</h2>
            <span>{{
              new Intl.DateTimeFormat('zh-CN', { month: 'long', day: 'numeric' }).format(now)
            }}</span>
          </div>
          <div class="planner-xp">
            <strong>{{ today.xp }}<small> / {{ progress.goal }} XP</small></strong
            ><LanguageIcon :name="goalPercent >= 100 ? 'check' : 'target'" />
          </div>
          <div
            class="progress-track"
            role="progressbar"
            aria-label="每日经验目标"
            :aria-valuenow="Math.min(today.xp, progress.goal)"
            :aria-valuemin="0"
            :aria-valuemax="progress.goal"
          >
            <i :style="{ width: `${goalPercent}%` }" />
          </div>
          <p class="planner-status" role="status">
            {{
              goalPercent >= 100
                ? '今日目标已达成，给自己一个赞！'
                : `还差 ${progress.goal - today.xp} XP，按自己的节奏来。`
            }}
          </p>
          <ol class="daily-task-list">
            <li v-for="(task, index) in tasks" :key="task.id">
              <button
                type="button"
                :disabled="task.done || task.locked"
                :class="{ 'task-done': task.done }"
                @click="runTask(task)"
              >
                <span class="task-number"
                  ><LanguageIcon v-if="task.done" name="check" /><span v-else>{{
                    index + 1
                  }}</span></span
                >
                <span
                  ><strong>{{ task.title }}</strong
                  ><small>{{
                    task.done
                      ? '已完成'
                      : task.locked
                        ? '完成前置任务后解锁'
                        : `${task.detail} · 约 ${task.minutes} 分钟`
                  }}</small></span
                >
                <LanguageIcon v-if="!task.done" :name="task.locked ? 'lock' : 'arrow'" />
              </button>
            </li>
          </ol>
          <p v-if="!tasks.length" class="planner-status">
            今天的目标已完成，也可以自由探索学习路线。
          </p>
          <button
            v-if="currentTask"
            type="button"
            class="primary-button planner-start"
            @click="runTask(currentTask)"
          >
            继续今日计划<LanguageIcon name="arrow" />
          </button>
          <p
            v-if="tasks.length && tasks.every((task) => task.done) && goalPercent < 100"
            class="planner-status"
          >
            今日任务已完成。继续温习课程或复习到期词句，可以积累更多 XP。
          </p>
        </section>

        <section class="planner-card">
          <div class="planner-heading">
            <h2>找到你的节奏</h2>
            <LanguageIcon name="clock" />
          </div>
          <div class="plan-intensities" role="group" aria-label="每日学习强度">
            <button
              v-for="(label, index) in ['轻松', '稳步', '专注']"
              :key="label"
              type="button"
              :aria-pressed="progress.goal === (index + 1) * 20"
              :class="{ selected: progress.goal === (index + 1) * 20 }"
              @click="setGoal((index + 1) * 20)"
            >
              <strong>{{ (index + 1) * 5 }}<small> 分钟</small></strong
              ><span>{{ label }} · {{ (index + 1) * 20 }} XP</span>
            </button>
          </div>
          <label class="weekly-target"
            ><span>每周学习目标</span
            ><select :value="progress.weeklyDays" @change="setWeeklyDays">
              <option :value="3">3 天 / 周</option>
              <option :value="5">5 天 / 周</option>
              <option :value="7">7 天 / 周</option>
            </select></label
          >
          <p class="plan-estimate">
            每日分钟数为新课学习参考；重学与复习所需时间随任务变化。
            {{
              learningDays
                ? `按当前 XP 目标，路线约需 ${learningDays} 个学习日（约 ${Math.ceil(learningDays / progress.weeklyDays)} 周）。`
                : '全部阶段已通关，继续保持复习习惯吧。'
            }}
            时间为估算，可随时调整。
          </p>
        </section>

        <section class="planner-card weekly-planner">
          <div class="planner-heading">
            <h2>这一周，也在前进</h2>
            <span>{{ activeDays }} / {{ progress.weeklyDays }} 天</span>
          </div>
          <div class="planner-week">
            <div
              v-for="day in week"
              :key="day.key"
              :class="{
                'week-today': day.today,
                'week-active': day.xp > 0,
                'week-future': day.future,
              }"
            >
              <span>{{ day.label }}</span
              ><span :aria-label="`${day.key}，${day.xp} XP`"
                ><LanguageIcon v-if="day.xp" name="check" /><i v-else
              /></span>
            </div>
          </div>
          <p>
            <LanguageIcon name="flame" /><span
              >已连续学习 <strong>{{ currentStreak(progress, new Date(now)) }}</strong> 天</span
            >
          </p>
          <p v-if="activeDays >= progress.weeklyDays" class="week-success">
            本周目标已完成，继续保持！
          </p>
        </section>
        <p class="journey-storage-note">
          <LanguageIcon name="layers" />计划和进度保存在本机浏览器，可在下次打开时继续。
        </p>
      </aside>
    </div>
  </div>
</template>

<style lang="scss" src="./journey.scss"></style>

import type { LanguageDailyTask, LanguageProgress } from '@/tsInterface/index'
import { chapters, lessons, units } from './curriculum'
import { dayKey, dueTerms, isLessonUnlocked, isCheckpointUnlocked } from './learning'

export function stageForScore(score: number) {
  const bounded = Number.isFinite(score) ? Math.max(0, Math.min(160, score)) : 0
  return (
    chapters.find((chapter) => bounded >= chapter.minScore && bounded < chapter.maxScore) ??
    chapters[chapters.length - 1]!
  )
}

// This is route completion, independent of XP and repeat practice rewards.
export function courseScore(progress: LanguageProgress): number {
  for (const chapter of chapters) {
    let passed = 0
    for (const unit of chapter.units) {
      if (!progress.checkpoints.includes(unit.id))
        return Math.floor(
          chapter.minScore +
            (passed / chapter.units.length) * (chapter.maxScore - chapter.minScore),
        )
      passed++
    }
  }
  return 160
}

export function nextStep(progress: LanguageProgress) {
  for (const unit of units) {
    const lesson = unit.lessons.find((item) => !progress.completed.includes(item.id))
    if (lesson) return { kind: 'lesson' as const, lesson, unit }
    if (!progress.checkpoints.includes(unit.id)) return { kind: 'checkpoint' as const, unit }
  }
  return { kind: 'complete' as const }
}

// A dated snapshot keeps today's route stable as completed lessons unlock new ones.
export function createDailyPlan(
  progress: LanguageProgress,
  now = Date.now(),
): NonNullable<LanguageProgress['dailyPlan']> {
  const date = dayKey(new Date(now))
  const day = progress.days[date] ?? { xp: 0, lessons: 0, reviews: 0 }
  const tasks: LanguageDailyTask[] = []
  let remaining = Math.max(0, progress.goal - day.xp)
  let projected = {
    ...progress,
    completed: [...progress.completed],
    checkpoints: [...progress.checkpoints],
  }
  const due = dueTerms(progress, now).slice(0, Math.min(4, Math.ceil(remaining / 5)))
  if (due.length) {
    tasks.push({
      id: 'review',
      kind: 'review',
      title: '先和老朋友打个招呼',
      detail: `复习 ${due.length} 个到期词句 · +${due.length * 5} XP`,
      minutes: Math.max(1, due.length),
      target: due.map((term) => term.id).join(','),
      baseline: 0,
      done: false,
      locked: false,
    })
    remaining -= due.length * 5
  }
  while (remaining > 0 && tasks.length < 12) {
    const step = nextStep(projected)
    if (step.kind === 'lesson') {
      tasks.push({
        id: `lesson-${step.lesson.id}`,
        kind: 'lesson',
        title: step.lesson.title,
        detail: `${step.lesson.subtitle} · +20 XP`,
        minutes: 5,
        target: step.lesson.id,
        baseline: 0,
        done: false,
        locked: false,
      })
      projected = { ...projected, completed: [...projected.completed, step.lesson.id] }
      remaining -= 20
    } else if (step.kind === 'checkpoint') {
      tasks.push({
        id: `checkpoint-${step.unit.id}`,
        kind: 'checkpoint',
        title: '检验这一小段旅程',
        detail: `${step.unit.title} · 首次通过 +30 XP`,
        minutes: 5,
        target: step.unit.id,
        baseline: 0,
        done: false,
        locked: false,
      })
      projected = { ...projected, checkpoints: [...projected.checkpoints, step.unit.id] }
      remaining -= 30
    } else {
      const lesson = lessons[(day.lessons + tasks.length) % lessons.length]!
      tasks.push({
        id: `practice-${tasks.length}`,
        kind: 'practice',
        title: `再练一遍：${lesson.title}`,
        detail: '温习已学课程 · +5 XP',
        minutes: 5,
        target: lesson.id,
        baseline:
          day.lessons +
          tasks.filter((task) => task.kind === 'practice' || task.kind === 'lesson').length,
        done: false,
        locked: false,
      })
      remaining -= 5
    }
  }
  return { revision: 2, date, goal: progress.goal, tasks }
}

export function dailyTasks(progress: LanguageProgress, now = Date.now()): LanguageDailyTask[] {
  const date = dayKey(new Date(now))
  const plan =
    progress.dailyPlan?.date === date && progress.dailyPlan.goal === progress.goal
      ? progress.dailyPlan
      : createDailyPlan(progress, now)
  return plan.tasks.map((task) => ({
    ...task,
    done:
      task.done ||
      (task.kind === 'lesson'
        ? progress.completed.includes(task.target)
        : task.kind === 'checkpoint'
          ? progress.checkpoints.includes(task.target)
          : task.kind === 'review'
            ? task.target.split(',').every((id) => (progress.reviews[id]?.due ?? 0) > now)
            : (progress.days[date]?.lessons ?? 0) > task.baseline),
    locked:
      task.kind === 'practice'
        ? !isLessonUnlocked(progress, task.target) ||
          (progress.days[date]?.lessons ?? 0) < task.baseline
        : task.kind === 'lesson'
          ? !isLessonUnlocked(progress, task.target)
          : task.kind === 'checkpoint'
            ? !isCheckpointUnlocked(progress, task.target)
            : false,
  }))
}

export function weeklyActivity(progress: LanguageProgress, now = new Date()) {
  const monday = new Date(now)
  monday.setHours(0, 0, 0, 0)
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7))
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(monday)
    date.setDate(date.getDate() + index)
    const key = dayKey(date)
    return {
      key,
      label: ['一', '二', '三', '四', '五', '六', '日'][index]!,
      xp: progress.days[key]?.xp ?? 0,
      today: key === dayKey(now),
      future: date > now,
    }
  })
}

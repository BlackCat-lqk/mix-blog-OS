import type { LanguageProgress, LanguageQuestion, LanguageTerm } from '@/tsInterface/index'
import { allTerms, lessons, units } from './curriculum'

export const LANGUAGE_STORAGE_KEY = 'mix-os-language-v1'
const DAY = 86_400_000
const lessonIds = new Set(lessons.map((lesson) => lesson.id))
const termIds = new Set(allTerms.map((term) => term.id))

export function emptyProgress(): LanguageProgress {
  return {
    version: 1,
    goal: 20,
    weeklyDays: 5,
    checkpoints: [],
    completed: [],
    bookmarks: [],
    reviews: {},
    days: {},
  }
}

export function dayKey(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export function loadProgress(storage?: Pick<Storage, 'getItem'>): {
  progress: LanguageProgress
  error: string
} {
  try {
    const raw = (storage ?? localStorage).getItem(LANGUAGE_STORAGE_KEY)
    if (!raw) return { progress: emptyProgress(), error: '' }
    const value = JSON.parse(raw)
    if (
      !value ||
      value.version !== 1 ||
      !Array.isArray(value.completed) ||
      !Array.isArray(value.bookmarks) ||
      !value.reviews ||
      typeof value.reviews !== 'object' ||
      !value.days ||
      typeof value.days !== 'object'
    )
      throw new Error('invalid progress')
    const progress = emptyProgress()
    progress.goal = [20, 40, 60].includes(value.goal) ? value.goal : 20
    progress.completed = [
      ...new Set<string>(
        value.completed.filter((id: unknown) => typeof id === 'string' && lessonIds.has(id)),
      ),
    ]
    progress.weeklyDays = [3, 5, 7].includes(value.weeklyDays) ? value.weeklyDays : 5
    // Existing learners keep their unlocked route when upgrading from the old course.
    progress.checkpoints = Array.isArray(value.checkpoints)
      ? [
          ...new Set<string>(
            value.checkpoints.filter(
              (id: unknown) =>
                typeof id === 'string' &&
                units.some(
                  (unit) =>
                    unit.id === id &&
                    unit.lessons.every((lesson) => progress.completed.includes(lesson.id)),
                ),
            ),
          ),
        ]
      : units
          .filter((unit) => unit.lessons.every((lesson) => progress.completed.includes(lesson.id)))
          .map((unit) => unit.id)
    const plan = value.dailyPlan
    if (
      plan &&
      plan.revision === 2 &&
      typeof plan.date === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(plan.date) &&
      [20, 40, 60].includes(plan.goal) &&
      Array.isArray(plan.tasks) &&
      plan.tasks.length <= 12 &&
      plan.tasks.every((task: unknown) => {
        if (!task || typeof task !== 'object') return false
        const item = task as Record<string, unknown>
        if (
          typeof item.id !== 'string' ||
          typeof item.title !== 'string' ||
          typeof item.detail !== 'string' ||
          typeof item.target !== 'string' ||
          typeof item.done !== 'boolean' ||
          typeof item.locked !== 'boolean' ||
          !Number.isInteger(item.minutes) ||
          Number(item.minutes) < 1 ||
          Number(item.minutes) > 15 ||
          !Number.isInteger(item.baseline) ||
          Number(item.baseline) < 0
        )
          return false
        return item.kind === 'review'
          ? item.target.split(',').length <= 4 &&
              item.target.split(',').every((id) => termIds.has(id))
          : item.kind === 'checkpoint'
            ? units.some((unit) => unit.id === item.target)
            : (item.kind === 'lesson' || item.kind === 'practice') && lessonIds.has(item.target)
      })
    )
      progress.dailyPlan = plan
    progress.bookmarks = [
      ...new Set<string>(
        value.bookmarks.filter((id: unknown) => typeof id === 'string' && termIds.has(id)),
      ),
    ]
    for (const [id, item] of Object.entries(value.reviews)) {
      const review = item as LanguageProgress['reviews'][string] | null
      if (
        termIds.has(id) &&
        review &&
        Number.isFinite(review.due) &&
        review.due > 0 &&
        Number.isInteger(review.interval) &&
        review.interval >= 0 &&
        review.interval <= 30 &&
        Number.isInteger(review.mistakes) &&
        review.mistakes >= 0
      ) {
        progress.reviews[id] = {
          due: review.due,
          interval: review.interval,
          mistakes: review.mistakes,
        }
      }
    }
    for (const [date, item] of Object.entries(value.days)) {
      const day = item as LanguageProgress['days'][string] | null
      if (
        /^\d{4}-\d{2}-\d{2}$/.test(date) &&
        day &&
        [day.xp, day.lessons, day.reviews].every((n) => Number.isInteger(n) && n >= 0)
      ) {
        progress.days[date] = { xp: day.xp, lessons: day.lessons, reviews: day.reviews }
      }
    }
    return { progress, error: '' }
  } catch {
    return {
      progress: emptyProgress(),
      error: '无法读取本机学习记录，暂以新进度开始。请检查浏览器存储设置。',
    }
  }
}

export function saveProgress(progress: LanguageProgress, storage?: Pick<Storage, 'setItem'>): void {
  ;(storage ?? localStorage).setItem(LANGUAGE_STORAGE_KEY, JSON.stringify(progress))
}

export function isLessonUnlocked(progress: LanguageProgress, id: string): boolean {
  const index = lessons.findIndex((lesson) => lesson.id === id)
  if (index < 0) return false
  if (progress.completed.includes(id) || index === 0) return true
  if (!progress.completed.includes(lessons[index - 1]!.id)) return false
  const unitIndex = units.findIndex((unit) => unit.lessons[0]!.id === id)
  return unitIndex <= 0 || progress.checkpoints.includes(units[unitIndex - 1]!.id)
}

export function isCheckpointUnlocked(progress: LanguageProgress, id: string): boolean {
  const unit = units.find((item) => item.id === id)
  return !!unit && unit.lessons.every((lesson) => progress.completed.includes(lesson.id))
}

export function completeCheckpoint(
  progress: LanguageProgress,
  id: string,
  result: { correct: number; total: number },
  now = Date.now(),
): LanguageProgress {
  const unit = units.find((item) => item.id === id)
  const total = unit?.lessons.reduce((sum, lesson) => sum + lesson.terms.length, 0)
  if (
    !unit ||
    !isCheckpointUnlocked(progress, id) ||
    result.total !== total ||
    !Number.isInteger(result.correct) ||
    result.correct < Math.ceil(total! * 0.8) ||
    result.correct > total!
  )
    return progress
  if (progress.checkpoints.includes(id)) return progress
  return addActivity({ ...progress, checkpoints: [...progress.checkpoints, id] }, 30, 0, 0, now)
}

export function dueTerms(progress: LanguageProgress, now = Date.now()): LanguageTerm[] {
  return allTerms
    .filter((term) => progress.reviews[term.id] && progress.reviews[term.id]!.due <= now)
    .sort((a, b) => progress.reviews[a.id]!.due - progress.reviews[b.id]!.due)
}

function addActivity(
  progress: LanguageProgress,
  xp: number,
  lessonCount: number,
  reviewCount: number,
  now: number,
): LanguageProgress {
  const key = dayKey(new Date(now))
  const day = progress.days[key] ?? { xp: 0, lessons: 0, reviews: 0 }
  return {
    ...progress,
    days: {
      ...progress.days,
      [key]: {
        xp: day.xp + xp,
        lessons: day.lessons + lessonCount,
        reviews: day.reviews + reviewCount,
      },
    },
  }
}

export function recordMistake(
  progress: LanguageProgress,
  id: string,
  now = Date.now(),
): LanguageProgress {
  if (!termIds.has(id)) return progress
  return {
    ...progress,
    reviews: {
      ...progress.reviews,
      [id]: {
        due: now,
        interval: 0,
        mistakes: (progress.reviews[id]?.mistakes ?? 0) + 1,
      },
    },
  }
}

export function completeLesson(
  progress: LanguageProgress,
  id: string,
  now = Date.now(),
): LanguageProgress {
  const lesson = lessons.find((item) => item.id === id)
  if (!lesson || !isLessonUnlocked(progress, id)) return progress
  const repeated = progress.completed.includes(id)
  const reviews = { ...progress.reviews }
  for (const term of lesson.terms) {
    // A missed term stays due immediately until explicitly reviewed.
    reviews[term.id] ??= { due: now + DAY, interval: 1, mistakes: 0 }
  }
  return addActivity(
    {
      ...progress,
      reviews,
      completed: repeated ? progress.completed : [...progress.completed, id],
    },
    repeated ? 5 : 20,
    1,
    0,
    now,
  )
}

export function completeReview(
  progress: LanguageProgress,
  ids: string[],
  incorrect: string[],
  now = Date.now(),
): LanguageProgress {
  const reviews = { ...progress.reviews }
  let count = 0
  for (const id of new Set(ids)) {
    const previous = reviews[id]
    if (!termIds.has(id) || !previous || previous.due > now) continue
    const interval = incorrect.includes(id) ? 1 : Math.min(30, Math.max(1, previous.interval * 2))
    reviews[id] = { ...previous, interval, due: now + interval * DAY }
    count++
  }
  return count ? addActivity({ ...progress, reviews }, count * 5, 0, count, now) : progress
}

export function currentStreak(progress: LanguageProgress, now = new Date()): number {
  const cursor = new Date(now)
  if (!progress.days[dayKey(cursor)]?.xp) cursor.setDate(cursor.getDate() - 1)
  let count = 0
  while (progress.days[dayKey(cursor)]?.xp) {
    count++
    cursor.setDate(cursor.getDate() - 1)
  }
  return count
}

export function shuffled<T>(values: readonly T[]): T[] {
  const result = [...values]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j]!, result[i]!]
  }
  return result
}

export function questionFor(
  term: LanguageTerm,
  type: LanguageQuestion['type'],
  pool: LanguageTerm[],
): LanguageQuestion {
  const field = type === 'meaning' ? 'zh' : 'en'
  const alternatives = [
    ...new Set(
      [...pool, ...allTerms].filter((item) => item.id !== term.id).map((item) => item[field]),
    ),
  ].filter((text) => text !== term[field])
  return {
    id: `${term.id}-${type}`,
    termId: term.id,
    type,
    options:
      type === 'typing' ? [] : shuffled([term[field], ...shuffled(alternatives).slice(0, 3)]),
    answer: term[field],
  }
}

export function makeQuestions(terms: LanguageTerm[], review = false): LanguageQuestion[] {
  if (review)
    return shuffled(terms).map((term, index) =>
      questionFor(term, (['meaning', 'listen', 'typing'] as const)[index % 3]!, terms),
    )
  return [
    ...shuffled(terms).map((term) => questionFor(term, 'meaning', terms)),
    ...shuffled(terms).map((term, index) =>
      questionFor(term, index % 2 ? 'typing' : 'listen', terms),
    ),
  ]
}

export function isAnswerCorrect(input: string, answer: string): boolean {
  const normalize = (text: string) =>
    text
      .normalize('NFKC')
      .toLowerCase()
      .trim()
      .replace(/[’‘]/g, "'")
      .replace(/[.,!?;:。！？；：]/g, '')
      .replace(/\s+/g, ' ')
      .replace(/\bfavourite\b/g, 'favorite')
  return normalize(input) === normalize(answer)
}

import { loadProject } from './helpers/modules.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'

const load = (file, imports) => loadProject(`src/views/Language/${file}.ts`, imports)
const vocabulary = load('vocabulary', {
  './vocabulary/a1': load('vocabulary/a1'),
  './vocabulary/a2': load('vocabulary/a2'),
  './vocabulary/b1': load('vocabulary/b1'),
  './vocabulary/b2': load('vocabulary/b2'),
  './vocabulary/advanced': load('vocabulary/advanced'),
})
const curriculum = load('curriculum', { './vocabulary': vocabulary })
const learning = load('learning', { './curriculum': curriculum })
const journey = load('journey', { './curriculum': curriculum, './learning': learning })
const DAY = 86_400_000
const now = new Date(2026, 11, 21, 10).getTime()

test('课程内容完整且无重复标识；每个词句有音标和双语例句', () => {
  assert.equal(curriculum.chapters.length, 10)
  assert.equal(curriculum.units.length, 80)
  assert.equal(curriculum.lessons.length, 160)
  assert.equal(curriculum.allTerms.length, 640)
  assert.equal(new Set(curriculum.allTerms.map((term) => term.id)).size, 640)
  assert.equal(new Set(curriculum.lessons.map((lesson) => lesson.id)).size, 160)
  assert.equal(new Set(curriculum.units.map((unit) => unit.id)).size, 80)
  for (const chapter of curriculum.chapters) {
    assert.equal(chapter.units.length, 8)
    const terms = chapter.units.flatMap((unit) => unit.lessons.flatMap((lesson) => lesson.terms))
    assert.equal(terms.length, 64)
    assert.ok(new Set(terms.map((term) => term.en.toLowerCase())).size >= 60)
    for (const term of terms) assert.equal(curriculum.termChapters.get(term.id).id, chapter.id)
  }
  assert.deepEqual(
    curriculum.chapters.flatMap((chapter) => chapter.units),
    curriculum.units,
  )
  for (const unit of curriculum.units) {
    assert.equal(unit.lessons.length, 2)
    for (const lesson of unit.lessons) assert.ok(lesson.tip.length > 20)
  }
  for (const term of curriculum.allTerms)
    for (const field of ['en', 'zh', 'ipa', 'example', 'translation'])
      assert.ok(term[field]?.trim())
})

test('新用户的学习数据为零；不能跳课，只有完成本课才解锁下一课', () => {
  let progress = learning.emptyProgress()
  assert.deepEqual(progress.completed, [])
  assert.deepEqual(progress.days, {})
  assert.equal(learning.currentStreak(progress, new Date(now)), 0)
  assert.equal(learning.isLessonUnlocked(progress, 'hello'), true)
  assert.equal(learning.isLessonUnlocked(progress, 'introductions'), false)
  assert.equal(learning.isLessonUnlocked(progress, 'unknown'), false)
  assert.equal(learning.completeLesson(progress, 'introductions', now), progress)
  for (const unit of curriculum.units) {
    for (const lesson of unit.lessons) {
      assert.equal(learning.isLessonUnlocked(progress, lesson.id), true)
      progress = learning.completeLesson(progress, lesson.id, now)
    }
    progress = learning.completeCheckpoint(progress, unit.id, { correct: 8, total: 8 }, now)
  }
  assert.equal(progress.completed.length, 160)
  assert.equal(progress.checkpoints.length, 80)
  assert.equal(progress.days[learning.dayKey(new Date(now))].xp, 5600)
  assert.equal(journey.courseScore(progress), 160)
})

test('单元测验必须完成前置课程且达到 80%，首次通过才计分并解锁下一单元', () => {
  let progress = learning.emptyProgress()
  const pass = { correct: 7, total: 8 }
  assert.equal(learning.completeCheckpoint(progress, 'first-words', pass, now), progress)
  for (const id of ['hello', 'introductions']) progress = learning.completeLesson(progress, id, now)
  assert.equal(journey.nextStep(progress).kind, 'checkpoint')
  assert.equal(learning.isLessonUnlocked(progress, 'family'), false)
  for (const result of [
    { correct: 6, total: 8 },
    { correct: 9, total: 8 },
    { correct: 7.5, total: 8 },
    { correct: 1, total: 1 },
    { correct: NaN, total: 8 },
  ])
    assert.equal(learning.completeCheckpoint(progress, 'first-words', result, now), progress)
  progress = learning.completeCheckpoint(progress, 'first-words', pass, now)
  assert.equal(learning.isLessonUnlocked(progress, 'family'), true)
  assert.deepEqual(progress.checkpoints, ['first-words'])
  assert.equal(progress.days[learning.dayKey(new Date(now))].xp, 70)
  assert.equal(learning.completeCheckpoint(progress, 'first-words', pass, now), progress)
})

test('旧版记录迁移保留课程、复习与已解锁路线，不为迁移补发 XP', () => {
  const old = {
    version: 1,
    goal: 40,
    completed: curriculum.foundationUnits
      .slice(0, 6)
      .flatMap((unit) => unit.lessons.map((lesson) => lesson.id)),
    bookmarks: ['hello-1'],
    reviews: { 'hello-1': { due: now, interval: 2, mistakes: 1 } },
    days: { [learning.dayKey(new Date(now))]: { xp: 240, lessons: 12, reviews: 0 } },
  }
  const restored = learning.loadProgress({ getItem: () => JSON.stringify(old) }).progress
  assert.equal(restored.checkpoints.length, 6)
  assert.equal(restored.weeklyDays, 5)
  assert.equal(learning.isLessonUnlocked(restored, 'a1-people-part-1'), true)
  assert.equal(journey.courseScore(restored), 5)
  assert.deepEqual(restored.reviews, old.reviews)
  assert.deepEqual(restored.days, old.days)
  const partial = learning.loadProgress({
    getItem: () => JSON.stringify({ ...old, completed: ['hello'] }),
  }).progress
  assert.deepEqual(partial.checkpoints, [])
  assert.equal(journey.nextStep(partial).lesson.id, 'introductions')
})

test('计划按学习强度安排新课与测验，完成任务和刷新后保留当天路线', () => {
  let progress = { ...learning.emptyProgress(), goal: 60 }
  progress.dailyPlan = journey.createDailyPlan(progress, now)
  assert.deepEqual(
    progress.dailyPlan.tasks.map((task) => task.kind),
    ['lesson', 'lesson', 'checkpoint'],
  )
  assert.equal(journey.dailyTasks(progress, now)[1].locked, true)
  progress = learning.completeLesson(progress, 'hello', now)
  let tasks = journey.dailyTasks(progress, now)
  assert.equal(tasks[0].done, true)
  assert.equal(tasks[1].locked, false)
  assert.equal(tasks[2].locked, true)
  progress = learning.completeLesson(progress, 'introductions', now)
  tasks = journey.dailyTasks(progress, now)
  assert.equal(tasks[2].locked, false)
  const restored = learning.loadProgress({ getItem: () => JSON.stringify(progress) }).progress
  assert.deepEqual(journey.dailyTasks(restored, now), tasks)
  assert.equal(journey.dailyTasks(restored, now + DAY)[0].kind, 'review')
  assert.equal(journey.dailyTasks({ ...restored, goal: 20, dailyPlan: undefined }, now).length, 0)
})

test('每日计划优先复习到期词，未到期词不占任务；复习完成后不会重复出现', () => {
  let progress = learning.completeLesson(learning.emptyProgress(), 'hello', now - DAY)
  progress.dailyPlan = journey.createDailyPlan(progress, now)
  assert.deepEqual(
    progress.dailyPlan.tasks.map((task) => task.kind),
    ['review'],
  )
  assert.equal(progress.dailyPlan.tasks[0].target.split(',').length, 4)
  progress = learning.completeReview(
    progress,
    ['hello-1', 'hello-2', 'hello-3', 'hello-4'],
    [],
    now,
  )
  assert.equal(journey.dailyTasks(progress, now)[0].done, true)
  const tasks = journey.dailyTasks(progress, now)
  progress.dailyPlan.tasks = tasks
  progress = learning.recordMistake(progress, 'hello-1', now)
  assert.equal(journey.dailyTasks(progress, now)[0].done, true)
})

test('全部通关后仍可生成达到目标的复习计划，非法计划字段被丢弃', () => {
  const progress = {
    ...learning.emptyProgress(),
    goal: 60,
    completed: curriculum.lessons.map((lesson) => lesson.id),
    checkpoints: curriculum.units.map((unit) => unit.id),
  }
  assert.equal(journey.nextStep(progress).kind, 'complete')
  progress.dailyPlan = journey.createDailyPlan(progress, now)
  assert.equal(progress.dailyPlan.tasks.length, 12)
  assert.equal(journey.dailyTasks(progress, now)[0].locked, false)
  assert.equal(journey.dailyTasks(progress, now)[1].locked, true)
  const practiced = learning.completeLesson(progress, progress.dailyPlan.tasks[0].target, now)
  assert.equal(journey.dailyTasks(practiced, now)[0].done, true)
  assert.equal(journey.dailyTasks(practiced, now)[1].locked, false)
  const restored = learning.loadProgress({ getItem: () => JSON.stringify(progress) }).progress
  assert.equal(restored.dailyPlan.tasks.length, 12)
  restored.dailyPlan.tasks[0].target = 'invalid'
  restored.weeklyDays = 42
  restored.checkpoints.push('invalid')
  const cleaned = learning.loadProgress({ getItem: () => JSON.stringify(restored) }).progress
  assert.equal(cleaned.dailyPlan, undefined)
  assert.equal(cleaned.weeklyDays, 5)
  assert.equal(cleaned.checkpoints.length, 80)
})

test('十阶段分界连续覆盖 0–160，边界值归入后一阶段，160 保持 C2', () => {
  assert.deepEqual(
    curriculum.chapters.map((stage) => [stage.minScore, stage.maxScore]),
    [
      [0, 10],
      [10, 20],
      [20, 30],
      [30, 60],
      [60, 80],
      [80, 100],
      [100, 115],
      [115, 130],
      [130, 145],
      [145, 160],
    ],
  )
  for (const [index, chapter] of curriculum.chapters.entries()) {
    assert.equal(journey.stageForScore(chapter.minScore).id, chapter.id)
    assert.equal(journey.stageForScore(chapter.maxScore - 0.01).id, chapter.id)
    if (index)
      assert.equal(
        journey.stageForScore(chapter.minScore - 0.01).id,
        curriculum.chapters[index - 1].id,
      )
  }
  assert.equal(journey.stageForScore(160).id, 'c2')
  assert.equal(journey.stageForScore(999).id, 'c2')
  assert.equal(journey.stageForScore(-1).id, 'begin')
  assert.equal(journey.stageForScore(NaN).id, 'begin')
})

test('课程分按连续单元通关推进，重复学习与 XP 不提升阶段，跨阶段与满分可恢复', () => {
  let progress = learning.emptyProgress()
  assert.equal(journey.courseScore(progress), 0)
  progress = learning.completeLesson(progress, 'hello', now)
  progress = learning.completeLesson(progress, 'hello', now)
  assert.equal(journey.courseScore(progress), 0)
  const complete = {
    ...learning.emptyProgress(),
    completed: curriculum.lessons.map((lesson) => lesson.id),
  }
  for (const chapter of curriculum.chapters) {
    complete.checkpoints.push(...chapter.units.map((unit) => unit.id))
    assert.equal(journey.courseScore(complete), chapter.maxScore)
    const restored = learning.loadProgress({ getItem: () => JSON.stringify(complete) }).progress
    assert.equal(journey.courseScore(restored), chapter.maxScore)
  }
  complete.checkpoints = complete.checkpoints.filter((id) => id !== curriculum.units[0].id)
  assert.equal(journey.courseScore(complete), 0, 'Later checkpoints cannot skip an earlier gap')
})

test('扩课保留原 24 课记录，重新生成旧每日计划，不修改收藏与间隔复习', () => {
  const old = {
    ...learning.emptyProgress(),
    completed: curriculum.foundationUnits.flatMap((unit) =>
      unit.lessons.map((lesson) => lesson.id),
    ),
    checkpoints: curriculum.foundationUnits.map((unit) => unit.id),
    bookmarks: ['hello-1'],
    reviews: { 'hello-1': { due: now + DAY, interval: 1, mistakes: 0 } },
    dailyPlan: { date: learning.dayKey(new Date(now)), goal: 20, tasks: [] },
  }
  const restored = learning.loadProgress({ getItem: () => JSON.stringify(old) }).progress
  assert.equal(restored.completed.length, 24)
  assert.equal(restored.checkpoints.length, 12)
  assert.equal(restored.dailyPlan, undefined)
  assert.deepEqual(restored.bookmarks, ['hello-1'])
  assert.deepEqual(restored.reviews, old.reviews)
  assert.equal(journey.nextStep(restored).lesson.id, 'a1-people-part-1')
  assert.equal(journey.createDailyPlan(restored, now).tasks[0].target, 'a1-people-part-1')
})

test('每周活动以本地周一为起点，跨年正确，不统计上周为本周', () => {
  const progress = learning.emptyProgress()
  for (const date of ['2026-12-27', '2026-12-28', '2027-01-01'])
    progress.days[date] = { xp: 20, lessons: 1, reviews: 0 }
  const week = journey.weeklyActivity(progress, new Date(2027, 0, 1, 10))
  assert.equal(week[0].key, '2026-12-28')
  assert.equal(week[6].key, '2027-01-03')
  assert.equal(week.filter((day) => day.xp > 0).length, 2)
  assert.equal(week[4].today, true)
  assert.equal(week[5].future, true)
})

test('完成课程只记录一次；重学获得 5 XP，复习日程不会被重学覆盖', () => {
  const original = learning.emptyProgress()
  const once = learning.completeLesson(original, 'hello', now)
  const twice = learning.completeLesson(once, 'hello', now + 1000)
  assert.deepEqual(original.completed, [])
  assert.deepEqual(twice.completed, ['hello'])
  assert.equal(twice.days[learning.dayKey(new Date(now))].xp, 25)
  assert.equal(twice.reviews['hello-1'].due, now + DAY)
  assert.equal(learning.dueTerms(once, now + DAY - 1).length, 0)
  assert.equal(learning.dueTerms(once, now + DAY).length, 4)
})

test('未完成课程时，错题也会立即保存并安排复习，不提前奖励课程 XP', () => {
  const missed = learning.recordMistake(learning.emptyProgress(), 'hello-1', now)
  assert.equal(missed.reviews['hello-1'].mistakes, 1)
  assert.equal(learning.dueTerms(missed, now).length, 1)
  assert.deepEqual(missed.completed, [])
  assert.deepEqual(missed.days, {})
  const finished = learning.completeLesson(missed, 'hello', now + 10)
  assert.equal(finished.reviews['hello-1'].due, now)
  assert.equal(finished.reviews['hello-2'].due, now + 10 + DAY)
})

test('到期复习逐步延长间隔，答错后回到 1 天，并防止重复计分', () => {
  let progress = learning.completeLesson(learning.emptyProgress(), 'hello', now)
  let time = now + DAY
  for (const interval of [2, 4, 8, 16, 30, 30]) {
    progress = learning.completeReview(progress, ['hello-1', 'hello-1', 'unknown'], [], time)
    assert.equal(progress.reviews['hello-1'].interval, interval)
    assert.equal(progress.reviews['hello-1'].due, time + interval * DAY)
    const before = JSON.stringify(progress)
    assert.equal(JSON.stringify(learning.completeReview(progress, ['hello-1'], [], time)), before)
    time += interval * DAY
  }
  progress = learning.recordMistake(progress, 'hello-1', time)
  progress = learning.completeReview(progress, ['hello-1'], ['hello-1'], time)
  assert.equal(progress.reviews['hello-1'].interval, 1)
  assert.equal(progress.reviews['hello-1'].due, time + DAY)
  assert.equal(progress.reviews['hello-1'].mistakes, 1)
})

test('题目覆盖词义、听辨、拼写，正确答案始终存在且选项不重复', () => {
  for (const lesson of curriculum.lessons) {
    const questions = learning.makeQuestions(lesson.terms)
    assert.equal(questions.length, 8)
    assert.equal(new Set(questions.map((q) => q.id)).size, 8)
    assert.deepEqual(
      new Set(questions.map((q) => q.type)),
      new Set(['meaning', 'listen', 'typing']),
    )
    for (const question of questions) {
      assert.ok(lesson.terms.some((term) => term.id === question.termId))
      if (question.type === 'typing') assert.deepEqual(question.options, [])
      else {
        assert.equal(question.options.length, 4)
        assert.equal(new Set(question.options).size, 4)
        assert.ok(question.options.includes(question.answer))
      }
    }
  }
  const singleReview = learning.makeQuestions([curriculum.allTerms[0]], true)
  assert.equal(singleReview.length, 1)
  assert.equal(singleReview[0].options.length, 4)
  assert.deepEqual(learning.makeQuestions([], true), [])
})

test('答案容忍大小写、首尾空白、句末标点及英美拼写，但不接受错误单词', () => {
  for (const [input, answer] of [
    ['  GOOD   MORNING! ', 'good morning'],
    ['ｈｅｌｌｏ', 'hello'],
    ['favourite', 'favorite'],
    ['thank you。', 'thank you'],
  ])
    assert.equal(learning.isAnswerCorrect(input, answer), true)
  assert.equal(learning.isAnswerCorrect('good night', 'good morning'), false)
  assert.equal(learning.isAnswerCorrect('cofee', 'coffee'), false)
  assert.equal(learning.isAnswerCorrect('', 'hello'), false)
})

test('连续天数按本地日历跨月跨年计算，今天尚未学习时保留昨天的连续天数', () => {
  const progress = learning.emptyProgress()
  for (const key of ['2026-12-30', '2026-12-31', '2027-01-01'])
    progress.days[key] = { xp: 20, lessons: 1, reviews: 0 }
  assert.equal(learning.currentStreak(progress, new Date(2027, 0, 1, 22)), 3)
  assert.equal(learning.currentStreak(progress, new Date(2027, 0, 2, 1)), 3)
  assert.equal(learning.currentStreak(progress, new Date(2027, 0, 3)), 0)
})

test('刷新后恢复课程、目标、收藏、错题和统计，忽略损坏或未知字段', () => {
  const progress = learning.completeLesson(
    learning.recordMistake(learning.emptyProgress(), 'hello-1', now),
    'hello',
    now,
  )
  progress.goal = 40
  progress.bookmarks.push('hello-1')
  let raw
  const storage = {
    setItem(key, value) {
      assert.equal(key, learning.LANGUAGE_STORAGE_KEY)
      raw = value
    },
    getItem() {
      return raw
    },
  }
  learning.saveProgress(progress, storage)
  assert.deepEqual(learning.loadProgress(storage).progress, progress)
  const broken = JSON.parse(raw)
  broken.completed.push('unknown', 'hello')
  broken.bookmarks.push(null, 'unknown')
  broken.reviews['hello-2'] = { due: 'bad', interval: -1, mistakes: null }
  broken.days['not-a-date'] = { xp: -1, lessons: 0, reviews: 0 }
  const restored = learning.loadProgress({ getItem: () => JSON.stringify(broken) }).progress
  assert.deepEqual(restored.completed, ['hello'])
  assert.deepEqual(restored.bookmarks, ['hello-1'])
  assert.equal(restored.reviews['hello-2'], undefined)
  assert.equal(restored.days['not-a-date'], undefined)
})

test('损坏的 JSON、存储被禁用和容量写满会提供可处理的失败', () => {
  for (const getItem of [
    () => '{bad',
    () => 'null',
    () => '{"version":2}',
    () => {
      throw new Error('blocked')
    },
  ]) {
    const result = learning.loadProgress({ getItem })
    assert.ok(result.error)
    assert.deepEqual(result.progress, learning.emptyProgress())
  }
  assert.throws(
    () =>
      learning.saveProgress(learning.emptyProgress(), {
        setItem() {
          throw new Error('quota')
        },
      }),
    /quota/,
  )
})

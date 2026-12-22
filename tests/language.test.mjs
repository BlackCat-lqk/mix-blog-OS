import { loadProject } from './helpers/modules.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'

const load = (file, imports) => loadProject(`src/views/Language/${file}.ts`, imports)
const curriculum = load('curriculum')
const learning = load('learning', { './curriculum': curriculum })
const DAY = 86_400_000
const now = new Date(2026, 11, 21, 10).getTime()

test('课程内容完整且无重复标识；每个词句有音标和双语例句', () => {
  assert.equal(curriculum.units.length, 6)
  assert.equal(curriculum.lessons.length, 12)
  assert.equal(curriculum.allTerms.length, 48)
  assert.equal(new Set(curriculum.allTerms.map((term) => term.id)).size, 48)
  assert.equal(new Set(curriculum.lessons.map((lesson) => lesson.id)).size, 12)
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
  for (const lesson of curriculum.lessons) {
    assert.equal(learning.isLessonUnlocked(progress, lesson.id), true)
    progress = learning.completeLesson(progress, lesson.id, now)
  }
  assert.equal(progress.completed.length, 12)
  assert.equal(progress.days[learning.dayKey(new Date(now))].xp, 240)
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

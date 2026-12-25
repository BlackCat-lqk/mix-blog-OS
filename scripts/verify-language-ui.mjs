import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import puppeteer from 'puppeteer-core'
import { createServer } from 'vite'

const output = path.resolve('artifacts/language-journey')
await fs.mkdir(output, { recursive: true })
let server, browser
try {
  server = await createServer({
    logLevel: 'error',
    cacheDir: 'node_modules/.tmp/language-ui-cache',
    server: { host: '127.0.0.1', port: 5218, strictPort: true, open: false },
  })
  await server.listen()
  browser = await puppeteer.launch({
    executablePath:
      process.env.CHROME_PATH ||
      (process.platform === 'win32'
        ? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
        : '/usr/bin/google-chrome'),
    headless: true,
    args: ['--no-sandbox', '--disable-extensions'],
  })
  const page = await browser.newPage(),
    errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.setViewport({ width: 1536, height: 1120 })
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  const url = 'http://127.0.0.1:5218/tests/fixtures/glass.html?app=Language'
  const load = async (suffix = '') => {
    await page.goto(url + suffix, { waitUntil: 'networkidle0' })
    await page.waitForSelector('.learning-journey')
  }
  const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('mix-os-language-v1')))
  const clickText = async (selector, text) => {
    await page.evaluate(
      (selector, text) => {
        const button = [...document.querySelectorAll(selector)].find((el) =>
          el.textContent.includes(text),
        )
        if (!button) throw new Error(`Missing button: ${text}`)
        button.click()
      },
      selector,
      text,
    )
  }
  const answerSession = async (wrongCount = 0) => {
    while (await page.$('.word-flashcard')) {
      await page.click('.session-actions .primary-button')
    }
    let count = 0
    while (await page.$('.exercise')) {
      const answer = await page.evaluate(async () => {
        const { allTerms } = await import('/src/views/Language/curriculum.ts')
        const fallback = [...document.querySelectorAll('.exercise button')].find((el) =>
          el.textContent.includes('无法播放'),
        )
        if (fallback) {
          fallback.click()
          return null
        }
        const prompt = document.querySelector('.exercise-prompt').textContent.trim()
        const typing = !!document.querySelector('.typing-answer input')
        const term = allTerms.find((item) => (typing ? item.zh : item.en) === prompt)
        if (!term) throw new Error(`Unrecognized prompt: ${prompt}`)
        return { text: typing ? term.en : term.zh, typing }
      })
      if (!answer) continue
      if (answer.typing)
        await page.type(
          '.typing-answer input',
          count < wrongCount ? 'incorrect-test-answer' : answer.text,
        )
      else {
        await page.evaluate(
          (answer, wrong) => {
            const buttons = [...document.querySelectorAll('.answer-options button')]
            const button = buttons.find((el) =>
              wrong
                ? !el.textContent.includes(answer)
                : el.textContent.trim().slice(1).trim() === answer,
            )
            if (!button) throw new Error(`Missing option: ${answer}`)
            button.click()
          },
          answer.text,
          count < wrongCount,
        )
      }
      await page.click('.session-actions .primary-button')
      await page.waitForSelector('.answer-feedback')
      await page.click('.session-actions .primary-button')
      count++
      assert.ok(count < 25, 'Session must terminate')
    }
    await page.waitForSelector('.session-complete')
    return count
  }
  const returnToPath = async () => {
    await page.click('.session-complete .primary-button')
    await page.waitForSelector('.learning-journey')
  }
  await load()
  assert.equal((await stored()).completed.length, 0)
  assert.equal(await page.$$eval('.chapter-switch button', (els) => els.length), 10)
  assert.match(await page.$eval('.course-score-card', (el) => el.textContent), /0\s*\/ 160/)
  await page.screenshot({ path: path.join(output, 'journey-light.png'), fullPage: true })
  await clickText('.plan-intensities button', '10')
  await page.select('.weekly-target select', '3')
  await page.reload({ waitUntil: 'networkidle0' })
  assert.equal((await stored()).goal, 40)
  assert.equal((await stored()).weeklyDays, 3)
  assert.equal((await stored()).dailyPlan.tasks.length, 2)
  await page.click('.planner-start')
  assert.equal(await answerSession(), 8)
  await returnToPath()
  assert.equal(await page.$$eval('.daily-task-list .task-done', (els) => els.length), 1)
  await page.click('.planner-start')
  assert.equal(await answerSession(), 8)
  await returnToPath()
  assert.equal((await stored()).completed.length, 2)
  assert.equal(
    await page.$eval('.journey-unit:nth-child(2) .journey-stops button', (el) => el.disabled),
    true,
  )
  await page.click('.journey-unit:first-child .checkpoint-stop')
  assert.equal(await answerSession(2), 8)
  assert.match(await page.$eval('.session-complete h1', (el) => el.textContent), /再巩固/)
  assert.deepEqual((await stored()).checkpoints, [])
  await page.click('.checkpoint-retry')
  assert.equal(await answerSession(), 8)
  assert.match(await page.$eval('.session-complete h1', (el) => el.textContent), /顺利通过/)
  const totalXP = (progress) => Object.values(progress.days).reduce((sum, day) => sum + day.xp, 0)
  assert.equal(totalXP(await stored()), 70)
  await returnToPath()
  assert.equal(
    await page.$eval('.journey-unit:nth-child(2) .journey-stops button', (el) => el.disabled),
    false,
  )
  await page.click('.journey-unit:first-child .checkpoint-stop')
  await answerSession()
  assert.equal(totalXP(await stored()), 70, 'Retaking a checkpoint does not award duplicate XP')
  await returnToPath()
  await page.reload({ waitUntil: 'networkidle0' })
  assert.deepEqual((await stored()).checkpoints, ['first-words'])
  await clickText('.chapter-switch button', '阶段 03')
  assert.match(await page.$eval('.chapter-summary', (el) => el.textContent), /习惯/)
  assert.equal(await page.$eval('.journey-stops button', (el) => el.disabled), true)
  await clickText('.language-nav button', '我的词句')
  assert.match(await page.$eval('.wordbook-toolbar', (el) => el.textContent), /640/)
  assert.equal(await page.$$eval('.word-entry', (els) => els.length), 24)
  for (const id of [
    'begin',
    'explore',
    'connect',
    'a2',
    'b1-lower',
    'b1-upper',
    'b2-lower',
    'b2-upper',
    'c1',
    'c2',
  ]) {
    await page.select('[aria-label="选择词汇阶段"]', id)
    assert.match(await page.$eval('.wordbook-toolbar', (el) => el.textContent), /64 \/ 640/)
    assert.equal(await page.$$eval('.word-entry', (els) => els.length), 24)
  }
  await clickText('.word-pagination button', '下一页')
  assert.match(await page.$eval('.word-pagination', (el) => el.textContent), /第 2 \/ 3 页/)
  await page.type('[aria-label="搜索全部阶段词句"]', 'epistemic')
  assert.equal(await page.$$eval('.word-entry', (els) => els.length), 1)
  await page.click('.word-expand')
  assert.match(await page.$eval('.word-example', (el) => el.textContent), /认识责任/)
  await page.click('[aria-label="收藏 epistemic"]')
  assert.ok((await stored()).bookmarks.includes('c2-knowledge-1'))
  await clickText('.language-nav button', '分级阅读')
  await page.waitForSelector('.graded-reading')
  await clickText('.language-nav button', '中英翻译')
  await page.waitForSelector('.translation-workspace')
  await load('&theme=dark')
  await page.screenshot({ path: path.join(output, 'journey-dark.png'), fullPage: true })
  for (const [width, height] of [
    [768, 1024],
    [430, 932],
    [375, 812],
    [844, 390],
  ]) {
    await page.setViewport({ width, height })
    await page.screenshot({ path: path.join(output, `journey-${width}.png`), fullPage: true })
    const overflow = await page.evaluate(() =>
      [...document.querySelectorAll('.language-scroll, .learning-journey, .language-sidebar')]
        .filter((el) => el.scrollWidth > el.clientWidth + 2)
        .map((el) => ({ class: el.className, width: el.clientWidth, scroll: el.scrollWidth })),
    )
    assert.deepEqual(overflow, [], `No horizontal overflow at ${width}px`)
  }
  await page.setViewport({ width: 1536, height: 1120 })
  await page.evaluate(async () => {
    const { chapters } = await import('/src/views/Language/curriculum.ts')
    const progress = JSON.parse(localStorage.getItem('mix-os-language-v1'))
    const previous = chapters.slice(0, 9).flatMap((chapter) => chapter.units)
    progress.completed = previous.flatMap((unit) => unit.lessons.map((lesson) => lesson.id))
    progress.checkpoints = previous.map((unit) => unit.id)
    progress.days = {}
    progress.reviews = {}
    delete progress.dailyPlan
    localStorage.setItem('mix-os-language-v1', JSON.stringify(progress))
  })
  await load('&theme=dark')
  assert.match(await page.$eval('.course-score-card', (el) => el.textContent), /145\s*\/ 160/)
  assert.match(await page.$eval('.chapter-switch button.selected', (el) => el.textContent), /C2/)
  await page.click('.planner-start')
  assert.equal(await answerSession(), 8)
  await returnToPath()
  await page.click('.planner-start')
  assert.equal(await answerSession(), 8)
  await returnToPath()
  await page.click('.journey-unit:first-child .checkpoint-stop')
  assert.equal(await answerSession(), 8)
  await returnToPath()
  assert.match(await page.$eval('.course-score-card', (el) => el.textContent), /146\s*\/ 160/)
  await page.evaluate(() =>
    document.querySelector('.journey-route').scrollIntoView({ block: 'start' }),
  )
  await page.screenshot({ path: path.join(output, 'journey-ten-stages.png'), fullPage: true })
  await page.evaluate(async () => {
    const { lessons, units } = await import('/src/views/Language/curriculum.ts')
    const progress = JSON.parse(localStorage.getItem('mix-os-language-v1'))
    progress.completed = lessons.map((lesson) => lesson.id)
    progress.checkpoints = units.map((unit) => unit.id)
    delete progress.dailyPlan
    localStorage.setItem('mix-os-language-v1', JSON.stringify(progress))
  })
  await load('&theme=dark')
  assert.match(await page.$eval('.course-score-card', (el) => el.textContent), /160\s*\/ 160/)
  assert.match(await page.$eval('.chapter-switch button.selected', (el) => el.textContent), /C2/)
  assert.deepEqual(errors, [])
  console.log(
    `Language journey UI passed: lessons, failed/passed checkpoints, persistence, dark mode, responsive layouts. Screenshots: ${output}`,
  )
} finally {
  await browser?.close()
  await server?.close()
}

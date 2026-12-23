import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import puppeteer from 'puppeteer-core'
import { createServer } from 'vite'

const output = path.resolve('artifacts/glass/xtools')
await fs.mkdir(output, { recursive: true })
let server, browser
const errors = []
try {
  server = await createServer({
    logLevel: 'error',
    cacheDir: 'node_modules/.tmp/xtools-ui-cache',
    server: { host: '127.0.0.1', port: 5194, strictPort: true, open: false },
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
  const page = await browser.newPage()
  page.on('pageerror', (error) => errors.push(error.message))
  const clickText = async (selector, text) => {
    const clicked = await page.$$eval(
      selector,
      (nodes, label) => {
        const node = nodes.find((item) => item.textContent.trim().includes(label))
        node?.click()
        return !!node
      },
      text,
    )
    assert.equal(clicked, true, `找到并点击 ${text}`)
  }
  const singleRow = async () => {
    assert.equal(
      await page.evaluate(() => getComputedStyle(document.documentElement).opacity),
      '1',
      '主题局部样式不会改变整页透明度',
    )
    await page.waitForFunction(() => {
      const bar = document.querySelector('.xtools-toolbar')
      const nav = document.querySelector('.xtools-categories')
      return nav.scrollWidth <= nav.clientWidth + 1 && bar.scrollWidth <= bar.clientWidth + 1
    })
    const metrics = await page.$eval('.xtools-toolbar', (bar) => {
      const children = Array.from(bar.children).filter(
        (node) => !node.classList.contains('xtools-category-measure'),
      )
      return {
        height: bar.getBoundingClientRect().height,
        centers: children.map((node) => {
          const bounds = node.getBoundingClientRect()
          return Math.round(bounds.top + bounds.height / 2)
        }),
      }
    })
    assert.ok(metrics.height <= 76, '顶部始终保持单行')
    assert.ok(
      Math.max(...metrics.centers) - Math.min(...metrics.centers) <= 1,
      '搜索、分类和操作垂直居中',
    )
  }
  const upload = async (name, contents, type = 'text/plain') => {
    await page.evaluate(
      (filename, content, mime) => {
        const input = document.querySelector('.converter-input')
        const transfer = new DataTransfer()
        transfer.items.add(new File([content], filename, { type: mime }))
        input.files = transfer.files
        input.dispatchEvent(new Event('change', { bubbles: true }))
      },
      name,
      contents,
      type,
    )
  }
  const convert = async () => {
    await page.click('.converter-submit')
    await page.waitForSelector('.converter-result a')
    return page.$eval('.converter-result a', async (link) => {
      const blob = await (await fetch(link.href)).blob()
      return { name: link.download, type: blob.type, text: await blob.text() }
    })
  }
  const noOverflow = async () => {
    const overflow = await page.$$eval(
      '.xtools-page, .os-window__content, .xtools-toolbar, .converter-workspace',
      (nodes) =>
        nodes
          .filter((node) => node.scrollWidth > node.clientWidth + 1)
          .map((node) => node.className),
    )
    assert.deepEqual(overflow, [])
  }
  const canScroll = async () => {
    const viewport = await page.$('.os-window__content')
    const bounds = await viewport.boundingBox()
    await page.$eval('.xtools-page', (node) => {
      node.scrollTop = 0
    })
    const needsScroll = await page.$eval(
      '.xtools-page',
      (node) => node.scrollHeight > node.clientHeight + 1,
    )
    assert.equal(needsScroll, true, '窄窗口的长内容必须有独立的滚动区域')
    await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2)
    await page.mouse.wheel({ deltaY: 1800 })
    await page.waitForFunction(() => document.querySelector('.xtools-page').scrollTop > 0, {
      timeout: 2000,
    })
    await page.$eval('.xtools-page', (node) => {
      node.scrollTop = 0
    })
  }
  // Verify the actual desktop registration before using the isolated visual fixture.
  await page.setViewport({ width: 1440, height: 1050 })
  await page.goto('http://127.0.0.1:5194/', { waitUntil: 'networkidle0' })
  await clickText('.app-item', 'xTools')
  await page.waitForSelector('.xtools-page')
  assert.equal(await page.$eval('.xtools-page h1', (node) => node.textContent), '全部工具')

  await page.goto('http://127.0.0.1:5194/tests/fixtures/glass.html?app=XTools', {
    waitUntil: 'networkidle0',
  })
  // Actual tools use the supplied PNG assets, without placeholder cards.
  assert.equal((await page.$$('.tool-card')).length, 2)
  await page.mouse.move(0, 0)
  assert.equal(
    await page.$eval('.tool-card__favorite', (node) => getComputedStyle(node).opacity),
    '0',
  )
  await page.hover('.tool-card')
  await page.waitForFunction(
    () => getComputedStyle(document.querySelector('.tool-card__favorite')).opacity === '1',
  )
  assert.equal(
    await page.$eval('.tool-card__favorite', (node) => getComputedStyle(node).color),
    'rgb(146, 153, 164)',
  )
  await page.mouse.move(0, 0)
  await page.focus('.tool-card__favorite')
  await page.waitForFunction(
    () => getComputedStyle(document.querySelector('.tool-card__favorite')).opacity === '1',
  )
  await page.keyboard.press('Enter')
  assert.equal(
    await page.$eval('.tool-card__favorite', (node) => node.getAttribute('aria-pressed')),
    'true',
  )
  await page.waitForFunction(
    () =>
      getComputedStyle(document.querySelector('.tool-card__favorite')).color === 'rgb(230, 59, 74)',
  )
  await page.mouse.move(0, 0)
  await page.$eval('.tool-card__favorite', (node) => node.blur())
  assert.equal(
    await page.$eval('.tool-card__favorite', (node) => getComputedStyle(node).opacity),
    '1',
    '收藏后移出鼠标仍显示红心',
  )
  assert.equal(await page.$('.converter'), null, '收藏操作不会误打开工具')
  await page.focus('.tool-card__favorite')
  await page.keyboard.press('Enter')
  await clickText('.xtools-categories button', '开发类')
  assert.equal((await page.$$('.tool-card')).length, 0)
  await clickText('.xtools-categories button', '图像类')
  assert.equal((await page.$$('.tool-card')).length, 2)
  await page.type('#xtools-search', '不存在的工具')
  assert.equal((await page.$$('.tool-card')).length, 0, '搜索和分类组合生效')
  await page.click('[aria-label="清除搜索"]')
  await clickText('.xtools-categories button', '全部')
  await page.click('[aria-label="关于说明"]')
  await page.waitForSelector('.xtools-about')
  await clickText('.xtools-return', '浏览全部工具')
  await page.type('#xtools-search', 'PNG')
  assert.equal(
    await page.$eval('.xtools-results', (node) => node.textContent.trim()),
    '搜索结果1 个工具',
  )
  await page.click('[aria-label="清除搜索"]')
  await page.type('#xtools-search', '不存在的工具')
  assert.equal(await page.$('.tool-card'), null)
  await page.click('[aria-label="清除搜索"]')
  await page.hover('.tool-card')
  await page.click('.tool-card__favorite')
  await page.click('[aria-label="我的收藏"]')
  assert.equal((await page.$$('.tool-card')).length, 1)
  await page.click('.tool-card__open')
  await page.waitForSelector('.converter')
  await upload('notes.txt', '第一行\n第二行')
  await page.waitForSelector('.converter-error')
  await clickText('.converter-tabs button', '数据与文本')
  await upload('notes.txt', '第一行\n第二行')
  const json = await convert()
  assert.equal(json.name, 'notes.json')
  assert.equal(JSON.parse(json.text), '第一行\n第二行')
  await page.select('#converter-format', 'csv')
  const csv = await convert()
  assert.equal(csv.name, 'notes.csv')
  assert.match(csv.text, /text\r\n第一行\r\n第二行/)
  await upload('broken.json', '{bad')
  await page.select('#converter-format', 'txt')
  await page.click('.converter-submit')
  await page.waitForSelector('.converter-error')
  assert.equal(await page.$('.converter-result'), null)
  await upload('data.csv', '姓名,说明\r\n小明,"你好,世界"')
  await page.select('#converter-format', 'json')
  assert.deepEqual(JSON.parse((await convert()).text), [{ 姓名: '小明', 说明: '你好,世界' }])
  await clickText('.converter-tabs button', '图片转换')
  await page.evaluate(async () => {
    const canvas = document.createElement('canvas')
    canvas.width = 20
    canvas.height = 10
    const context = canvas.getContext('2d')
    context.fillStyle = '#f00'
    context.fillRect(0, 0, 10, 10)
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
    const transfer = new DataTransfer()
    transfer.items.add(new File([blob], 'transparent.png', { type: 'image/png' }))
    const input = document.querySelector('.converter-input')
    input.files = transfer.files
    input.dispatchEvent(new Event('change', { bubbles: true }))
  })
  for (const target of ['webp', 'jpeg', 'png']) {
    await page.select('#converter-format', target)
    await convert()
    const image = await page.$eval('.converter-result a', async (link) => {
      const blob = await (await fetch(link.href)).blob()
      const bitmap = await createImageBitmap(blob)
      const canvas = document.createElement('canvas')
      canvas.width = bitmap.width
      canvas.height = bitmap.height
      const context = canvas.getContext('2d')
      context.drawImage(bitmap, 0, 0)
      const pixel = Array.from(context.getImageData(19, 5, 1, 1).data)
      const info = { type: blob.type, width: bitmap.width, height: bitmap.height, pixel }
      bitmap.close()
      return info
    })
    assert.equal(image.type, `image/${target}`)
    assert.equal(image.width, 20)
    assert.equal(image.height, 10)
    if (target === 'jpeg') assert.ok(image.pixel.slice(0, 3).every((channel) => channel > 245))
    else assert.equal(image.pixel[3], 0)
  }
  await noOverflow()
  await page.screenshot({ path: path.join(output, 'converter-light.png') })
  await clickText('.xtools-breadcrumb button', '返回工具列表')
  await page.click('[aria-label="常用工具"]')
  assert.equal((await page.$$('.tool-card')).length, 1)
  await page.reload({ waitUntil: 'networkidle0' })
  await page.click('[aria-label="我的收藏"]')
  assert.equal((await page.$$('.tool-card')).length, 1)
  await page.click('.tool-card__favorite')
  assert.equal((await page.$$('.tool-card')).length, 0)
  await page.reload({ waitUntil: 'networkidle0' })
  await page.click('[aria-label="我的收藏"]')
  assert.equal((await page.$$('.tool-card')).length, 0)
  for (const [theme, width, height] of [
    ['light', 1440, 1050],
    ['dark', 1440, 1050],
    ['light', 768, 1024],
    ['light', 375, 812],
    ['dark', 812, 375],
  ]) {
    await page.setViewport({ width, height })
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
    await page.goto(`http://127.0.0.1:5194/tests/fixtures/glass.html?app=XTools&theme=${theme}`, {
      waitUntil: 'networkidle0',
    })
    await singleRow()
    await noOverflow()
    await page.screenshot({ path: path.join(output, `home-${theme}-${width}.png`) })
    await page.click('.tool-card__open')
    await page.waitForSelector('.converter')
    await noOverflow()
    assert.equal(
      await page.$eval('.xtools-page', (node) => node.scrollTop),
      0,
      '打开工具时回到内容顶部',
    )
    if (width === 375) {
      await canScroll()
      await page.$eval('.converter-submit', (button) => button.scrollIntoView({ block: 'center' }))
      assert.equal(
        await page.$eval('.converter-submit', (button) => {
          const rect = button.getBoundingClientRect()
          const viewport = document.querySelector('.os-window__content').getBoundingClientRect()
          return rect.top >= viewport.top && rect.bottom <= viewport.bottom
        }),
        true,
        '滚动后可以完整看到底部转换按钮',
      )
      await page.$eval('.xtools-page', (node) => {
        node.scrollTop = 0
      })
    }
    await page.screenshot({ path: path.join(output, `converter-${theme}-${width}.png`) })
  }
  await page.setViewport({ width: 375, height: 812, hasTouch: true, isMobile: true })
  await page.goto('http://127.0.0.1:5194/tests/fixtures/glass.html?app=XTools', {
    waitUntil: 'networkidle0',
  })
  assert.equal(
    await page.$eval('.tool-card__favorite', (node) => getComputedStyle(node).opacity),
    '1',
    '触屏无需悬停即可收藏',
  )
  await page.tap('.tool-card__favorite')
  assert.equal(
    await page.$eval('.tool-card__favorite', (node) => node.getAttribute('aria-pressed')),
    'true',
  )
  // Resize the same mounted app to check real-time category overflow.
  await page.setViewport({ width: 1440, height: 1050, hasTouch: false, isMobile: false })
  await page.goto('http://127.0.0.1:5194/tests/fixtures/glass.html?app=XTools', {
    waitUntil: 'networkidle0',
  })
  await singleRow()
  assert.equal(await page.$('[aria-label="更多分类"]'), null, '宽窗口展示全部分类')
  assert.ok(
    await page.$eval(
      '.xtools-backdrop',
      (image) =>
        image.complete &&
        image.naturalWidth > 0 &&
        getComputedStyle(image).filter.includes('blur(64px)'),
    ),
  )
  for (const width of [1024, 768, 560, 375, 320]) {
    await page.setViewport({ width, height: 812 })
    await singleRow()
    await noOverflow()
  }
  const more = '[aria-label="更多分类"][aria-haspopup="menu"]'
  await page.focus(more)
  await page.keyboard.press('ArrowDown')
  await page.waitForSelector('[role="menu"]')
  assert.equal(
    await page.$eval('[role="menu"]', (menu) => menu.contains(document.activeElement)),
    true,
  )
  await page.keyboard.press('Escape')
  assert.equal(await page.$('[role="menu"]'), null)
  assert.equal(await page.$eval(more, (button) => button === document.activeElement), true)
  await page.click(more)
  await page.keyboard.press('End')
  await page.keyboard.press('Enter')
  assert.match(await page.$eval('.xtools-results', (node) => node.textContent), /文件类/)
  assert.equal(await page.$('[role="menu"]'), null)
  assert.equal(await page.$eval(more, (button) => button.classList.contains('is-selected')), true)
  await page.click(more)
  await page.waitForSelector('[role="menu"]')
  assert.equal(
    await page.$eval('[role="menu"]', (menu) => {
      const bounds = menu.getBoundingClientRect()
      const parent = document.querySelector('.os-window__content').getBoundingClientRect()
      return (
        bounds.left >= parent.left && bounds.right <= parent.right && bounds.bottom <= parent.bottom
      )
    }),
    true,
    '下拉菜单完整显示在窗口内部，不被左右边缘裁切',
  )
  await page.screenshot({ path: path.join(output, 'category-menu-320.png') })
  const rect = await page.$eval('.xtools-page', (node) => {
    const r = node.getBoundingClientRect()
    return { x: r.right - 8, y: r.bottom - 8 }
  })
  await page.mouse.click(rect.x, rect.y)
  assert.equal(await page.$('[role="menu"]'), null, '点击外部关闭菜单')
  await page.click('[aria-label="搜索工具"][type="button"]')
  await page.type('#xtools-search', 'PNG')
  assert.equal((await page.$$('.tool-card')).length, 1, '窄窗口展开搜索可正常输入')
  assert.deepEqual(errors, [])
  console.log(
    'xTools UI: desktop launch, search, favorites, frequent tools, state persistence, text/image conversion, light/dark and narrow layouts passed.',
  )
} finally {
  await browser?.close()
  await server?.close()
}

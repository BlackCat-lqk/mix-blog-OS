import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadProject } from './helpers/modules.mjs'

const { convertText, parseCsv, toCsv, sourceFormat, outputFilename, convertFile } = loadProject(
  'src/views/XTools/conversion.ts',
)
const { tools, searchTools, normalizeState, frequentTools } = loadProject(
  'src/views/XTools/catalog.ts',
)

test('工具目录支持名称、格式、多关键词搜索和空结果', () => {
  for (const query of ['', '图片', 'PNG', '  json  文件 ', '文本', 'convert']) {
    assert.deepEqual(
      searchTools(query).map((tool) => tool.id),
      ['file-converter'],
    )
  }
  assert.deepEqual(searchTools('不存在的工具'), [])
  assert.equal(new Set(tools.map((tool) => tool.id)).size, tools.length)
})

test('偏好恢复仅保留已注册工具、去重收藏并排除损坏的使用记录', () => {
  for (const input of [undefined, null, 1, 'broken', []])
    assert.deepEqual(normalizeState(input), { favorites: [], usage: {} })
  const saved = normalizeState({
    favorites: ['file-converter', 'unknown', 'file-converter'],
    usage: { 'file-converter': { count: 3, lastUsed: 100 }, unknown: { count: 20, lastUsed: 200 } },
  })
  assert.deepEqual(saved, {
    favorites: ['file-converter'],
    usage: { 'file-converter': { count: 3, lastUsed: 100 } },
  })
  assert.deepEqual(
    frequentTools(saved).map((tool) => tool.id),
    ['file-converter'],
  )
  assert.deepEqual(frequentTools(normalizeState(null)), [])
  for (const count of [-1, 0, 1.5, Infinity, '2']) {
    assert.deepEqual(
      normalizeState({ usage: { 'file-converter': { count, lastUsed: 100 } } }).usage,
      {},
    )
  }
})

test('CSV 解析保留逗号、双引号、多行、空值及安全的特殊列名', () => {
  const source = '\uFEFF姓名,说明,空值\r\n小明,"他说""你好"",\r\n下一行",\r\n小红,普通文本,42\r\n'
  const expected = [
    { 姓名: '小明', 说明: '他说"你好",\r\n下一行', 空值: '' },
    { 姓名: '小红', 说明: '普通文本', 空值: '42' },
  ]
  assert.deepEqual(parseCsv(source), expected)
  assert.deepEqual(JSON.parse(convertText(source, 'csv', 'json')), expected)
  assert.deepEqual(parseCsv(toCsv(expected)), expected)
  assert.deepEqual(parseCsv('a,b\n"",""'), [{ a: '', b: '' }])
  const special = parseCsv('__proto__,constructor\nx,y')[0]
  assert.equal(Object.getPrototypeOf(special), Object.prototype)
  assert.equal(Object.hasOwn(special, '__proto__'), true)
  assert.equal(special.__proto__, 'x')
})

test('无效 CSV 表头、列数和引号报告明确错误', () => {
  for (const input of [
    '',
    ',b\na,b',
    'a,a\nx,y',
    'a,b\nx',
    'a\n"unfinished',
    'a\nx"bad',
    'a\n"ok"bad',
  ]) {
    assert.throws(() => parseCsv(input), /CSV/)
  }
})

test('JSON 到 CSV 合并列、保留普通字段，拒绝无法无损表示的结构', () => {
  const converted = convertText('[{"a":1,"b":true},{"a":null,"c":"x,y"}]', 'json', 'csv')
  assert.deepEqual(parseCsv(converted), [
    { a: '1', b: 'true', c: '' },
    { a: '', b: '', c: 'x,y' },
  ])
  for (const input of [
    'null',
    '42',
    '[]',
    '[{}]',
    '[{" ":1}]',
    '[[1]]',
    '[{"a":{"nested":1}}]',
    '[{"a":[1]}]',
  ]) {
    assert.throws(() => convertText(input, 'json', 'csv'), /CSV/)
  }
  assert.throws(() => convertText('{bad', 'json', 'txt'), /JSON 格式无效/)
})

test('TXT 转 JSON 保留全文，TXT 转 CSV 按行，JSON 转 TXT 格式化', () => {
  const text = '第一行,"你好"\n第二行'
  assert.equal(JSON.parse(convertText(text, 'txt', 'json')), text)
  assert.deepEqual(parseCsv(convertText(text, 'txt', 'csv')), [
    { text: '第一行,"你好"' },
    { text: '第二行' },
  ])
  assert.equal(convertText('{"a":1}', 'json', 'txt'), '{\n  "a": 1\n}')
  assert.equal(convertText('"你好"', 'json', 'txt'), '你好')
  assert.equal(convertText('a,b\nx,y', 'csv', 'txt'), 'a,b\nx,y')
  assert.throws(() => convertText('text', 'txt', 'png'), /暂不支持/)
})

test('文件转换写入真实内容与 MIME、兼容 CSV BOM，拒绝无效编码和超限文件', async () => {
  const blob = await convertFile(new File(['[{"姓名":"小明"}]'], '数据.JSON'), 'csv')
  assert.equal(blob.type, 'text/csv;charset=utf-8')
  assert.deepEqual(
    Array.from(new Uint8Array(await blob.arrayBuffer()).slice(0, 3)),
    [239, 187, 191],
  )
  assert.deepEqual(parseCsv(await blob.text()), [{ 姓名: '小明' }])
  await assert.rejects(
    convertFile(new File([new Uint8Array([255, 254, 0])], 'invalid.txt'), 'json'),
    /UTF-8/,
  )
  await assert.rejects(convertFile(new File([], 'empty.txt'), 'json'), /文件为空/)
  await assert.rejects(
    convertFile(new File(['x'.repeat(5 * 1024 * 1024 + 1)], 'large.txt'), 'json'),
    /5 MB/,
  )
  await assert.rejects(convertFile(new File(['text'], 'data.txt'), 'png'), /暂不支持/)
  assert.equal(sourceFormat('PHOTO.JPG'), 'jpeg')
  assert.equal(outputFilename('my.photo.png', 'jpeg'), 'my.photo.jpg')
  assert.throws(() => sourceFormat('document.pdf'), /暂不支持/)
})

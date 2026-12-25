import type { LanguageChapter, LanguageUnit, LanguageVocabularyBlock } from '@/tsInterface/index'
import { a1Vocabulary } from './vocabulary/a1'
import { a2Vocabulary } from './vocabulary/a2'
import { b1Vocabulary } from './vocabulary/b1'
import { b2Vocabulary } from './vocabulary/b2'
import { advancedVocabulary } from './vocabulary/advanced'

export const stageDefinitions: Omit<LanguageChapter, 'units'>[] = [
  {
    id: 'begin',
    title: '入门级 A1',
    level: 'A1',
    minScore: 0,
    maxScore: 10,
    subtitle: '问候 · 日常 · 物品 · 基本动作',
    outcome: '能识别常见词句，介绍自己并完成简单生活交流。',
  },
  {
    id: 'explore',
    title: '初级 A1',
    level: 'A1',
    minScore: 10,
    maxScore: 20,
    subtitle: '购物 · 时间 · 地点 · 简单描述',
    outcome: '能询问价格和时间，描述位置及基本需求。',
  },
  {
    id: 'connect',
    title: '高级 A1',
    level: 'A1',
    minScore: 20,
    maxScore: 30,
    subtitle: '学习 · 感受 · 提问 · 过去与未来',
    outcome: '能连接简单句，谈论习惯、感受和日常计划。',
  },
  {
    id: 'a2',
    title: 'A2',
    level: 'A2',
    minScore: 30,
    maxScore: 60,
    subtitle: '旅行 · 职场 · 社区 · 自然',
    outcome: '练习处理常见生活场景，描述经历与安排。',
  },
  {
    id: 'b1-lower',
    title: '初级 B1',
    level: 'B1',
    minScore: 60,
    maxScore: 80,
    subtitle: '经历 · 人际 · 工作 · 日常信息',
    outcome: '练习表达经历、解释需求并参与熟悉话题的讨论。',
  },
  {
    id: 'b1-upper',
    title: '高级 B1',
    level: 'B1',
    minScore: 80,
    maxScore: 100,
    subtitle: '观点 · 科技 · 文化 · 社会议题',
    outcome: '练习说明观点、比较选项并讲述连贯的故事。',
  },
  {
    id: 'b2-lower',
    title: '初级 B2',
    level: 'B2',
    minScore: 100,
    maxScore: 115,
    subtitle: '论证 · 研究 · 商业 · 公共生活',
    outcome: '练习讨论抽象议题，评估理由并准确表达立场。',
  },
  {
    id: 'b2-upper',
    title: '高级 B2',
    level: 'B2',
    minScore: 115,
    maxScore: 130,
    subtitle: '证据 · 伦理 · 系统 · 组织写作',
    outcome: '练习比较证据、限定判断和组织复杂论述。',
  },
  {
    id: 'c1',
    title: 'C1',
    level: 'C1',
    minScore: 130,
    maxScore: 145,
    subtitle: '学术 · 治理 · 系统变化 · 语义层次',
    outcome: '练习理解隐含意义、综合不同观点并审慎表达。',
  },
  {
    id: 'c2',
    title: 'C2',
    level: 'C2',
    minScore: 145,
    maxScore: 160,
    subtitle: '概念辨析 · 修辞 · 文学 · 精细表达',
    outcome: '练习精细区分含义、切换语域和处理复杂文本。',
  },
]

export const vocabularyBlocks = [
  ...a1Vocabulary,
  a2Vocabulary,
  ...b1Vocabulary,
  ...b2Vocabulary,
  ...advancedVocabulary,
]

export function vocabularyUnits(blocks: LanguageVocabularyBlock[]): LanguageUnit[] {
  return blocks.map((block) => {
    const rows = block.rows
      .trim()
      .split('\n')
      .map((line) => line.trim().split('|'))
    if (
      rows.length !== 8 ||
      rows.some((row) => row.length !== 5 || row.some((field) => !field.trim()))
    )
      throw new Error(`Invalid vocabulary block: ${block.id}`)
    const terms = rows.map(([en, zh, ipa, example, translation], index) => ({
      id: `${block.id}-${index + 1}`,
      en: en!,
      zh: zh!,
      ipa: ipa!,
      example: example!,
      translation: translation!,
    }))
    return {
      id: block.id,
      title: block.title,
      description: block.lessonTitles.join(' · '),
      icon: 'book',
      lessons: block.lessonTitles.map((title, index) => ({
        id: `${block.id}-part-${index + 1}`,
        title,
        subtitle: block.title,
        tip: block.tip,
        terms: terms.slice(index * 4, index * 4 + 4),
      })),
    }
  })
}

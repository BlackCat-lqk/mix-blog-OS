import type { LanguageChapter, LanguageUnit, LanguageTerm } from '@/tsInterface/index'
import { stageDefinitions, vocabularyBlocks, vocabularyUnits } from './vocabulary'

function terms(prefix: string, rows: string[][]): LanguageTerm[] {
  return rows.map(([en, zh, ipa, example, translation], index) => ({
    id: `${prefix}-${index + 1}`,
    en: en!,
    zh: zh!,
    ipa: ipa!,
    example: example!,
    translation: translation!,
  }))
}

export const units: LanguageUnit[] = [
  {
    id: 'first-words',
    title: '从一句 Hello 开始',
    description: '打个招呼，让世界近一点。',
    icon: 'sun',
    lessons: [
      {
        id: 'hello',
        title: '你好，新朋友',
        subtitle: '问候与礼貌用语',
        tip: 'Hello 适合大部分场合；Hi 更随意。别人说 Thank you 时，可以用 You’re welcome 回应。',
        terms: terms('hello', [
          ['hello', '你好', '/həˈloʊ/', 'Hello! Nice to meet you.', '你好！很高兴认识你。'],
          ['good morning', '早上好', '/ɡʊd ˈmɔːrnɪŋ/', 'Good morning, everyone.', '大家早上好。'],
          ['thank you', '谢谢你', '/ˈθæŋk juː/', 'Thank you for your help.', '谢谢你的帮助。'],
          ['goodbye', '再见', '/ˌɡʊdˈbaɪ/', 'Goodbye! See you tomorrow.', '再见！明天见。'],
        ]),
      },
      {
        id: 'introductions',
        title: '介绍一下自己',
        subtitle: '姓名、身份与认识彼此',
        tip: '用 My name is … 介绍姓名，用 I am … 介绍身份。I am 可以缩写成 I’m。',
        terms: terms('introductions', [
          ['name', '名字', '/neɪm/', 'My name is Lin.', '我的名字叫林。'],
          ['student', '学生', '/ˈstuːdənt/', 'I am a student.', '我是一名学生。'],
          ['friend', '朋友', '/frend/', 'This is my friend, Amy.', '这是我的朋友艾米。'],
          [
            'nice to meet you',
            '很高兴认识你',
            '/naɪs tə miːt juː/',
            'Hi, I am Lin. Nice to meet you.',
            '嗨，我是林。很高兴认识你。',
          ],
        ]),
      },
    ],
  },
  {
    id: 'everyday',
    title: '生活里的小日常',
    description: '聊聊家人，也聊聊每一天。',
    icon: 'home',
    lessons: [
      {
        id: 'family',
        title: '这是我的家',
        subtitle: '家人与生活空间',
        tip: 'my 表示“我的”。介绍一个人或一件物品时，可以用 This is my …（这是我的……）。',
        terms: terms('family', [
          ['family', '家人', '/ˈfæməli/', 'I love my family.', '我爱我的家人。'],
          ['mother', '妈妈', '/ˈmʌðər/', 'My mother is a teacher.', '我妈妈是一名老师。'],
          ['brother', '兄弟', '/ˈbrʌðər/', 'This is my brother.', '这是我的兄弟。'],
          ['home', '家', '/hoʊm/', 'Welcome to my home.', '欢迎来我家。'],
        ]),
      },
      {
        id: 'routine',
        title: '我的一天',
        subtitle: '时间与日常动作',
        tip: '描述日常习惯常用一般现在时。I work … 表示“我工作……”，at seven 表示“在七点”。',
        terms: terms('routine', [
          ['breakfast', '早餐', '/ˈbrekfəst/', 'I have breakfast at seven.', '我七点吃早餐。'],
          ['work', '工作', '/wɜːrk/', 'I work from Monday to Friday.', '我周一到周五工作。'],
          ['today', '今天', '/təˈdeɪ/', 'Today is a good day.', '今天是美好的一天。'],
          ['tomorrow', '明天', '/təˈmɑːroʊ/', 'See you tomorrow.', '明天见。'],
        ]),
      },
    ],
  },
  {
    id: 'food',
    title: '来一杯，慢慢聊',
    description: '从一杯咖啡到一顿美味。',
    icon: 'coffee',
    lessons: [
      {
        id: 'cafe',
        title: '在咖啡馆',
        subtitle: '饮品与礼貌点单',
        tip: 'I’d like … 是 I would like … 的缩写，比 I want … 更礼貌。点单时可以加上 please。',
        terms: terms('cafe', [
          ['coffee', '咖啡', '/ˈkɔːfi/', 'I would like a coffee, please.', '请给我一杯咖啡。'],
          ['tea', '茶', '/tiː/', 'Would you like some tea?', '你想喝点茶吗？'],
          ['water', '水', '/ˈwɔːtər/', 'Can I have some water, please?', '请给我一些水，好吗？'],
          ['please', '请', '/pliːz/', 'A cup of tea, please.', '请给我一杯茶。'],
        ]),
      },
      {
        id: 'restaurant',
        title: '今天吃什么',
        subtitle: '餐厅里的实用表达',
        tip: 'Can I have …? 可以用来礼貌地索取物品。结账时说 The bill, please. 即可。',
        terms: terms('restaurant', [
          ['menu', '菜单', '/ˈmenjuː/', 'Can I have the menu, please?', '请给我菜单，好吗？'],
          ['rice', '米饭', '/raɪs/', 'I would like some rice.', '我想要一些米饭。'],
          ['delicious', '美味的', '/dɪˈlɪʃəs/', 'The food is delicious.', '食物很美味。'],
          ['bill', '账单', '/bɪl/', 'The bill, please.', '请结账。'],
        ]),
      },
    ],
  },
  {
    id: 'city',
    title: '去看看更大的世界',
    description: '认清方向，从容到达。',
    icon: 'compass',
    lessons: [
      {
        id: 'directions',
        title: '下一站，往哪走',
        subtitle: '问路与方向',
        tip: '问路前先说 Excuse me（打扰一下）更礼貌。Where is …? 表示“……在哪里？”。',
        terms: terms('directions', [
          ['left', '左边', '/left/', 'Turn left at the next street.', '在下一条街左转。'],
          ['right', '右边', '/raɪt/', 'The bank is on your right.', '银行在你的右边。'],
          ['straight', '直行', '/streɪt/', 'Go straight ahead.', '一直往前走。'],
          [
            'excuse me',
            '打扰一下',
            '/ɪkˈskjuːz miː/',
            'Excuse me, where is the station?',
            '打扰一下，车站在哪里？',
          ],
        ]),
      },
      {
        id: 'transport',
        title: '出发吧',
        subtitle: '交通与车票',
        tip: 'by bus 表示“乘公交车”，by train 表示“乘火车”。交通方式前通常不加 a 或 the。',
        terms: terms('transport', [
          ['bus', '公交车', '/bʌs/', 'I go to work by bus.', '我坐公交车上班。'],
          ['train', '火车', '/treɪn/', 'The train leaves at nine.', '火车九点出发。'],
          ['ticket', '车票', '/ˈtɪkɪt/', 'One ticket to London, please.', '请给我一张去伦敦的票。'],
          ['station', '车站', '/ˈsteɪʃən/', 'Where is the train station?', '火车站在哪里？'],
        ]),
      },
    ],
  },
  {
    id: 'plans',
    title: '把喜欢带回家',
    description: '买点喜欢的，计划下一次。',
    icon: 'bag',
    lessons: [
      {
        id: 'shopping',
        title: '逛一逛小店',
        subtitle: '价格、颜色与购买',
        tip: '询问单件物品价格时用 How much is this?；询问多件物品时用 How much are these?。',
        terms: terms('shopping', [
          ['how much', '多少钱', '/haʊ mʌtʃ/', 'How much is this bag?', '这个包多少钱？'],
          ['small', '小的', '/smɔːl/', 'Do you have a small one?', '你有小号的吗？'],
          ['blue', '蓝色的', '/bluː/', 'I like the blue shirt.', '我喜欢那件蓝色衬衫。'],
          ['buy', '买', '/baɪ/', 'I want to buy this book.', '我想买这本书。'],
        ]),
      },
      {
        id: 'weekend',
        title: '周末有空吗',
        subtitle: '时间与简单计划',
        tip: 'Let’s … 表示“我们一起……吧”，后面跟动词原形，例如 Let’s go（我们走吧）。',
        terms: terms('weekend', [
          ['weekend', '周末', '/ˈwiːkend/', 'What do you do on the weekend?', '你周末做什么？'],
          ['park', '公园', '/pɑːrk/', 'Let us go to the park.', '我们去公园吧。'],
          ['together', '一起', '/təˈɡeðər/', 'We can study together.', '我们可以一起学习。'],
          ['free', '有空的', '/friː/', 'Are you free tomorrow?', '你明天有空吗？'],
        ]),
      },
    ],
  },
  {
    id: 'conversations',
    title: '让对话继续',
    description: '分享热爱，开始一段旅程。',
    icon: 'chat',
    lessons: [
      {
        id: 'hobbies',
        title: '你也喜欢吗',
        subtitle: '兴趣与喜好',
        tip: 'I like … 后面可以接名词，也可以接动词的 -ing 形式。例如 I like reading（我喜欢阅读）。',
        terms: terms('hobbies', [
          ['music', '音乐', '/ˈmjuːzɪk/', 'I listen to music every day.', '我每天都听音乐。'],
          ['reading', '阅读', '/ˈriːdɪŋ/', 'I like reading in the evening.', '我喜欢晚上阅读。'],
          [
            'travel',
            '旅行',
            '/ˈtrævəl/',
            'I love to travel with friends.',
            '我喜欢和朋友一起旅行。',
          ],
          [
            'favorite',
            '最喜欢的',
            '/ˈfeɪvərɪt/',
            'What is your favorite book?',
            '你最喜欢的书是什么？',
          ],
        ]),
      },
      {
        id: 'journey',
        title: '下一段旅程',
        subtitle: '旅行中的交流与求助',
        tip: '需要帮助时可以说 Could you help me, please?。没听清时，可以说 Could you say that again?。',
        terms: terms('journey', [
          [
            'hotel',
            '酒店',
            '/hoʊˈtel/',
            'I have a room at this hotel.',
            '我在这家酒店订了一个房间。',
          ],
          ['passport', '护照', '/ˈpæspɔːrt/', 'Here is my passport.', '这是我的护照。'],
          ['help', '帮助', '/help/', 'Could you help me, please?', '请问你能帮帮我吗？'],
          ['again', '再一次', '/əˈɡen/', 'Could you say that again?', '你能再说一遍吗？'],
        ]),
      },
    ],
  },
]

// Original foundation lessons. Existing lesson and term IDs remain stable.
units.push(
  {
    id: 'numbers-time',
    title: '把时间说清楚',
    description: '从数一数，到约好见面的时间。',
    icon: 'clock',
    lessons: [
      {
        id: 'numbers',
        title: '从一数到十',
        subtitle: '基础数字与数量',
        tip: '1–10 是 one, two, three, four, five, six, seven, eight, nine, ten。可数名词大于一时通常加 -s；a / an 表示一个，an 用在元音音素开头的词前。',
        terms: terms('numbers', [
          ['one', '一', '/wʌn/', 'I have one apple.', '我有一个苹果。'],
          ['two', '二', '/tuː/', 'Two tickets, please.', '请给我两张票。'],
          ['three', '三', '/θriː/', 'There are three books on the desk.', '书桌上有三本书。'],
          ['ten', '十', '/ten/', 'I need ten minutes.', '我需要十分钟。'],
        ]),
      },
      {
        id: 'time',
        title: '我们几点见',
        subtitle: '日期、星期与钟点',
        tip: '钟点前用 at（at three），星期前用 on（on Monday）。星期一至日是 Monday, Tuesday, Wednesday, Thursday, Friday, Saturday, Sunday。',
        terms: terms('time', [
          ['today', '今天', '/təˈdeɪ/', 'Today is Monday.', '今天是星期一。'],
          ['tomorrow', '明天', '/təˈmɑːroʊ/', 'See you tomorrow.', '明天见。'],
          ['Monday', '星期一', '/ˈmʌndeɪ/', 'The class is on Monday.', '课在星期一。'],
          ['what time', '几点', '/wʌt taɪm/', 'What time is it? It is three.', '现在几点？三点。'],
        ]),
      },
    ],
  },
  {
    id: 'describe',
    title: '描述眼前的小世界',
    description: '说说颜色、位置和属于谁。',
    icon: 'layers',
    lessons: [
      {
        id: 'colors',
        title: '你喜欢哪一种颜色',
        subtitle: '颜色与简单描述',
        tip: '形容词一般放在名词前：a red bag。也可以用主语 + be + 形容词：The bag is red。This 指近处，that 指远处。',
        terms: terms('colors', [
          ['red', '红色的', '/red/', 'This is a red bag.', '这是一个红色的包。'],
          ['green', '绿色的', '/ɡriːn/', 'The leaves are green.', '树叶是绿色的。'],
          ['big', '大的', '/bɪɡ/', 'That is a big house.', '那是一栋大房子。'],
          ['new', '新的', '/nuː/', 'My bike is new.', '我的自行车是新的。'],
        ]),
      },
      {
        id: 'belongings',
        title: '我的书在哪里',
        subtitle: '物品、所属与位置',
        tip: 'my / your / his / her 表示我的、你的、他的、她的。in 是在里面，on 是在表面，under 是在下面；There is 用来介绍某处有一个事物。',
        terms: terms('belongings', [
          ['my', '我的', '/maɪ/', 'This is my book.', '这是我的书。'],
          ['your', '你的', '/jʊr/', 'Is this your bag?', '这是你的包吗？'],
          ['under', '在……下面', '/ˈʌndər/', 'The bag is under the desk.', '包在书桌下面。'],
          ['there is', '有一个', '/ðer ɪz/', 'There is a cup on the table.', '桌上有一个杯子。'],
        ]),
      },
    ],
  },
  {
    id: 'study-work',
    title: '聊聊学习和工作',
    description: '表达习惯，也问问对方的日常。',
    icon: 'book',
    lessons: [
      {
        id: 'school',
        title: '今天学一点什么',
        subtitle: '学习与日常习惯',
        tip: '一般现在时描述习惯：I study every day。主语是 he / she 时，动词通常加 -s：She works here。否定可以用 I do not … / She does not …。',
        terms: terms('school', [
          ['learn', '学习', '/lɜːrn/', 'I learn English every day.', '我每天学英语。'],
          ['teacher', '老师', '/ˈtiːtʃər/', 'Our teacher is kind.', '我们的老师很友善。'],
          ['write', '写', '/raɪt/', 'Please write your name.', '请写下你的名字。'],
          ['every day', '每天', '/ˈevri deɪ/', 'She reads every day.', '她每天阅读。'],
        ]),
      },
      {
        id: 'work',
        title: '你平常做什么',
        subtitle: '职业、提问与能力',
        tip: '问习惯可用 Do you …?，问他人用 Does she …?。can 后面用动词原形：I can swim；不能做用 cannot / can’t。',
        terms: terms('work', [
          ['work', '工作', '/wɜːrk/', 'I work in a small shop.', '我在一家小商店工作。'],
          ['doctor', '医生', '/ˈdɑːktər/', 'My sister is a doctor.', '我姐姐是一名医生。'],
          ['can', '能够', '/kæn/', 'I can speak a little English.', '我能说一点英语。'],
          ['do you', '你是否', '/duː juː/', 'Do you work here?', '你在这里工作吗？'],
        ]),
      },
    ],
  },
  {
    id: 'weather-clothes',
    title: '今天穿什么出门',
    description: '看天气，描述正在发生的事。',
    icon: 'sun',
    lessons: [
      {
        id: 'weather',
        title: '窗外是什么天气',
        subtitle: '天气、季节与感受',
        tip: '谈论天气常用 It is …：It is cold today。It is 可以缩写为 It’s。疑问句把 is 放前面：Is it cold?。',
        terms: terms('weather', [
          ['sunny', '晴朗的', '/ˈsʌni/', 'It is sunny today.', '今天天气晴朗。'],
          ['cold', '寒冷的', '/koʊld/', 'It is cold in winter.', '冬天天气寒冷。'],
          ['rain', '雨', '/reɪn/', 'I like the sound of rain.', '我喜欢雨声。'],
          ['warm', '温暖的', '/wɔːrm/', 'The room is warm.', '房间里很暖和。'],
        ]),
      },
      {
        id: 'clothes',
        title: '带上你的外套',
        subtitle: '衣着与正在做的事',
        tip: '现在进行时用 am / is / are + 动词 -ing：I am wearing a coat。它描述此刻的动作；一般现在时描述经常做的事。',
        terms: terms('clothes', [
          ['coat', '外套', '/koʊt/', 'I am wearing a coat.', '我正穿着一件外套。'],
          ['shoes', '鞋子', '/ʃuːz/', 'These shoes are comfortable.', '这双鞋很舒服。'],
          ['wear', '穿着', '/wer/', 'What do you wear to work?', '你上班穿什么？'],
          ['umbrella', '雨伞', '/ʌmˈbrelə/', 'Take an umbrella with you.', '带上一把雨伞。'],
        ]),
      },
    ],
  },
  {
    id: 'health',
    title: '照顾好自己',
    description: '表达感受，把需要说出来。',
    icon: 'heart',
    lessons: [
      {
        id: 'feelings',
        title: '今天感觉怎么样',
        subtitle: '身体、情绪与状态',
        tip: 'I am + 形容词描述状态：I am tired。I feel + 形容词描述感受：I feel happy。问候对方可以说 How are you feeling?。',
        terms: terms('feelings', [
          ['happy', '开心的', '/ˈhæpi/', 'I feel happy today.', '我今天很开心。'],
          ['tired', '疲倦的', '/ˈtaɪərd/', 'I am tired after work.', '下班后我很累。'],
          ['hungry', '饥饿的', '/ˈhʌŋɡri/', 'Are you hungry?', '你饿了吗？'],
          ['head', '头', '/hed/', 'My head hurts.', '我头疼。'],
        ]),
      },
      {
        id: 'asking-help',
        title: '我需要一点帮助',
        subtitle: '需求与礼貌请求',
        tip: 'I need + 名词表达需求，I need to + 动词表达需要做某事。请求帮助可说 Can you …, please?；紧急情况请直接联系当地急救服务。',
        terms: terms('asking-help', [
          ['need', '需要', '/niːd/', 'I need some water.', '我需要一些水。'],
          ['rest', '休息', '/rest/', 'You need to rest.', '你需要休息。'],
          [
            'hospital',
            '医院',
            '/ˈhɑːspɪtəl/',
            'Where is the nearest hospital?',
            '最近的医院在哪里？',
          ],
          ['please', '请', '/pliːz/', 'Can you help me, please?', '请问你能帮帮我吗？'],
        ]),
      },
    ],
  },
  {
    id: 'stories',
    title: '说说昨天，约定明天',
    description: '把学过的串起来，讲自己的小故事。',
    icon: 'chat',
    lessons: [
      {
        id: 'yesterday',
        title: '昨天过得怎么样',
        subtitle: '过去的事情与经历',
        tip: 'was / were 是 am / is / are 的过去式。很多动词过去式加 -ed（visit → visited），也有不规则变化（go → went）。',
        terms: terms('yesterday', [
          ['yesterday', '昨天', '/ˈjestərdeɪ/', 'I was at home yesterday.', '我昨天在家。'],
          ['was', '曾是；曾在', '/wʌz/', 'The weather was warm.', '那时天气暖和。'],
          ['went', '去了', '/went/', 'We went to the park.', '我们去了公园。'],
          [
            'visited',
            '拜访了；参观了',
            '/ˈvɪzɪtɪd/',
            'I visited my friend yesterday.',
            '我昨天拜访了朋友。',
          ],
        ]),
      },
      {
        id: 'next-step',
        title: '下一次，一起出发',
        subtitle: '未来计划与连接句子',
        tip: 'be going to + 动词表达计划：I am going to read。and 连接并列内容，but 表示转折，because 说明原因。试着组合句子，讲讲你的明日计划。',
        terms: terms('next-step', [
          [
            'going to',
            '打算',
            '/ˈɡoʊɪŋ tə/',
            'I am going to learn English tomorrow.',
            '我打算明天学英语。',
          ],
          ['and', '和；并且', '/ænd/', 'I like tea and coffee.', '我喜欢茶和咖啡。'],
          ['but', '但是', '/bʌt/', 'It is cold, but it is sunny.', '天气寒冷，但是阳光明媚。'],
          [
            'because',
            '因为',
            '/bɪˈkɔːz/',
            'I am happy because you are here.',
            '我很开心，因为你在这里。',
          ],
        ]),
      },
    ],
  },
)

// Keep the original IDs so existing completion, bookmark and review records survive.
export const foundationUnits = [...units]
export const chapters: LanguageChapter[] = stageDefinitions.map((stage, index) => ({
  ...stage,
  units: [
    ...(index < 3 ? foundationUnits.slice(index * 4, index * 4 + 4) : []),
    ...vocabularyUnits(vocabularyBlocks[index]!),
  ],
}))
units.splice(0, units.length, ...chapters.flatMap((chapter) => chapter.units))

export const lessons = units.flatMap((unit) => unit.lessons)
export const allTerms = lessons.flatMap((lesson) => lesson.terms)
export const termChapters = new Map(
  chapters.flatMap((chapter) =>
    chapter.units.flatMap((unit) =>
      unit.lessons.flatMap((lesson) => lesson.terms.map((term) => [term.id, chapter] as const)),
    ),
  ),
)

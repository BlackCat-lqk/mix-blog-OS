import type { LanguageUnit, LanguageTerm } from '@/tsInterface/index'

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

export const lessons = units.flatMap((unit) => unit.lessons)
export const allTerms = lessons.flatMap((lesson) => lesson.terms)

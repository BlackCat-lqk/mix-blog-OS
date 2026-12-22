import type { LanguageArticle, LanguageReadingLevel } from '@/tsInterface/index'

export const readingLevels: {
  id: LanguageReadingLevel
  label: string
  description: string
  pace: number
}[] = [
  { id: 'A1', label: '初识英语', description: '熟悉的生活场景，简单词汇与短句。', pace: 60 },
  { id: 'A2', label: '基础表达', description: '日常小故事，常用连接词与过去时。', pace: 80 },
  { id: 'B1', label: '独立阅读', description: '连贯的叙述，理解事件、原因与感受。', pace: 110 },
  { id: 'B2', label: '拓展视野', description: '更复杂的句式，比较观点与推断含义。', pace: 140 },
  { id: 'C1', label: '深入思考', description: '抽象话题、隐含立场与更精确的表达。', pace: 170 },
  { id: 'C2', label: '细读言外', description: '修辞、语气与细微含义，练习批判性细读。', pace: 190 },
]

function article(
  series: 'cafe' | 'tree',
  level: LanguageReadingLevel,
  summary: string,
  paragraphs: string[][],
  vocabulary: string[][],
  questions: { prompt: string; options: string[]; answer: number; explanation: string }[],
): LanguageArticle {
  return {
    id: `${series}-${level.toLowerCase()}`,
    series,
    level,
    title: series === 'cafe' ? 'The Little Café' : 'A Tree on Our Street',
    subtitle: series === 'cafe' ? '街角的小咖啡馆' : '我们街上的一棵树',
    topic: series === 'cafe' ? '日常与社区' : '城市与自然',
    summary,
    paragraphs: paragraphs.map(([en, zh]) => ({ en: en!, zh: zh! })),
    vocabulary: vocabulary.map(([en, zh, note]) => ({ en: en!, zh: zh!, note: note! })),
    questions,
  }
}

const cafeBasics = [
  {
    prompt: 'Where does Lin go?',
    options: ['To a small café.', 'To a train station.', 'To a school.'],
    answer: 0,
    explanation: '文章中的故事发生在一家小咖啡馆。',
  },
  {
    prompt: 'How does Lin feel at the end?',
    options: ['Angry.', 'Happy and welcome.', 'Afraid.'],
    answer: 1,
    explanation: '朋友和友好的问候让林感到快乐、受到欢迎。',
  },
]
const treeBasics = [
  {
    prompt: 'What is on the street?',
    options: ['A big tree.', 'A new lake.', 'A small farm.'],
    answer: 0,
    explanation: '文章围绕街上的一棵树展开。',
  },
  {
    prompt: 'What do people do near the tree?',
    options: ['Drive very fast.', 'Cut every branch.', 'Sit and enjoy the shade.'],
    answer: 2,
    explanation: '人们在树荫下坐着休息。shade 表示“阴凉处、树荫”。',
  },
]

export const articles: LanguageArticle[] = [
  article(
    'cafe',
    'A1',
    '和林走进一家小店，认识咖啡、朋友和温暖的问候。',
    [
      [
        'There is a small café near my home. Its door is green. I go there on Sunday. My name is Lin. I like this quiet place.',
        '我家附近有一家小咖啡馆。它的门是绿色的。我周日会去那里。我叫林。我喜欢这个安静的地方。',
      ],
      [
        'A woman says, "Good morning!" I ask for a cup of tea. The tea is hot. I sit by the window and read a book.',
        '一位女士说：“早上好！”我要了一杯茶。茶很热。我坐在窗边看书。',
      ],
      [
        'My friend Amy comes in. We talk and drink our tea. People smile at us. I am happy here. This little café feels like home.',
        '我的朋友艾米走进来。我们聊天、喝茶。人们向我们微笑。我在这里很开心。这家小咖啡馆让人感觉像家一样。',
      ],
    ],
    [
      ['near', '在……附近', 'near my home：在我家附近'],
      ['quiet', '安静的', 'a quiet place：一个安静的地方'],
      ['a cup of', '一杯', 'a cup of tea：一杯茶'],
    ],
    cafeBasics,
  ),

  article(
    'tree',
    'A1',
    '一棵树、一张长椅，和街坊们的小小日常。',
    [
      [
        'There is a big tree on our street. It is next to a shop. Its leaves are green. Many birds live in this tree.',
        '我们街上有一棵大树。它在一家商店旁边。它的叶子是绿色的。许多鸟住在这棵树上。',
      ],
      [
        'It is hot today. My father and I sit in the shade. We drink water. A woman walks past with her small dog.',
        '今天很热。我和爸爸坐在树荫下。我们喝水。一位女士带着她的小狗走过。',
      ],
      [
        'Two children come to play. We all say hello. I like this tree. It gives us a cool place to sit and meet our friends.',
        '两个孩子过来玩。我们都互相问好。我喜欢这棵树。它给了我们一个凉快的地方，可以坐下来见朋友。',
      ],
    ],
    [
      ['street', '街道', 'on our street：在我们街上'],
      ['shade', '树荫；阴凉处', 'in the shade：在阴凉处'],
      ['leaves', '叶子（复数）', 'leaf 的复数形式'],
    ],
    treeBasics,
  ),

  article(
    'cafe',
    'A2',
    '一次忘带钱包的经历，让林发现小店里的善意。',
    [
      [
        'Last Sunday, Lin visited a small café near her new flat. It was raining, so she closed her umbrella and hurried inside. The owner, Maya, welcomed her with a smile. There were flowers on every table and soft music in the room.',
        '上周日，林去了新公寓附近的一家小咖啡馆。那天下着雨，她收起雨伞，快步走进店里。店主玛雅微笑着欢迎她。每张桌子上都有花，店里放着轻柔的音乐。',
      ],
      [
        'Lin ordered a tea and a sandwich. When she looked for her wallet, she could not find it. "I left it at home," she said. Maya did not look worried. "You can pay next time," she answered.',
        '林点了一杯茶和一个三明治。当她寻找钱包时，却怎么也找不到。“我把它落在家里了，”她说。玛雅看起来并不担心。“你下次再付就好，”她回答。',
      ],
      [
        'Lin came back the next morning to pay. This time, she brought her friend Amy. They sat by the window and talked to Maya. Lin was new to the city, but she already had a place where she felt welcome.',
        '第二天早上，林回来付款。这次她带来了朋友艾米。她们坐在窗边，和玛雅聊了起来。林刚到这座城市，却已经有了一个让她感到受欢迎的地方。',
      ],
    ],
    [
      ['wallet', '钱包', 'look for her wallet：寻找她的钱包'],
      ['owner', '店主；所有者', 'the owner of the café：咖啡馆的店主'],
      ['next time', '下次', 'You can pay next time.：你可以下次付款。'],
    ],
    [
      {
        prompt: 'Why could Lin not pay on Sunday?',
        options: [
          'The café was closed.',
          'She left her wallet at home.',
          'She did not like the tea.',
        ],
        answer: 1,
        explanation: '林说 I left it at home，it 指的是 wallet。',
      },
      {
        prompt: 'What did Lin do the next morning?',
        options: [
          'She returned with a friend and paid.',
          'She moved to another city.',
          'She bought an umbrella.',
        ],
        answer: 0,
        explanation: '最后一段说明她回来付款，并带来了朋友艾米。',
      },
    ],
  ),

  article(
    'tree',
    'A2',
    '炎热的一天，邻居们一起照顾街边的大树。',
    [
      [
        'There is an old tree outside a small shop on our street. In summer, its branches make a large patch of shade. People often sit there while they wait for the bus. Children like watching the birds in its leaves.',
        '我们街上一家小商店外有一棵老树。夏天，它的枝叶形成一大片树荫。人们等公交车时经常坐在那里。孩子们喜欢观察树叶间的鸟。',
      ],
      [
        'Last week, the weather was very hot and dry. The shop owner noticed that the ground around the tree was hard. She brought a bucket of water. Soon, two neighbours came out to help her water the tree.',
        '上周天气又热又干。店主注意到树周围的土地很硬。她提来一桶水。不久，两个邻居也出来帮她给树浇水。',
      ],
      [
        'They decided to look after it together. On Saturday, they put a bench under the branches. Now more people stop to rest in the shade. A simple job has given the neighbours a reason to talk to each other.',
        '他们决定一起照顾它。周六，他们在树枝下放了一张长椅。现在，更多人会停下来在树荫中休息。一件简单的工作让邻居们有了彼此交谈的理由。',
      ],
    ],
    [
      ['branch', '树枝', 'branches 是复数形式'],
      ['neighbour', '邻居', '英式拼写；美式拼写为 neighbor'],
      ['look after', '照顾', 'look after the tree：照顾这棵树'],
    ],
    [
      {
        prompt: 'Why did people water the tree?',
        options: ['It was hot and dry.', 'The bus was late.', 'The shop was new.'],
        answer: 0,
        explanation: '第二段的天气和干硬的土地说明了浇水的原因。',
      },
      {
        prompt: 'What changed after the neighbours worked together?',
        options: [
          'The tree disappeared.',
          'People stopped using the street.',
          'More people stopped to rest and talk.',
        ],
        answer: 2,
        explanation: '最后一段提到更多人停下来休息，邻里也开始交谈。',
      },
    ],
  ),

  article(
    'cafe',
    'B1',
    '一次意外的停电，改变了一家咖啡馆里人与人的距离。',
    [
      [
        'When Lin moved to the city, she expected to make friends quickly. Instead, she found herself spending most evenings alone. The café on her corner was always busy, but everyone seemed occupied with a screen. She visited regularly without learning a single customer’s name.',
        '林搬到这座城市时，本以为很快就能交到朋友。可她发现，自己大多数晚上都独自度过。街角的咖啡馆总是很热闹，但每个人似乎都忙着看屏幕。她常去那里，却连一位顾客的名字都不知道。',
      ],
      [
        'One afternoon, a power cut interrupted the usual routine. Without internet or working coffee machines, the owner brought out a pot of tea and a box of cards. A few customers complained at first. Then someone asked Lin to join a game, and the conversation gradually became louder than the rain outside.',
        '一天下午，停电打断了平常的节奏。没有网络，咖啡机也无法工作，店主便端出一壶茶，拿出一盒纸牌。起初有几位顾客抱怨。后来，有人邀请林加入游戏，谈话声渐渐盖过了窗外的雨声。',
      ],
      [
        'By the time the electricity returned, nobody was in a hurry to leave. Lin suggested meeting again the following week. The café still provides internet access, but Thursday evenings are now reserved for games. What began as an inconvenience became a habit that helped strangers feel less alone.',
        '电力恢复时，谁都不急着离开。林提议下周再聚。咖啡馆仍提供网络，但周四晚上现在留给了游戏。一次不便最终变成一种习惯，让陌生人不再那么孤独。',
      ],
    ],
    [
      ['occupied with', '忙于；专注于', '描述注意力被某件事占据'],
      ['power cut', '停电', '美式英语也常说 power outage'],
      ['inconvenience', '不便', '这里指停电带来的麻烦'],
    ],
    [
      {
        prompt: 'What first encouraged the customers to talk?',
        options: ['A cheaper menu.', 'A power cut and a shared game.', 'A new social media app.'],
        answer: 1,
        explanation: '停电让屏幕暂时失去作用，店主的茶和纸牌促成了交流。',
      },
      {
        prompt: 'What is the main idea?',
        options: [
          'An unexpected problem can create a useful connection.',
          'Cafés should never offer internet.',
          'Moving to a city is always a mistake.',
        ],
        answer: 0,
        explanation: '最后一句点出主旨：一次不便转化为减少孤独的共同习惯。',
      },
    ],
  ),

  article(
    'tree',
    'B1',
    '一张停车场改造通知，让大家重新看见一棵老树的价值。',
    [
      [
        'For years, the old tree outside the corner shop was simply part of the background. Commuters waited beneath it, children collected its fallen leaves, and the shopkeeper swept the pavement each morning. Few people noticed how often their routines brought them back to the same patch of shade.',
        '多年来，街角商店外的老树只是背景的一部分。通勤者在树下等候，孩子们收集落叶，店主每天清扫人行道。很少有人注意到，日常生活一次次将他们带回同一片树荫。',
      ],
      [
        'That changed when a notice announced plans to remove the tree and create two parking spaces. At a neighbourhood meeting, residents described what would be lost. One woman explained that her elderly father rested there on his daily walk. Another brought photographs showing birds nesting in the branches.',
        '一张通知改变了这一切：老树将被移除，以增加两个停车位。邻里会议上，居民描述了可能失去的东西。一位女士说，她年迈的父亲每天散步时会在那里休息。另一位居民带来了鸟儿在树枝间筑巢的照片。',
      ],
      [
        'The council agreed to reconsider the design. Residents also offered to keep the area clean and water the tree during dry weather. They did not all agree about parking, but they discovered a shared interest in making the street pleasant. Protecting the tree became a practical way of caring for their neighbourhood.',
        '市政部门同意重新考虑设计。居民也主动提出保持周围清洁，并在干旱时浇水。他们对停车问题并非意见一致，却发现大家都希望街道宜人。保护老树成了照顾社区的一种切实方式。',
      ],
    ],
    [
      ['resident', '居民', '与 neighbourhood（社区、街坊）搭配'],
      ['reconsider', '重新考虑', 're- 常有“再次”的含义'],
      ['shared interest', '共同关切；共同兴趣', '这里指对宜居街道的共同重视'],
    ],
    [
      {
        prompt: 'Why did residents attend the meeting?',
        options: [
          'To choose a new shopkeeper.',
          'To ask for more buses.',
          'To discuss a plan that threatened the tree.',
        ],
        answer: 2,
        explanation: '移树以增加停车位的通知，引发了邻里讨论。',
      },
      {
        prompt: 'Did everyone agree about parking?',
        options: [
          'No, but they found something they cared about together.',
          'Yes, nobody wanted any cars.',
          'The article says nothing about it.',
        ],
        answer: 0,
        explanation: '最后一段明确说 did not all agree，但他们找到了共同关切。',
      },
    ],
  ),

  article(
    'cafe',
    'B2',
    '小店要不要禁止笔记本电脑？在生意与社区之间寻找平衡。',
    [
      [
        'Maya’s café had become a popular workplace long before she realised that popularity could be a problem. Tables remained occupied for hours by customers who bought a single drink, while neighbours looking for a brief conversation often found nowhere to sit. Revenue was falling even as the room appeared permanently full.',
        '早在玛雅意识到受欢迎也可能是个问题之前，她的咖啡馆就成了热门办公地点。只买一杯饮料的顾客一坐就是数小时，想短暂聊聊天的邻居却常找不到座位。店里看起来总是满满当当，营业收入却在下降。',
      ],
      [
        'Her first response was to consider a complete ban on laptops. Yet several regulars depended on the café because their homes were crowded or their internet connections unreliable. Treating every laptop user as an obstacle, she came to think, would solve one difficulty by creating another. Instead, she asked customers how the space might serve different needs.',
        '她的第一反应是考虑全面禁止笔记本电脑。然而，有几位常客依赖这家店，因为家里拥挤，或网络不稳定。她渐渐觉得，把每个用电脑的人都当成障碍，只会在解决一个困难的同时制造另一个。于是，她转而询问顾客，这个空间怎样才能兼顾不同需求。',
      ],
      [
        'The resulting arrangement reserved large tables for shared work in the mornings and made the front room screen-free after four. It required reminders and occasional adjustments, and it did not satisfy everyone. Nevertheless, sales improved and conversations returned. Maya’s experience suggests that a welcoming place is maintained less by the absence of rules than by a willingness to negotiate fair ones.',
        '最终的安排是：上午将大桌留作共享办公，下午四点后前厅不使用屏幕。规则需要提醒和偶尔调整，也没能让所有人满意。不过，销售情况好转，交谈声也回来了。玛雅的经历说明，维系一个友好空间，靠的与其说是没有规则，不如说是愿意协商公平的规则。',
      ],
    ],
    [
      ['revenue', '营业收入', '不等同于 profit（扣除成本后的利润）'],
      ['an obstacle', '障碍', '把某人或某事视作妨碍目标的因素'],
      ['negotiate', '协商', 'negotiate fair rules：协商公平的规则'],
    ],
    [
      {
        prompt: 'Why did Maya reject a complete laptop ban?',
        options: [
          'She could not afford signs.',
          'It would ignore some customers’ genuine needs.',
          'Every customer opposed it.',
        ],
        answer: 1,
        explanation: '有些顾客因居住条件或网络原因需要这个工作空间，全面禁令会忽视这些需求。',
      },
      {
        prompt: 'What does the final sentence imply?',
        options: [
          'Fair rules can help sustain an inclusive space.',
          'A café needs no rules.',
          'Profit and conversation can never coexist.',
        ],
        answer: 0,
        explanation: 'less … than … 在这里强调协商公平规则，比完全没有规则更重要。',
      },
    ],
  ),

  article(
    'tree',
    'B2',
    '树荫如何进入城市决策？比较数字背后的收益与代价。',
    [
      [
        'When a street redesign proposed replacing a mature tree with additional parking, the initial report described the decision as a straightforward exchange: one tree for two useful spaces. Residents challenged that calculation. Although parking could be counted immediately, the tree’s contribution was spread across activities that rarely appeared in official records.',
        '当街道改造计划提出用更多停车位取代一棵成树时，最初的报告将它描述为简单交换：一棵树，换两个有用的车位。居民质疑这种计算。停车位可以立即计数，但树木的贡献分散在各种活动中，很少出现在官方记录里。',
      ],
      [
        'To make those benefits visible, a local teacher organised a week of observations. Volunteers recorded where pedestrians stopped, measured temperatures in sunny and shaded areas, and interviewed nearby shopkeepers. Their small study could not prove that the tree caused every positive outcome. It did, however, show that removing it involved more than a change to the street’s appearance.',
        '为了让这些好处可见，一位当地教师组织了一周观察。志愿者记录行人在哪里停留，测量日照与阴影区域的温度，并采访附近店主。这项小研究无法证明每项积极结果都由树木造成。但它确实表明，移除老树涉及的远不止街道外观变化。',
      ],
      [
        'The revised plan retained the tree while reducing parking elsewhere by a single space. Neither side received everything it wanted, and questions about access remained. The outcome nevertheless illustrated the value of broadening the evidence considered in public decisions. What looks efficient on paper may be less convincing once everyday experience is included in the account.',
        '修改后的计划保留老树，并在别处减少一个停车位。双方都没有完全如愿，通行问题也依然存在。但结果仍体现了公共决策扩大证据范围的价值。把日常体验纳入考量后，纸面上看似高效的安排，可能就不那么有说服力了。',
      ],
    ],
    [
      ['mature tree', '成树', 'mature 这里表示已经充分生长'],
      ['outcome', '结果', 'positive outcome：积极的结果'],
      ['on paper', '在纸面上；理论上', '与实际日常体验形成对照'],
    ],
    [
      {
        prompt: 'What limitation of the study is acknowledged?',
        options: [
          'It only counted cars.',
          'It proved every benefit was caused by the tree.',
          'It could not establish every causal connection.',
        ],
        answer: 2,
        explanation: 'could not prove … caused 明确承认了因果推断的局限。',
      },
      {
        prompt: 'What is the author’s central point?',
        options: [
          'Only measurable benefits matter.',
          'Everyday experience should inform public decisions.',
          'Parking is never necessary.',
        ],
        answer: 1,
        explanation: '文章主张扩大公共决策所采用的证据范围，而非完全否定停车需求。',
      },
    ],
  ),

  article(
    'cafe',
    'C1',
    '当“社区感”成为卖点，真正的归属感该由谁定义？',
    [
      [
        'The brochure for the redeveloped neighbourhood promised a café that would "bring people together". Its photographs showed communal tables, abundant plants and customers whose apparent ease suggested that belonging could be designed into a room. Maya, who had run a modest café nearby for fifteen years, regarded the promise with a mixture of curiosity and unease. Her regulars certainly valued company, but they rarely described it in the language of a property advertisement.',
        '新改造街区的宣传册承诺，一家咖啡馆将“让人们相聚”。照片里有共享长桌、繁茂植物，还有看似自在的顾客，仿佛归属感能直接嵌进空间设计。玛雅在附近经营一家朴素咖啡馆已有十五年，她对这番承诺既好奇又不安。她的常客的确看重陪伴，却很少用房地产广告里的语言描述它。',
      ],
      [
        'What sustained Maya’s place was not simply its appearance. It was the unadvertised discretion with which she accommodated a late payment, recognised an unfamiliar silence, or allowed a meeting to overrun. Such gestures were neither universally available nor entirely selfless: the business still had bills to pay. Yet their significance lay precisely in being responses to particular people rather than components of a reproducible customer experience.',
        '维系玛雅小店的，并不只是外观。还有那些不被宣传的体谅：容许延后付款，留意异样的沉默，或让一场聚会多延续一会儿。这些举动既不是对所有人都适用，也并非全然无私——生意仍有账单要付。但其意义恰在于，它们是对具体之人的回应，而非可复制顾客体验的组成部件。',
      ],
      [
        'To contrast an authentic local café with a manufactured alternative too neatly would, however, obscure the compromises both must make. An attractive new venue can foster meaningful relationships, just as a familiar one can exclude newcomers. The more useful question is not which room looks communal, but who can enter, remain and influence its conventions. Belonging is less a finished amenity than an ongoing negotiation whose terms deserve attention.',
        '不过，若把“真实的本地小店”与“制造出来的替代品”区分得过于整齐，就会掩盖两者都必须作出的妥协。漂亮的新场所可以促成有意义的关系，熟悉的老店也可能排斥新来者。更有用的问题不是哪个房间看着更有社区感，而是谁能进入、停留并影响它的惯例。归属感与其说是现成设施，不如说是一场持续协商，其条款值得关注。',
      ],
    ],
    [
      ['discretion', '酌情处理；判断力', '此处指根据具体情境灵活体谅'],
      ['obscure', '掩盖；使模糊', '动词，强调过于简单的对比遮蔽了复杂现实'],
      ['amenity', '便利设施；宜人条件', 'finished amenity 暗示一种可直接交付的配套产品'],
    ],
    [
      {
        prompt: 'Why does the author qualify the contrast between the two cafés?',
        options: [
          'To argue that both familiar and new venues can include or exclude.',
          'To claim that design never matters.',
          'To deny that Maya has regular customers.',
        ],
        answer: 0,
        explanation: '第三段修正了“旧的真实、新的虚假”的二元对立，强调两者都有包容或排斥的可能。',
      },
      {
        prompt: 'How is belonging ultimately characterised?',
        options: [
          'As a fixed visual style.',
          'As an ongoing negotiation about participation.',
          'As a service guaranteed by an advertisement.',
        ],
        answer: 1,
        explanation: '结尾将归属感定义为持续协商，关键在于谁能够参与并影响规则。',
      },
    ],
  ),

  article(
    'tree',
    'C1',
    '从一棵老树出发，思考城市中什么能被计量、什么容易被遗漏。',
    [
      [
        'The argument over a single street tree initially appeared disproportionate to its subject. A transport consultant had recommended its removal to improve vehicle access, while residents responded with recollections of conversations, summer shade and familiar birdsong. In the formal consultation, these accounts risked being classified as sentiment, set against measurements presented as if they involved no comparable acts of interpretation.',
        '围绕一棵行道树的争论，最初显得与对象的规模不相称。交通顾问建议移树以改善车辆通行，居民则用交谈、夏日树荫和熟悉鸟鸣的记忆回应。在正式咨询中，这些描述可能被归为情感，与之对立的测量数据却被呈现得仿佛不涉及同样的解释行为。',
      ],
      [
        'This was not a dispute in which evidence stood on one side and feeling on the other. Choosing to measure turning space rather than the comfort of a slow pedestrian already established a hierarchy of interests. Residents strengthened their case by gathering temperature readings and documenting patterns of use, but the need to translate experience into authorised categories also revealed the limits of those categories.',
        '这并不是证据站在一边、情感站在另一边的争论。选择测量转弯空间而不是慢行者的舒适度，本身就确立了利益的优先次序。居民通过收集温度数据、记录使用规律来加强论证，但将体验转译成获认可类别的必要性，也暴露了这些类别的局限。',
      ],
      [
        'The eventual decision to retain the tree should not be mistaken for a general rule that preservation is always preferable. Streets change, and competing needs cannot invariably be reconciled. Its more durable lesson concerns the framing of the question: whose inconvenience counts, which timescale is adopted, and what disappears when only readily comparable quantities are admitted? A credible planning process must make those choices open to challenge rather than conceal them within a supposedly neutral calculation.',
        '最终保留老树的决定，不应被误读为“保留永远更好”的普遍准则。街道会改变，相互竞争的需求也并非总能调和。更持久的启示在于问题如何被界定：谁的不便算数，采用哪一种时间尺度，而当只有易于比较的量被接受时，又有什么消失了？可信的规划程序必须让这些选择接受质疑，而不是把它们藏在所谓中立的计算中。',
      ],
    ],
    [
      ['disproportionate', '不成比例的', 'disproportionate to：与……不相称'],
      ['hierarchy of interests', '利益的优先次序', '衡量指标的选择本身就隐含优先权'],
      ['framing', '界定问题的方式', '决定哪些问题进入讨论、如何被描述'],
    ],
    [
      {
        prompt: 'What assumption does the article challenge?',
        options: [
          'That trees provide shade.',
          'That official measurements are free from interpretive choices.',
          'That residents can gather data.',
        ],
        answer: 1,
        explanation: '文章质疑的是“测量天然中立、居民体验只是感情”的假设。',
      },
      {
        prompt: 'What should a credible planning process do?',
        options: [
          'Always preserve every tree.',
          'Exclude experiences that cannot be measured.',
          'Expose its priorities and assumptions to challenge.',
        ],
        answer: 2,
        explanation: '最后一句强调，让框架和价值选择公开接受质疑，而不是规定所有案件的固定结果。',
      },
    ],
  ),

  article(
    'cafe',
    'C2',
    '细读“像以前一样”的双重意味：熟悉，还是被熟悉所困？',
    [
      [
        '"The usual?" Maya asked, and Lin, who had once found the question almost unbearably kind, hesitated. For years the café had offered her the relief of being spared an explanation. Her order arrived without negotiation; a place at the window seemed to await her even when it did not. To be recognised in this way was to possess a small, dependable exception to the city’s indifference. Only lately had she begun to wonder whether the exception exacted a price.',
        '“还是老样子？”玛雅问。林犹豫了——曾经，这个问题温柔得几乎令她承受不住。多年来，咖啡馆让她得以免于解释。点单无需商量；即使窗边并没有空位，那里也像一直为她留着。以这种方式被认出，意味着在城市的冷漠中拥有一个小小而可靠的例外。只是最近，她开始怀疑，这个例外是否也索取代价。',
      ],
      [
        'It would be absurd, she knew, to charge a cup of tea with the burden of a fixed identity. Nobody prevented her from ordering coffee. Nevertheless, the effortless prediction of her preferences made change feel curiously theatrical, as though a different drink would require an announcement. The comfort lay not merely in being known but in knowing how she was known, and that second certainty, so easily mistaken for the first, had acquired the quiet force of an obligation.',
        '她知道，把身份固定的重担归咎于一杯茶，未免荒唐。没人阻止她点咖啡。然而，偏好被轻易预知，却让改变显得奇异地戏剧化，仿佛换一种饮料都得先郑重宣布。安慰不仅来自被了解，也来自清楚自己是如何被了解的；后者很容易被误当作前者，而这第二重确定性，已悄悄获得了义务般的力量。',
      ],
      [
        '"Not today," Lin said at last. Maya waited, neither wounded nor conspicuously encouraging. The pause was so ordinary that Lin almost laughed. She ordered coffee; the room did not rearrange itself. What she had mistaken for the café’s insistence might have been her own investment in its predictability. Yet to dismiss the hesitation as wholly imaginary would be another simplification. Familiarity affords us a place partly by giving us a part to play. Its generosity is greatest, perhaps, when the part can be revised without the place being withdrawn.',
        '“今天不了，”林终于说。玛雅等着，既没有受伤，也没有刻意鼓励。停顿如此平常，林几乎笑出声。她点了咖啡，房间并未因此重组。她误以为是咖啡馆坚持的东西，也许只是自己对可预测性的依赖。但若把那份犹豫完全视为想象，又是另一种简化。熟悉之所以给予我们位置，部分是因为它也给予我们一个角色。它最慷慨之处，也许在于角色可以改写，而位置不会因此被收回。',
      ],
    ],
    [
      ['exact a price', '索取代价', 'exact 在这里是动词，不是“精确的”'],
      ['conspicuously', '显眼地；刻意引人注意地', 'neither … nor … 描述玛雅反应的克制'],
      ['a part to play', '需要扮演的角色', '同时呼应参与社区与身份角色两层含义'],
    ],
    [
      {
        prompt: 'What does Maya’s unremarkable response unsettle?',
        options: [
          'The café’s ability to make coffee.',
          'The idea that Lin’s usual order is an unavoidable demand imposed by the café.',
          'Lin’s memory of the city’s geography.',
        ],
        answer: 1,
        explanation:
          '玛雅平常的等待动摇了林的假设：固定角色的压力未必完全由咖啡馆施加，也可能来自林对可预测性的依赖。',
      },
      {
        prompt: 'Which reading best captures the final sentence?',
        options: [
          'Genuine welcome should allow a person to change without forfeiting belonging.',
          'Community requires people never to change.',
          'Familiarity is always a form of hostility.',
        ],
        answer: 0,
        explanation: '结尾既保留对熟悉的肯定，也提出条件：角色可以改变，归属不必被撤回。',
      },
    ],
  ),

  article(
    'tree',
    'C2',
    '一棵被“保留”的树，是否还能保留自己的历史？',
    [
      [
        'The tree survived the redevelopment, a fact the council’s publicity treated as the unambiguous conclusion of a difficult story. In the artist’s impression it stood, newly isolated, above a circle of immaculate paving. Gone were the uneven bench, the shop’s improvised noticeboard and the low wall on which children had balanced. The tree was demonstrably present. Whether the place had been preserved was a less convenient question, and therefore not one the caption invited.',
        '那棵树在改造中幸存了。市政宣传将这一事实视为复杂故事毫无歧义的结局。在效果图中，它独自立于整洁铺装的圆环之上。凹凸不平的长椅、店铺临时拼成的告示板，以及孩子们曾踩着保持平衡的矮墙，都消失了。树显然还在。这个地方是否也被保留下来，却是一个不太方便的问题，因此也不是图片说明愿意引导的问题。',
      ],
      [
        'To object to the new paving on these grounds risks sounding like a partisan of neglect. The old bench was uncomfortable; the wall was not accessible to everyone; memory is an unreliable guarantor of justice. Yet the tidiness of the replacement did more than remedy defects. By removing the untidy accretions through which different users had made claims upon the space, it also narrowed the evidence that such claims had ever existed. Conservation became, paradoxically, a means of editing the past it professed to honour.',
        '以这些理由反对新铺装，可能听起来像是在替疏于维护辩护。旧长椅确实不舒服，矮墙也并非人人都能使用，记忆更不是公正的可靠担保。但整洁的替代物所做的，不只是修补缺陷。不同使用者借以表达空间诉求的零散痕迹被移除后，证明这些诉求曾存在过的证据也随之缩减。保护反而成了编辑过去的手段，而它声称敬重的正是那段过去。',
      ],
      [
        'This does not render the tree’s survival trivial, nor does it establish that every accumulated object deserved to remain. It does suggest that preservation cannot be read off an inventory of surviving things. A place endures through practices as well as materials, and practices require the latitude to leave inconvenient traces. If the retained tree is to be more than a reassuring emblem, the space around it must remain available to uses that no rendering has anticipated, including those that will eventually disturb the picture’s admirable composure.',
        '这并不让老树的幸存变得无关紧要，也不能证明所有累积之物都理应留下。它提示的是：保护不能仅凭幸存物品的清单来判断。一个地方通过实践与材料共同延续，而实践需要留下不便痕迹的余地。若被保留的树不只是一枚令人安心的符号，它周围的空间就必须继续容纳效果图未曾预见的用途，包括那些最终会打破画面优雅秩序的用途。',
      ],
    ],
    [
      ['accretions', '逐渐累积之物', '此处指长期使用留下的零散物件与痕迹'],
      ['read off', '直接据……读出；推定', 'cannot be read off：不能仅凭表面清单推断'],
      ['latitude', '自由度；余地', '这里不是地理上的“纬度”'],
    ],
    [
      {
        prompt: 'What does the reference to “a partisan of neglect” accomplish?',
        options: [
          'It proves that the council acted illegally.',
          'It anticipates an objection before distinguishing maintenance from erasure.',
          'It rejects any need to repair public spaces.',
        ],
        answer: 1,
        explanation:
          '作者先承认旧设施的缺陷，预先回应“美化失修”的反驳，再区分改善设施与抹去使用痕迹。',
      },
      {
        prompt: 'Why might an unanticipated use be valuable?',
        options: [
          'It guarantees that every old object will remain.',
          'It makes all planning unnecessary.',
          'It allows a place to remain open to lived practices beyond its official image.',
        ],
        answer: 2,
        explanation: '最后一段强调，场所的延续需要实际使用的自由，不能仅服从效果图中预设的秩序。',
      },
    ],
  ),
]

import type { LanguageVocabularyBlock } from '@/tsInterface/index'

export const a1Vocabulary: LanguageVocabularyBlock[][] = [
  [
    {
      id: 'a1-people',
      title: '认识身边的人',
      lessonTitles: ['你和我', '家人与伙伴'],
      tip: 'I 和 you 分别表示我和你；he 和 she 指他和她。介绍某人时可以使用 This is …，再加上姓名或身份。',
      rows: `
I|我|/aɪ/|I am ready.|我准备好了。
you|你；你们|/juː/|You are my friend.|你是我的朋友。
he|他|/hiː/|He is a teacher.|他是一名老师。
she|她|/ʃiː/|She is at home.|她在家。
boy|男孩|/bɔɪ/|The boy is reading.|那个男孩正在阅读。
girl|女孩|/ɡɜːrl/|The girl has a book.|那个女孩有一本书。
man|男人|/mæn/|The man is my uncle.|那个男人是我叔叔。
woman|女人|/ˈwʊmən/|The woman is a doctor.|那个女人是一名医生。`,
    },
    {
      id: 'a1-food',
      title: '餐桌上的小词',
      lessonTitles: ['早餐准备好了', '水果和饮料'],
      tip: '可数名词可以用 a / an 表示一个，例如 an egg。milk 和 bread 通常不可数，可以用 some 表示一些。',
      rows: `
bread|面包|/bred/|I eat bread for breakfast.|我早餐吃面包。
egg|鸡蛋|/eɡ/|Would you like an egg?|你想吃一个鸡蛋吗？
milk|牛奶|/mɪlk/|The milk is in the fridge.|牛奶在冰箱里。
tea|茶|/tiː/|A cup of tea, please.|请给我一杯茶。
apple|苹果|/ˈæpəl/|This apple is sweet.|这个苹果很甜。
banana|香蕉|/bəˈnænə/|I have a banana.|我有一根香蕉。
juice|果汁|/dʒuːs/|She drinks orange juice.|她喝橙汁。
cake|蛋糕|/keɪk/|The cake is for you.|这个蛋糕是给你的。`,
    },
    {
      id: 'a1-home',
      title: '看一看家里',
      lessonTitles: ['房间里的物品', '门里与窗外'],
      tip: '用 in the room 表达在房间里。询问物品的位置时可以说 Where is the …?，回答时用 It is …。',
      rows: `
room|房间|/ruːm/|My room is small.|我的房间很小。
bed|床|/bed/|The cat is on the bed.|猫在床上。
chair|椅子|/tʃer/|Please sit on this chair.|请坐在这把椅子上。
table|桌子|/ˈteɪbəl/|Dinner is on the table.|晚餐在桌上。
door|门|/dɔːr/|Please open the door.|请开门。
window|窗户|/ˈwɪndoʊ/|The window is open.|窗户开着。
key|钥匙|/kiː/|Here is your key.|这是你的钥匙。
bag|包|/bæɡ/|My bag is on the chair.|我的包在椅子上。`,
    },
    {
      id: 'a1-actions',
      title: '每天都会做的事',
      lessonTitles: ['吃喝与行动', '简单的小指令'],
      tip: '动词原形可以用于简单指令，例如 Sit down, please。描述自己的动作时，在动词前加 I：I read a book。',
      rows: `
eat|吃|/iːt/|We eat at home.|我们在家吃饭。
drink|喝|/drɪŋk/|I drink water every morning.|我每天早上喝水。
go|去|/ɡoʊ/|Let us go home.|我们回家吧。
come|来|/kʌm/|Please come here.|请到这里来。
sit|坐|/sɪt/|Please sit down.|请坐下。
stand|站立|/stænd/|Stand near the door.|站在门边。
open|打开|/ˈoʊpən/|Open your book, please.|请打开你的书。
close|关闭|/kloʊz/|Close the window, please.|请关上窗户。`,
    },
  ],
  [
    {
      id: 'a1-count',
      title: '数量和顺序',
      lessonTitles: ['再数几个数字', '从第一到最后'],
      tip: '数字可以放在可数名词复数前：four books。first 和 last 表示顺序，通常与 the 连用：the first lesson。',
      rows: `
four|四|/fɔːr/|There are four chairs.|有四把椅子。
five|五|/faɪv/|I have five pencils.|我有五支铅笔。
six|六|/sɪks/|The shop closes at six.|商店六点关门。
seven|七|/ˈsevən/|There are seven days in a week.|一周有七天。
eight|八|/eɪt/|The bus comes at eight.|公交车八点来。
nine|九|/naɪn/|We start work at nine.|我们九点开始工作。
first|第一的|/fɜːrst/|This is my first lesson.|这是我的第一节课。
last|最后的|/læst/|Take the last seat.|坐最后那个座位吧。`,
    },
    {
      id: 'a1-calendar',
      title: '日历和钟表',
      lessonTitles: ['一周的安排', '早晚与钟点'],
      tip: '具体星期前用 on：on Tuesday。morning 和 evening 前通常用 in the，night 常与 at 搭配。',
      rows: `
Tuesday|星期二|/ˈtuːzdeɪ/|We meet on Tuesday.|我们星期二见面。
Wednesday|星期三|/ˈwenzdeɪ/|The class is on Wednesday.|课在星期三。
Thursday|星期四|/ˈθɜːrzdeɪ/|Thursday is a busy day.|星期四是忙碌的一天。
Friday|星期五|/ˈfraɪdeɪ/|I finish early on Friday.|我星期五提前结束工作。
Saturday|星期六|/ˈsætərdeɪ/|We play on Saturday.|我们星期六一起玩。
Sunday|星期日|/ˈsʌndeɪ/|Sunday is a quiet day.|星期日是安静的一天。
hour|小时|/ˈaʊər/|The trip takes an hour.|这趟旅程需要一个小时。
minute|分钟|/ˈmɪnɪt/|Wait one minute, please.|请等一分钟。`,
    },
    {
      id: 'a1-places',
      title: '社区里的地方',
      lessonTitles: ['买东西和寄信', '学习和散步'],
      tip: '地点可以接在 go to 后面：go to the library。表示在某地，可用 at 或 in，需结合具体场景学习。',
      rows: `
shop|商店|/ʃɑːp/|The shop sells fruit.|这家商店卖水果。
market|市场|/ˈmɑːrkɪt/|We buy food at the market.|我们在市场买食物。
bank|银行|/bæŋk/|The bank is near the station.|银行在车站附近。
post office|邮局|/ˈpoʊst ɔːfɪs/|The post office opens at nine.|邮局九点开门。
library|图书馆|/ˈlaɪbreri/|I read at the library.|我在图书馆读书。
school|学校|/skuːl/|Our school has a garden.|我们学校有一个花园。
street|街道|/striːt/|This street is quiet.|这条街很安静。
garden|花园|/ˈɡɑːrdən/|Flowers grow in the garden.|花园里长着花。`,
    },
    {
      id: 'a1-contrast',
      title: '小小的比较',
      lessonTitles: ['长短与快慢', '冷热与远近'],
      tip: '形容词可以描述名词，也能接在 be 后：The road is long。成对记忆反义词，能帮助你描述差别。',
      rows: `
long|长的|/lɔːŋ/|This is a long road.|这是一条长路。
short|短的|/ʃɔːrt/|The story is short.|这个故事很短。
fast|快的；快地|/fæst/|That train is fast.|那列火车很快。
slow|慢的|/sloʊ/|The bus is slow today.|今天公交车很慢。
hot|热的|/hɑːt/|The soup is hot.|汤很热。
cool|凉爽的|/kuːl/|The air is cool.|空气很凉爽。
near|在……附近|/nɪr/|The café is near my home.|咖啡馆在我家附近。
far|远的；远地|/fɑːr/|The station is far away.|车站很远。`,
    },
  ],
  [
    {
      id: 'a1-questions',
      title: '把问题问清楚',
      lessonTitles: ['谁在哪里做什么', '何时为什么怎样'],
      tip: '特殊疑问词通常放在问题开头。what 问内容，who 问人，where 问地点；注意后面的助动词或 be 动词位置。',
      rows: `
what|什么|/wʌt/|What is your name?|你叫什么名字？
who|谁|/huː/|Who is at the door?|谁在门口？
where|哪里|/wer/|Where do you live?|你住在哪里？
when|什么时候|/wen/|When does the shop open?|商店什么时候开门？
why|为什么|/waɪ/|Why are you smiling?|你为什么在微笑？
how|怎样|/haʊ/|How do you go to school?|你怎样去上学？
which|哪一个|/wɪtʃ/|Which bag is yours?|哪个包是你的？
whose|谁的|/huːz/|Whose coat is this?|这是谁的外套？`,
    },
    {
      id: 'a1-quantities',
      title: '多少与多常',
      lessonTitles: ['一些和很多', '频率与数量'],
      tip: 'many 用于可数名词复数，much 用于不可数名词。some 常用于肯定句，any 常用于否定句和疑问句。',
      rows: `
some|一些|/sʌm/|I need some paper.|我需要一些纸。
any|任何；一些|/ˈeni/|Do you have any questions?|你有什么问题吗？
many|许多的|/ˈmeni/|There are many trees here.|这里有很多树。
much|许多；大量|/mʌtʃ/|We do not have much time.|我们没有太多时间。
always|总是|/ˈɔːlweɪz/|She always arrives early.|她总是很早到。
usually|通常|/ˈjuːʒuəli/|I usually walk to work.|我通常步行上班。
sometimes|有时|/ˈsʌmtaɪmz/|We sometimes eat outside.|我们有时在外面吃饭。
never|从不|/ˈnevər/|He never drinks coffee.|他从不喝咖啡。`,
    },
    {
      id: 'a1-activities',
      title: '一起活动起来',
      lessonTitles: ['运动和出行', '听说读看'],
      tip: 'can 后接动词原形表达能力：I can swim。like 后可接动词 -ing 形式：I like drawing。',
      rows: `
walk|步行|/wɔːk/|We walk in the park.|我们在公园散步。
run|跑步|/rʌn/|I run every Sunday.|我每个星期日跑步。
swim|游泳|/swɪm/|Can you swim?|你会游泳吗？
ride|骑|/raɪd/|I ride my bike to school.|我骑自行车上学。
listen|听|/ˈlɪsən/|Listen to the teacher.|听老师讲。
speak|说；讲|/spiːk/|Please speak slowly.|请说慢一点。
watch|观看|/wɑːtʃ/|We watch a film together.|我们一起看一部电影。
draw|画|/drɔː/|She can draw a bird.|她会画鸟。`,
    },
    {
      id: 'a1-connections',
      title: '把句子接起来',
      lessonTitles: ['之前和之后', '可能与应该'],
      tip: 'before 和 after 可以连接时间或事件。should 表示建议，must 表示较强的必要性，后面都接动词原形。',
      rows: `
before|在……之前|/bɪˈfɔːr/|Wash your hands before lunch.|午饭前洗手。
after|在……之后|/ˈæftər/|We talk after class.|我们课后聊天。
then|然后|/ðen/|Read the text, then answer.|先读文章，然后回答。
or|或者|/ɔːr/|Would you like tea or water?|你想喝茶还是水？
so|所以|/soʊ/|It is late, so we leave.|时间晚了，所以我们离开。
must|必须|/mʌst/|You must stop here.|你必须在这里停下。
should|应该|/ʃʊd/|You should take a break.|你应该休息一下。
maybe|也许|/ˈmeɪbi/|Maybe we can meet tomorrow.|也许我们明天可以见面。`,
    },
  ],
]

import type { LanguageVocabularyBlock } from '@/tsInterface/index'

export const b2Vocabulary: LanguageVocabularyBlock[][] = [
  [
    {
      id: 'b2-reasoning',
      title: '搭建清晰的论证',
      lessonTitles: ['主张和假设', '分析与结论'],
      tip: '正式论证要区分 claim、assumption 和 evidence。结论的强度应与证据相称，可用 suggest 而不是总用 prove。',
      rows: `
claim|主张；声称|/kleɪm/|The author supports her claim with data.|作者用数据支持她的主张。
assumption|假设；想当然的看法|/əˈsʌmpʃən/|We should question that assumption.|我们应该质疑那个假设。
analysis|分析|/əˈnæləsɪs/|The analysis revealed a clear pattern.|分析揭示了清晰的规律。
conclusion|结论|/kənˈkluːʒən/|The evidence supports this conclusion.|证据支持这个结论。
justify|证明……合理|/ˈdʒʌstɪfaɪ/|Can you justify the extra cost?|你能说明额外费用的合理性吗？
evaluate|评估|/ɪˈvæljueɪt/|We evaluated three possible designs.|我们评估了三种可能的设计。
relevant|相关的|/ˈreləvənt/|Include only relevant details.|只包括相关细节。
consistent|一致的|/kənˈsɪstənt/|The results are consistent with earlier work.|结果与之前的研究一致。`,
    },
    {
      id: 'b2-research',
      title: '理解研究过程',
      lessonTitles: ['方法与样本', '结果与解释'],
      tip: 'sample 是样本，population 可指研究总体。描述研究限制时，明确指出结论适用的人群、条件或时间范围。',
      rows: `
research|研究|/ˈriːsɜːrtʃ/|The research examines urban transport.|这项研究考察城市交通。
method|方法|/ˈmeθəd/|They developed a new method.|他们开发了一种新方法。
sample|样本|/ˈsæmpəl/|The sample included eighty adults.|样本包括八十名成年人。
survey|调查|/ˈsɜːrveɪ/|The survey asked about travel habits.|调查询问了出行习惯。
finding|研究发现|/ˈfaɪndɪŋ/|The main finding surprised the team.|主要发现让团队感到意外。
interpret|解释；解读|/ɪnˈtɜːrprət/|Experts interpret the results differently.|专家对结果有不同解读。
variable|变量|/ˈveriəbəl/|Temperature was the only variable.|温度是唯一变量。
reliable|可靠的|/rɪˈlaɪəbəl/|We need a reliable source of data.|我们需要可靠的数据来源。`,
    },
    {
      id: 'b2-business',
      title: '理解商业决策',
      lessonTitles: ['市场和增长', '合作与谈判'],
      tip: '商业说明中区分 revenue（收入）与 profit（利润）。讨论预测时，用 estimated、expected 或 projected 标示不确定性。',
      rows: `
revenue|营业收入|/ˈrevənuː/|Revenue increased during the summer.|夏季营业收入增加了。
profit|利润|/ˈprɑːfɪt/|The company made a small profit.|公司获得了少量利润。
investment|投资|/ɪnˈvestmənt/|The project requires further investment.|项目需要进一步投资。
competition|竞争|/ˌkɑːmpəˈtɪʃən/|Competition keeps prices lower.|竞争有助于压低价格。
negotiate|谈判；协商|/nɪˈɡoʊʃieɪt/|They negotiated a better agreement.|他们谈成了一份更好的协议。
contract|合同|/ˈkɑːntrækt/|Read the contract before signing.|签字前阅读合同。
partnership|合作关系|/ˈpɑːrtnərʃɪp/|The partnership benefits both groups.|合作让两个团体都受益。
consumer|消费者|/kənˈsuːmər/|Consumers want clearer information.|消费者想要更清楚的信息。`,
    },
    {
      id: 'b2-policy',
      title: '讨论公共政策',
      lessonTitles: ['制度与执行', '参与和影响'],
      tip: 'policy 表示政策，politics 表示政治活动。讨论政策时可以分开说明目标、执行方式、受影响人群和可能代价。',
      rows: `
policy|政策|/ˈpɑːləsi/|The policy supports public libraries.|这项政策支持公共图书馆。
regulation|规章；监管|/ˌreɡjəˈleɪʃən/|New regulations protect water quality.|新规定保护水质。
authority|当局；权力|/əˈθɔːrəti/|The local authority approved the plan.|地方当局批准了计划。
reform|改革|/rɪˈfɔːrm/|The reform changed school funding.|这项改革改变了学校经费制度。
implement|实施|/ˈɪmpləment/|The city will implement the changes.|城市将实施这些改变。
participation|参与|/pɑːrˌtɪsɪˈpeɪʃən/|Public participation improved the design.|公众参与改善了设计。
representative|代表|/ˌreprɪˈzentətɪv/|Each district elected a representative.|每个区选出一名代表。
impact|影响|/ˈɪmpækt/|The report assesses the social impact.|报告评估社会影响。`,
    },
    {
      id: 'b2-environment',
      title: '衡量环境代价',
      lessonTitles: ['排放与生态', '保护与转型'],
      tip: '说明环境影响时，可用 contribute to 表达促成因素，用 be associated with 表达关联，避免把关联直接写成因果。',
      rows: `
emission|排放物；排放|/ɪˈmɪʃən/|The new engines produce fewer emissions.|新发动机产生更少排放。
biodiversity|生物多样性|/ˌbaɪoʊdaɪˈvɜːrsəti/|Wetlands support biodiversity.|湿地支持生物多样性。
conservation|保护；保育|/ˌkɑːnsərˈveɪʃən/|Conservation requires long-term funding.|自然保育需要长期资金。
habitat|栖息地|/ˈhæbɪtæt/|Roads can divide animal habitats.|道路可能分割动物栖息地。
fossil fuel|化石燃料|/ˈfɑːsəl fjuːəl/|The region depends on fossil fuels.|该地区依赖化石燃料。
transition|转变；过渡|/trænˈzɪʃən/|The transition will take several years.|这场转型将需要数年。
efficiency|效率|/ɪˈfɪʃənsi/|Better insulation improves energy efficiency.|更好的隔热提高能源效率。
consumption|消耗；消费|/kənˈsʌmpʃən/|Water consumption fell last year.|去年的用水量下降了。`,
    },
    {
      id: 'b2-psychology',
      title: '理解行为与感受',
      lessonTitles: ['知觉和情绪', '动机与应对'],
      tip: '描述心理现象时，区分个人观察与普遍规律。tend to、may 和 in some cases 能帮助准确限定表达。',
      rows: `
perception|知觉；看法|/pərˈsepʃən/|Experience can change our perception.|经历能改变我们的看法。
emotion|情绪|/ɪˈmoʊʃən/|Music can express complex emotions.|音乐能表达复杂情绪。
behavior|行为|/bɪˈheɪvjər/|The study observed children's behavior.|研究观察了儿童的行为。
awareness|意识；认识|/əˈwernəs/|The campaign raises awareness of waste.|这场活动提高了人们对浪费的认识。
cope|应对|/koʊp/|She learned ways to cope with stress.|她学会了应对压力的方法。
resilience|韧性；恢复力|/rɪˈzɪliəns/|Support can help build resilience.|支持能够帮助增强韧性。
anxiety|焦虑|/æŋˈzaɪəti/|Uncertainty can increase anxiety.|不确定性可能增加焦虑。
empathy|共情；同理心|/ˈempəθi/|Listening carefully shows empathy.|认真倾听体现同理心。`,
    },
    {
      id: 'b2-communication',
      title: '说得准确又得体',
      lessonTitles: ['澄清与总结', '强调与让步'],
      tip: 'clarify 用于澄清，summarize 用于总结。讨论中先 acknowledge 对方提出的问题，有助于让回应更清晰得体。',
      rows: `
clarify|澄清|/ˈklærəfaɪ/|Could you clarify your last point?|你能澄清最后一点吗？
summarize|总结|/ˈsʌməraɪz/|Let me summarize our discussion.|让我总结一下我们的讨论。
emphasize|强调|/ˈemfəsaɪz/|The report emphasizes prevention.|报告强调预防。
acknowledge|承认；认可|/əkˈnɑːlɪdʒ/|We acknowledge the need for change.|我们承认有改变的必要。
perspective|视角|/pərˈspektɪv/|Try looking from another perspective.|试着从另一个视角看。
tone|语气；基调|/toʊn/|Her tone remained calm.|她的语气保持平静。
context|语境；背景|/ˈkɑːntekst/|The meaning depends on context.|含义取决于语境。
precise|精确的|/prɪˈsaɪs/|Please give a precise description.|请给出精确的描述。`,
    },
    {
      id: 'b2-cities',
      title: '思考城市与发展',
      lessonTitles: ['基础设施与居住', '可达性与需求'],
      tip: '讨论城市议题时，可以用 whereas 对比不同地区。access 作名词时常搭配 to：access to public services。',
      rows: `
infrastructure|基础设施|/ˈɪnfrəstrʌktʃər/|The city invested in infrastructure.|城市投资了基础设施。
urban|城市的|/ˈɜːrbən/|Urban areas need green spaces.|城市地区需要绿地。
rural|乡村的|/ˈrʊrəl/|Rural schools face different challenges.|乡村学校面临不同挑战。
accessible|可到达的；无障碍的|/əkˈsesəbəl/|The building is accessible to wheelchair users.|轮椅使用者可以无障碍进入这栋楼。
density|密度|/ˈdensəti/|Population density is high here.|这里的人口密度很高。
expansion|扩张|/ɪkˈspænʃən/|The expansion created new jobs.|扩张创造了新工作岗位。
facility|设施|/fəˈsɪləti/|The center has sports facilities.|这个中心有运动设施。
demand|需求|/dɪˈmænd/|Demand for housing has risen.|住房需求上升了。`,
    },
  ],
  [
    {
      id: 'b2-inquiry',
      title: '审视证据的质量',
      lessonTitles: ['因果和关联', '偏差与检验'],
      tip: 'correlation 不等于 causation。讨论证据时，交代方法和限制，区分可重复的观察与未经检验的推测。',
      rows: `
correlation|相关性|/ˌkɔːrəˈleɪʃən/|The data show a correlation with age.|数据显示出与年龄的相关性。
causation|因果关系|/kɔːˈzeɪʃən/|Correlation alone does not establish causation.|仅有相关性不能确立因果关系。
bias|偏差；偏见|/ˈbaɪəs/|The survey may contain selection bias.|这项调查可能存在选择偏差。
hypothesis|假说|/haɪˈpɑːθəsɪs/|The experiment tested the hypothesis.|实验检验了这个假说。
validity|有效性；效度|/vəˈlɪdəti/|They questioned the validity of the measure.|他们质疑这个测量的效度。
replicate|重复验证|/ˈreplɪkeɪt/|Another team replicated the study.|另一个团队重复进行了这项研究。
limitation|局限|/ˌlɪməˈteɪʃən/|A small sample is a limitation.|样本小是一个局限。
statistical|统计的|/stəˈtɪstɪkəl/|The paper uses statistical methods.|这篇论文使用了统计方法。`,
    },
    {
      id: 'b2-economy',
      title: '读懂经济变化',
      lessonTitles: ['价格和生产', '激励与分配'],
      tip: '区分经济总量与增长速度。写作时为 increase、decline 等变化词补充时间范围、基准与单位。',
      rows: `
inflation|通货膨胀|/ɪnˈfleɪʃən/|Inflation reduced household purchasing power.|通货膨胀降低了家庭购买力。
productivity|生产率|/ˌproʊdʌkˈtɪvəti/|Training can improve productivity.|培训可以提高生产率。
incentive|激励|/ɪnˈsentɪv/|The scheme offers an incentive to save.|这个方案提供储蓄激励。
subsidy|补贴|/ˈsʌbsədi/|The subsidy supports smaller farms.|补贴支持小型农场。
allocation|分配|/ˌæləˈkeɪʃən/|The allocation of funds was debated.|资金分配引发了讨论。
inequality|不平等|/ˌɪnɪˈkwɑːləti/|The report examines income inequality.|报告考察收入不平等。
recession|经济衰退|/rɪˈseʃən/|The recession affected small businesses.|经济衰退影响了小企业。
fiscal|财政的|/ˈfɪskəl/|The proposal changes fiscal policy.|这个提案改变财政政策。`,
    },
    {
      id: 'b2-ethics',
      title: '权衡价值与责任',
      lessonTitles: ['原则和义务', '公平与取舍'],
      tip: '伦理讨论中，分清 is（事实判断）和 ought to（应当如何）。可以承认 trade-off，而不把复杂问题简化为单一答案。',
      rows: `
ethical|伦理的|/ˈeθɪkəl/|The project raises ethical questions.|项目引发伦理问题。
principle|原则|/ˈprɪnsəpəl/|Fairness is a guiding principle.|公平是一项指导原则。
obligation|义务|/ˌɑːbləˈɡeɪʃən/|We have an obligation to explain.|我们有义务作出解释。
accountability|问责；责任承担|/əˌkaʊntəˈbɪləti/|Public reporting improves accountability.|公开报告有助于问责。
transparency|透明度|/trænsˈperənsi/|The group called for greater transparency.|这个团体呼吁提高透明度。
consent|同意；知情同意|/kənˈsent/|Participants gave informed consent.|参与者作出了知情同意。
dilemma|两难处境|/dɪˈlemə/|She faced a difficult dilemma.|她面临一个艰难的两难处境。
trade-off|权衡；取舍|/ˈtreɪd ɔːf/|There is a trade-off between speed and cost.|速度与成本之间存在取舍。`,
    },
    {
      id: 'b2-innovation',
      title: '把创新落到实处',
      lessonTitles: ['可行性与原型', '推广与调整'],
      tip: '区分 invention（发明）和 innovation（创新应用）。介绍方案时依次说明需求、原型、验证和实施条件。',
      rows: `
innovation|创新|/ˌɪnəˈveɪʃən/|Innovation can improve public services.|创新可以改善公共服务。
prototype|原型|/ˈproʊtətaɪp/|Users tested the first prototype.|用户测试了第一个原型。
feasible|可行的|/ˈfiːzəbəl/|The plan is technically feasible.|这个计划在技术上可行。
scalable|可扩展的|/ˈskeɪləbəl/|We need a scalable approach.|我们需要一种可扩展的方法。
integrate|整合|/ˈɪntɪɡreɪt/|The tool integrates several services.|这个工具整合了多种服务。
automate|使自动化|/ˈɔːtəmeɪt/|They automated routine checks.|他们把常规检查自动化了。
disrupt|扰乱；颠覆|/dɪsˈrʌpt/|The closure disrupted local travel.|关闭扰乱了当地出行。
emerge|出现|/ɪˈmɜːrdʒ/|New patterns emerged from the data.|数据中出现了新的规律。`,
    },
    {
      id: 'b2-workplace',
      title: '推动团队协作',
      lessonTitles: ['利益相关者与分工', '协商和交付'],
      tip: '在工作沟通中，把请求写成具体行动和期限。delegate 后可搭配任务，coordinate 强调协调不同人员或环节。',
      rows: `
stakeholder|利益相关者|/ˈsteɪkhoʊldər/|Stakeholders reviewed the proposal.|利益相关者审阅了提案。
delegate|委派|/ˈdelɪɡeɪt/|She delegated tasks to the team.|她向团队委派了任务。
coordinate|协调|/koʊˈɔːrdɪneɪt/|We coordinate deliveries every morning.|我们每天早上协调交付。
consensus|共识|/kənˈsensəs/|The team reached a consensus.|团队达成了共识。
deadline|截止时间|/ˈdedlaɪn/|The deadline has been extended.|截止时间已延后。
workload|工作量|/ˈwɜːrkloʊd/|We need to balance the workload.|我们需要平衡工作量。
initiative|主动性；倡议|/ɪˈnɪʃətɪv/|She showed initiative during the project.|她在项目中展现了主动性。
constructive|建设性的|/kənˈstrʌktɪv/|He offered constructive criticism.|他提出了建设性批评。`,
    },
    {
      id: 'b2-analysis',
      title: '理解复杂的关联',
      lessonTitles: ['框架与机制', '互动与变化'],
      tip: '抽象名词要放回具体语境理解。介绍 framework 后，最好说明它由哪些部分组成，以及如何用于当前问题。',
      rows: `
framework|框架|/ˈfreɪmwɜːrk/|The framework guides our analysis.|这个框架指导我们的分析。
mechanism|机制|/ˈmekənɪzəm/|The mechanism remains poorly understood.|这一机制仍未被充分理解。
interaction|相互作用|/ˌɪntərˈækʃən/|The study examines social interaction.|研究考察社会互动。
dimension|维度；方面|/daɪˈmenʃən/|Cost is only one dimension.|成本只是其中一个方面。
complexity|复杂性|/kəmˈpleksəti/|The model captures some of the complexity.|模型捕捉到了部分复杂性。
dynamic|动态的|/daɪˈnæmɪk/|Language is a dynamic system.|语言是一个动态系统。
interdependent|相互依存的|/ˌɪntərdɪˈpendənt/|The two systems are interdependent.|这两个系统相互依存。
underlying|潜在的；根本的|/ˌʌndərˈlaɪɪŋ/|We examined the underlying causes.|我们考察了根本原因。`,
    },
    {
      id: 'b2-writing',
      title: '组织更严谨的文章',
      lessonTitles: ['衔接与对照', '限定与推论'],
      tip: '连接词要服务于逻辑关系。nevertheless 表让步，consequently 表结果，whereas 表对照；不要仅为正式感堆叠连接词。',
      rows: `
nevertheless|尽管如此|/ˌnevərðəˈles/|The task was hard; nevertheless, we continued.|任务艰难，尽管如此我们仍继续。
furthermore|此外|/ˌfɜːrðərˈmɔːr/|The route is shorter; furthermore, it is safer.|路线更短，此外也更安全。
whereas|然而；而|/werˈæz/|Some prefer speed, whereas others value comfort.|有些人重速度，而另一些人重舒适。
consequently|因此|/ˈkɑːnsəkwentli/|Costs rose; consequently, prices increased.|成本上涨，因此价格提高了。
provided that|只要；条件是|/prəˈvaɪdɪd ðæt/|You may join provided that you register.|只要登记，你就可以参加。
in contrast|相比之下|/ɪn ˈkɑːntræst/|In contrast, the second design uses less space.|相比之下，第二种设计占用空间更少。
to some extent|在某种程度上|/tə sʌm ɪkˈstent/|I agree to some extent.|我在某种程度上同意。
in terms of|就……而言|/ɪn tɜːrmz əv/|The options differ in terms of cost.|这些选项在成本方面有所不同。`,
    },
    {
      id: 'b2-literature',
      title: '读出作品的层次',
      lessonTitles: ['叙述与人物', '象征与理解'],
      tip: '分析作品时把解读与文本细节联系起来。narrator 是叙述者，不一定等同于作者；theme 是作品探讨的主题。',
      rows: `
narrative|叙事|/ˈnærətɪv/|The narrative moves between two cities.|叙事在两座城市之间切换。
character|人物；性格|/ˈkærəktər/|The main character changes gradually.|主人公逐渐发生变化。
theme|主题|/θiːm/|Memory is a central theme.|记忆是一个核心主题。
metaphor|隐喻|/ˈmetəfɔːr/|The journey is a metaphor for growth.|旅程是成长的隐喻。
symbolism|象征手法|/ˈsɪmbəlɪzəm/|The essay explores the novel's symbolism.|这篇文章探讨小说的象征手法。
irony|反讽；讽刺意味|/ˈaɪrəni/|The irony becomes clear at the end.|反讽意味在结尾变得清楚。
ambiguity|歧义；模糊性|/ˌæmbɪˈɡjuːəti/|The ending leaves room for ambiguity.|结尾保留了模糊空间。
interpretation|解读|/ɪnˌtɜːrprəˈteɪʃən/|Her interpretation draws on the final scene.|她的解读依据最后一幕。`,
    },
  ],
]

import type { LanguageVocabularyBlock } from '@/tsInterface/index'

export const advancedVocabulary: LanguageVocabularyBlock[][] = [
  [
    {
      id: 'c1-inquiry',
      title: '审慎地建立知识',
      lessonTitles: ['质疑与佐证', '推断和限定'],
      tip: '学术表达要区分观察、推断与推测。substantiate 强调拿出支持材料，infer 指依据材料推断，不能与 imply 混淆。',
      rows: `
scrutinize|仔细审查|/ˈskruːtənaɪz/|Reviewers scrutinized the study design.|评审仔细审查了研究设计。
substantiate|证实；提供依据|/səbˈstænʃieɪt/|The documents substantiate her account.|这些文件为她的叙述提供了依据。
corroborate|佐证|/kəˈrɑːbəreɪt/|Independent reports corroborate the finding.|独立报告佐证了这项发现。
infer|推断|/ɪnˈfɜːr/|We cannot infer intention from silence.|我们不能从沉默推断意图。
tentative|暂定的；试探性的|/ˈtentətɪv/|These conclusions remain tentative.|这些结论仍是暂定的。
plausible|看似合理的|/ˈplɔːzəbəl/|She offered a plausible explanation.|她提出了一个看似合理的解释。
robust|稳健的；强健的|/roʊˈbʌst/|The result is robust across several samples.|结果在多个样本中都很稳健。
nuance|细微差别|/ˈnuːɑːns/|The translation preserves the nuance.|译文保留了细微差别。`,
    },
    {
      id: 'c1-discourse',
      title: '在讨论中精确定位',
      lessonTitles: ['前提和推论', '反驳与综合'],
      tip: '构建反驳时先准确复述对方的 premise，再说明 inference 的问题。concede 表示承认一部分，而非接受全部结论。',
      rows: `
premise|前提|/ˈpremɪs/|The argument rests on a false premise.|论证建立在一个错误前提上。
inference|推论|/ˈɪnfərəns/|That inference goes beyond the evidence.|那个推论超出了证据范围。
rebuttal|反驳|/rɪˈbʌtəl/|Her rebuttal addresses each objection.|她的反驳回应了每个异议。
concede|承认；让步|/kənˈsiːd/|I concede that the costs are high.|我承认费用很高。
articulate|清晰表达|/ɑːrˈtɪkjəleɪt/|He articulated the team's concerns.|他清晰表达了团队的顾虑。
qualify|限定；使具备资格|/ˈkwɑːlɪfaɪ/|The author qualifies the claim carefully.|作者谨慎限定了这一主张。
synthesize|综合|/ˈsɪnθəsaɪz/|The review synthesizes several perspectives.|综述综合了多个视角。
coherent|连贯的|/koʊˈhɪrənt/|The essay presents a coherent argument.|文章呈现了连贯的论证。`,
    },
    {
      id: 'c1-institutions',
      title: '审视制度如何运作',
      lessonTitles: ['治理与合法性', '监督和遵守'],
      tip: '制度分析中，legitimacy 指被认可的正当性，不完全等于 legality（合法性）。区分规范要求与实际执行情况。',
      rows: `
governance|治理|/ˈɡʌvərnəns/|Good governance requires clear responsibilities.|良好治理需要清晰的职责。
legitimacy|正当性；合法地位|/lɪˈdʒɪtəməsi/|Public trust supports institutional legitimacy.|公众信任支持制度正当性。
oversight|监督|/ˈoʊvərsaɪt/|The board provides independent oversight.|董事会提供独立监督。
compliance|遵守；合规|/kəmˈplaɪəns/|The review checks compliance with standards.|审查检查是否符合标准。
mandate|授权；职责|/ˈmændeɪt/|The agency has a clear mandate.|该机构有明确的职责授权。
autonomy|自主权|/ɔːˈtɑːnəmi/|Local teams need some autonomy.|地方团队需要一定自主权。
bureaucracy|官僚体系；繁文缛节|/bjʊˈrɑːkrəsi/|Complex bureaucracy delayed the approval.|复杂的官僚程序延误了批准。
jurisdiction|管辖权|/ˌdʒʊrɪsˈdɪkʃən/|The issue falls outside its jurisdiction.|这件事不在其管辖范围内。`,
    },
    {
      id: 'c1-change',
      title: '理解长期变化',
      lessonTitles: ['发展轨迹与阻力', '转变与积累'],
      tip: '讨论长期趋势时，为 trajectory 或 shift 指出对象和时间尺度。避免把暂时波动直接描述为结构性转变。',
      rows: `
trajectory|轨迹；发展路径|/trəˈdʒektəri/|Education changed her career trajectory.|教育改变了她的职业发展路径。
paradigm|范式|/ˈpærədaɪm/|The discovery challenged the existing paradigm.|这一发现挑战了现有范式。
inertia|惯性；惰性|/ɪˈnɜːrʃə/|Institutional inertia slowed the reform.|制度惯性拖慢了改革。
incremental|渐进的|/ˌɪŋkrəˈmentəl/|The team made incremental improvements.|团队作出了渐进式改进。
profound|深远的；深刻的|/prəˈfaʊnd/|The changes had a profound impact.|这些变化产生了深远影响。
transformation|转型；彻底改变|/ˌtrænsfərˈmeɪʃən/|The city underwent a gradual transformation.|城市经历了逐步转型。
fluctuate|波动|/ˈflʌktʃueɪt/|Demand tends to fluctuate seasonally.|需求往往随季节波动。
cumulative|累积的|/ˈkjuːmjələtɪv/|Small changes can have a cumulative effect.|小变化可以产生累积效应。`,
    },
    {
      id: 'c1-ethics',
      title: '面对复杂的价值判断',
      lessonTitles: ['冲突与正当理由', '审慎与公平'],
      tip: '辨析 equitable（考虑差异的公平）与 equal（数量或待遇相等）。伦理论证需要交代原则、处境及其适用边界。',
      rows: `
integrity|正直；完整性|/ɪnˈteɡrəti/|The review protects the integrity of the process.|审查维护流程的完整性。
impartial|公正的|/ɪmˈpɑːrʃəl/|An impartial reviewer assessed the complaint.|一位公正的评审评估了投诉。
equitable|公平合理的|/ˈekwɪtəbəl/|They sought an equitable distribution of funds.|他们寻求公平合理的资金分配。
proportional|成比例的|/prəˈpɔːrʃənəl/|The response should be proportional to the risk.|应对措施应与风险相称。
deliberation|审议；深思熟虑|/dɪˌlɪbəˈreɪʃən/|The decision followed careful deliberation.|决定经过了仔细审议。
reconcile|调和|/ˈrekənsaɪl/|How can we reconcile these competing aims?|我们如何调和这些相互竞争的目标？
inherent|内在的；固有的|/ɪnˈhɪrənt/|Every approach has inherent limitations.|每种方法都有固有局限。
contentious|有争议的|/kənˈtenʃəs/|Funding remains a contentious issue.|资金仍是一个有争议的问题。`,
    },
    {
      id: 'c1-ecology',
      title: '表达生态与系统问题',
      lessonTitles: ['脆弱性和适应', '缓解与后果'],
      tip: 'mitigation 通常指减轻影响或风险，adaptation 指调整以适应条件。讨论系统问题时，把影响路径说清楚。',
      rows: `
ecosystem|生态系统|/ˈiːkoʊsɪstəm/|Wetlands form a complex ecosystem.|湿地形成复杂的生态系统。
vulnerability|脆弱性|/ˌvʌlnərəˈbɪləti/|The report maps coastal vulnerability.|报告描绘沿海地区的脆弱性。
mitigation|缓解；减轻|/ˌmɪtɪˈɡeɪʃən/|The plan includes flood mitigation.|计划包括洪水风险缓解措施。
adaptation|适应；改编|/ˌædæpˈteɪʃən/|Climate adaptation requires local knowledge.|气候适应需要当地知识。
depletion|消耗；枯竭|/dɪˈpliːʃən/|Overuse causes groundwater depletion.|过度使用导致地下水枯竭。
threshold|阈值；门槛|/ˈθreʃhoʊld/|The system changed beyond a certain threshold.|超过某个阈值后系统发生了变化。
irreversible|不可逆的|/ˌɪrɪˈvɜːrsəbəl/|Some habitat losses are irreversible.|有些栖息地损失是不可逆的。
intervention|干预|/ˌɪntərˈvenʃən/|Early intervention reduced the damage.|早期干预减少了损害。`,
    },
    {
      id: 'c1-nuance',
      title: '读懂没有直说的意思',
      lessonTitles: ['隐含与立场', '克制与暗示'],
      tip: 'imply 是说话者暗示，infer 是听者推断。判断语气时结合上下文，不能仅凭一个词认定对方的意图。',
      rows: `
implicit|隐含的|/ɪmˈplɪsɪt/|There was an implicit promise to return.|话中有一个回来的隐含承诺。
explicit|明确的|/ɪkˈsplɪsɪt/|The instructions were explicit.|说明是明确的。
subtle|微妙的|/ˈsʌtəl/|There is a subtle difference in tone.|语气存在微妙差别。
stance|立场|/stæns/|The article adopts a cautious stance.|文章采取谨慎立场。
connotation|含义联想；内涵|/ˌkɑːnəˈteɪʃən/|The word has a positive connotation.|这个词带有积极的联想含义。
understatement|轻描淡写|/ˈʌndərsteɪtmənt/|Calling the storm unpleasant was an understatement.|说暴风雨令人不快是轻描淡写。
imply|暗示|/ɪmˈplaɪ/|A pause does not necessarily imply agreement.|停顿不一定暗示同意。
ambivalent|矛盾的；态度摇摆的|/æmˈbɪvələnt/|She felt ambivalent about moving.|她对搬家感到矛盾。`,
    },
    {
      id: 'c1-synthesis',
      title: '写出有分寸的综合判断',
      lessonTitles: ['范围与差异', '权重和保留'],
      tip: '写综合结论时，指出不同研究是否讨论同一问题。用 predominantly、arguably 或 contingent on 调整断言的范围和强度。',
      rows: `
scope|范围|/skoʊp/|The question lies beyond this study's scope.|这个问题超出了本研究的范围。
discrepancy|差异；不一致|/dɪˈskrepənsi/|We found a discrepancy between the reports.|我们发现报告之间有不一致。
notwithstanding|尽管|/ˌnɑːtwɪðˈstændɪŋ/|Notwithstanding these limits, the findings are useful.|尽管有这些局限，研究发现仍有用。
albeit|尽管；虽然|/ɔːlˈbiːɪt/|The plan worked, albeit slowly.|计划奏效了，尽管进展缓慢。
predominantly|主要地|/prɪˈdɑːmɪnəntli/|The sample was predominantly urban.|样本主要来自城市。
arguably|可以认为|/ˈɑːrɡjuəbli/|This is arguably the strongest explanation.|可以认为这是最有力的解释。
contingent|取决于……的|/kənˈtɪndʒənt/|Success is contingent on sustained funding.|成功取决于持续的资金支持。
salient|显著的；突出的|/ˈseɪliənt/|The summary highlights the salient points.|摘要突出关键要点。`,
    },
  ],
  [
    {
      id: 'c2-precision',
      title: '把概念辨析到位',
      lessonTitles: ['边界与本质', '措辞与含义'],
      tip: '高级词汇不等于随时使用生僻词。选择更精确的词时，确认其语域、搭配和语义边界是否适合当前语境。',
      rows: `
delineate|勾勒；界定|/dɪˈlɪnieɪt/|The chapter delineates the limits of the theory.|本章界定了理论的局限。
elucidate|阐明|/ɪˈluːsɪdeɪt/|The example elucidates an abstract idea.|这个例子阐明了一个抽象概念。
equivocal|含糊的；不确定的|/ɪˈkwɪvəkəl/|The evidence remains equivocal.|证据仍不明确。
unequivocal|明确无疑的|/ˌʌnɪˈkwɪvəkəl/|The committee gave unequivocal support.|委员会给予了明确支持。
intrinsic|内在的；本质的|/ɪnˈtrɪnzɪk/|Curiosity has intrinsic value.|好奇心具有内在价值。
extraneous|无关的；外来的|/ɪkˈstreɪniəs/|Remove extraneous details from the account.|删去叙述中无关的细节。
disparate|迥异的|/ˈdɪspərət/|The project connects disparate traditions.|项目联系起迥异的传统。
commensurate|相称的|/kəˈmenʃərət/|Support should be commensurate with need.|支持应当与需要相称。`,
    },
    {
      id: 'c2-knowledge',
      title: '讨论知识及其界限',
      lessonTitles: ['认识与方法', '证据和可知性'],
      tip: '哲学或方法论词汇依赖语境。区分 empirical（经验观察的）、normative（规范判断的）与 epistemic（有关知识的）。',
      rows: `
epistemic|认识的；知识的|/ˌepɪˈstiːmɪk/|The debate concerns epistemic responsibility.|这场讨论涉及认识责任。
empirical|基于经验观察的|/ɪmˈpɪrɪkəl/|The proposal needs empirical support.|这个提案需要经验性证据支持。
normative|规范性的|/ˈnɔːrmətɪv/|This is a normative judgment about fairness.|这是关于公平的规范性判断。
heuristic|启发式的；经验法则|/hjʊˈrɪstɪk/|The rule serves as a useful heuristic.|这条规则是一种有用的经验法则。
fallibility|易错性|/ˌfæləˈbɪləti/|The essay acknowledges human fallibility.|文章承认人的易错性。
conjecture|推测|/kənˈdʒektʃər/|The explanation remains conjecture.|这一解释仍属推测。
verifiable|可核实的|/ˈverɪfaɪəbəl/|The account includes verifiable details.|叙述包括可核实的细节。
indeterminate|不确定的|/ˌɪndɪˈtɜːrmɪnət/|The outcome remains indeterminate.|结果仍不确定。`,
    },
    {
      id: 'c2-rhetoric',
      title: '辨识修辞与论辩',
      lessonTitles: ['立场与修辞', '论证中的陷阱'],
      tip: '分析修辞时描述语言如何产生效果，并给出具体证据。避免只用标签否定对方，而不回应其最强的论点。',
      rows: `
rhetoric|修辞；言辞|/ˈretərɪk/|The speech relies on emotional rhetoric.|演讲依赖情感性修辞。
polemical|论战性的|/pəˈlemɪkəl/|The essay adopts a polemical tone.|文章采用了论战性语气。
cogent|有说服力的|/ˈkoʊdʒənt/|She presented a cogent argument.|她提出了有说服力的论证。
specious|似是而非的|/ˈspiːʃəs/|The claim rests on specious reasoning.|这一主张建立在似是而非的推理上。
fallacy|谬误|/ˈfæləsi/|The argument contains a common fallacy.|论证包含一个常见谬误。
conflation|混为一谈|/kənˈfleɪʃən/|The conflation of price and value is misleading.|把价格与价值混为一谈会误导人。
juxtaposition|并置；并列对照|/ˌdʒʌkstəpəˈzɪʃən/|The juxtaposition creates a sharp contrast.|这种并置形成鲜明对照。
paradox|悖论；矛盾现象|/ˈpærədɑːks/|The story explores a paradox of freedom.|故事探讨了自由的一种矛盾现象。`,
    },
    {
      id: 'c2-social',
      title: '剖析社会与制度',
      lessonTitles: ['结构和变迁', '公平与行动空间'],
      tip: '社会分析中的结构性概念需要具体说明作用路径。agency 指行动能力或行动空间，不仅是日常意义上的机构。',
      rows: `
hegemony|霸权；支配地位|/hɪˈdʒeməni/|The book examines cultural hegemony.|这本书考察文化霸权。
pluralism|多元主义|/ˈplʊrəlɪzəm/|Pluralism allows different views to coexist.|多元主义容许不同观点共存。
marginalization|边缘化|/ˌmɑːrdʒɪnələˈzeɪʃən/|The study documents social marginalization.|研究记录了社会边缘化。
disenfranchise|剥夺权利；使失去代表性|/ˌdɪsɪnˈfræntʃaɪz/|The rules can disenfranchise some residents.|这些规则可能使部分居民失去代表性。
entrenched|根深蒂固的|/ɪnˈtrentʃt/|Entrenched habits are difficult to change.|根深蒂固的习惯难以改变。
systemic|系统性的|/sɪˈstemɪk/|The report identifies systemic barriers.|报告指出了系统性障碍。
agency|行动能力；能动性|/ˈeɪdʒənsi/|The policy aims to increase individual agency.|政策旨在提升个人行动能力。
redress|纠正；补救|/rɪˈdres/|The fund seeks to redress past inequalities.|基金旨在纠正过去的不平等。`,
    },
    {
      id: 'c2-negotiation',
      title: '处理微妙的分歧',
      lessonTitles: ['克制与和解', '协调和善后'],
      tip: '正式协商里，措辞既要明确又要留出回应空间。conciliatory 描述缓和姿态，intransigent 描述不肯妥协的立场。',
      rows: `
conciliatory|安抚的；愿意和解的|/kənˈsɪliətɔːri/|Her conciliatory tone eased the tension.|她愿意和解的语气缓和了紧张气氛。
intransigent|不妥协的|/ɪnˈtrænsɪdʒənt/|Both sides remained intransigent.|双方都不肯妥协。
impasse|僵局|/ˈɪmpæs/|The talks reached an impasse.|谈判陷入僵局。
rapprochement|关系缓和|/ˌræproʊʃˈmɑːn/|The visit marked a gradual rapprochement.|这次访问标志着关系逐步缓和。
reciprocity|互惠|/ˌresɪˈprɑːsəti/|The agreement is based on reciprocity.|协议建立在互惠基础上。
discretion|审慎；酌处权|/dɪˈskreʃən/|The matter requires discretion.|这件事需要审慎处理。
tactful|得体的；圆通的|/ˈtæktfəl/|She found a tactful way to disagree.|她找到了得体地表达异议的方式。
assuage|缓和；减轻|/əˈsweɪdʒ/|The explanation helped assuage their concerns.|解释有助于减轻他们的顾虑。`,
    },
    {
      id: 'c2-literary',
      title: '捕捉文学的质地',
      lessonTitles: ['情感与审美', '声音和象征'],
      tip: '文学词汇需要结合叙述声音和读者效果理解。evocative 强调引发联想，poignant 强调触动感情，二者并不完全同义。',
      rows: `
evocative|唤起联想的|/ɪˈvɑːkətɪv/|The poem uses evocative images.|诗歌使用了引人联想的意象。
poignant|令人感伤的；深刻动人的|/ˈpɔɪnjənt/|The letter is a poignant farewell.|这封信是一场感人的告别。
ephemeral|短暂的|/ɪˈfemərəl/|The scene captures an ephemeral moment.|这一幕捕捉了转瞬即逝的时刻。
ineffable|难以言表的|/ɪnˈefəbəl/|The narrator describes an ineffable joy.|叙述者描绘了一种难以言表的喜悦。
allusion|典故；暗指|/əˈluːʒən/|The title contains an allusion to an older story.|标题暗指一个更古老的故事。
dissonance|不和谐；失调|/ˈdɪsənəns/|The cheerful music creates emotional dissonance.|欢快的音乐造成情感上的不协调。
cadence|韵律；抑扬顿挫|/ˈkeɪdəns/|The prose has a gentle cadence.|这段散文有柔和的韵律。
allegory|寓言；讽喻|/ˈæləɡɔːri/|The tale can be read as an allegory.|这个故事可以被解读为寓言。`,
    },
    {
      id: 'c2-contingency',
      title: '表达不确定与复杂性',
      lessonTitles: ['条件与偶然', '推演和保留'],
      tip: '精确表达不确定性比堆叠肯定词更重要。counterfactual 指与实际情况相反的假设，不能把它当作已发生的证据。',
      rows: `
contingency|偶然情况；应变安排|/kənˈtɪndʒənsi/|The team prepared for several contingencies.|团队为几种意外情况作了准备。
counterfactual|反事实的|/ˌkaʊntərˈfæktʃuəl/|The essay explores a counterfactual scenario.|文章探讨了一个反事实情景。
concomitant|伴随的|/kənˈkɑːmɪtənt/|Growth brought concomitant social changes.|增长带来了伴随的社会变化。
intractable|难以解决的|/ɪnˈtræktəbəl/|The conflict seemed intractable.|冲突似乎难以解决。
multifaceted|多方面的|/ˌmʌltiˈfæsɪtɪd/|The problem requires a multifaceted response.|这个问题需要多方面的应对。
divergent|不同的；分歧的|/daɪˈvɜːrdʒənt/|The teams offered divergent interpretations.|各团队提出了不同的解读。
provisional|暂时的；临时的|/prəˈvɪʒənəl/|We reached a provisional agreement.|我们达成了一项临时协议。
caveat|限定条件；提醒|/ˈkæviæt/|The conclusion comes with an important caveat.|这个结论附有一项重要限定。`,
    },
    {
      id: 'c2-register',
      title: '切换语域与精细表达',
      lessonTitles: ['言外之意', '习语和分寸'],
      tip: '习语应当整块学习，并注意正式程度。get to grips with 较口语，take issue with 更常用于正式分歧；不要逐字翻译。',
      rows: `
read between the lines|领会言外之意|/riːd bɪˈtwiːn ðə laɪnz/|You have to read between the lines of the letter.|你得领会这封信的言外之意。
take issue with|对……持异议|/teɪk ˈɪʃuː wɪð/|I take issue with that interpretation.|我对那个解读持异议。
in the light of|鉴于；考虑到|/ɪn ðə laɪt əv/|We revised the plan in the light of new evidence.|鉴于新证据，我们修改了计划。
on balance|总的权衡来看|/ɑːn ˈbæləns/|On balance, the proposal offers more benefits.|总的权衡来看，提案带来更多益处。
get to grips with|着手理解或处理|/ɡet tə ɡrɪps wɪð/|It took time to get to grips with the problem.|着手理解这个问题花了一些时间。
by the same token|同样地；基于同样理由|/baɪ ðə seɪm ˈtoʊkən/|Choice matters; by the same token, so does responsibility.|选择很重要，同样地责任也重要。
leave no stone unturned|千方百计；不遗余力|/liːv noʊ stoʊn ʌnˈtɜːrnd/|The researchers left no stone unturned.|研究人员不遗余力地查找。
strike a balance|取得平衡|/straɪk ə ˈbæləns/|We must strike a balance between detail and clarity.|我们必须在详尽与清晰之间取得平衡。`,
    },
  ],
]

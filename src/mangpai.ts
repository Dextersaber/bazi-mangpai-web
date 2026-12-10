import {
  BRANCH_ELEMENT,
  LU,
  SANHE,
  SELF_XING,
  STEM_HE,
  TOMB,
  XING_GROUPS,
  branchRelation,
  controls,
  generates,
  heElement,
  isTi,
  isYong,
  seasonOf,
  tenGod,
} from './ganzhi'
import type { Chart, FlowYear, LuckPillar, Pillar, WuXing } from './types'

export interface WorkItem {
  title: string
  text: string
}

export interface ReadingSection {
  id: string
  title: string
  paragraphs: string[]
  notes?: WorkItem[]
}

export interface Reading {
  headline: string
  sections: ReadingSection[]
}

const BANNED = ['必死', '必亡', '大凶', '癌症', '绝症', '短命', '早夭', '克死', '血光', '丧命']

const PERSONALITY: Record<string, string> = {
  甲: '甲木像向上长的树。传统意象是坦直、要出路、不太会长期委曲。说话容易直，也需要有一件可以认真做下去的事。',
  乙: '乙木像藤蔓。传统意象是柔韧、会转弯、善于协调。优势在适应，短处是主意容易被环境带着走。',
  丙: '丙火像太阳。传统意象是明亮、热心、喜欢把事情摊开。行动快，也容易一时烧得太旺。',
  丁: '丁火像灯烛。传统意象是细、暖、能照见细节。外表不一定猛，里面有自己的坚持。',
  戊: '戊土像城墙和高地。传统意象是稳、能扛、重信用。变化来得太快时，会想先守住再动。',
  己: '己土像田园。传统意象是能容、务实、照顾具体的人和事。边界若不清楚，容易什么都揽。',
  庚: '庚金像斧钺。传统意象是果断、重原则、要个结果。好处是敢决断，也要留一点回旋。',
  辛: '辛金像首饰。传统意象是精致、敏感、在意分寸。适合把事情做得细致，不宜长期处在粗砺的对抗里。',
  壬: '壬水像江河。传统意象是思路活、能流通、兴趣广。需要一条河道，否则聪明会散。',
  癸: '癸水像雨露。传统意象是细密、能渗透、感受力强。优势在体察，也容易想得太多。',
}

const GOD_GROUP: Record<string, string> = {
  比肩: '比劫', 劫财: '比劫', 食神: '食伤', 伤官: '食伤',
  偏财: '财', 正财: '财', 七杀: '官杀', 正官: '官杀', 偏印: '印', 正印: '印',
}

export function readChart(chart: Chart): Reading {
  const [year, month, day, hour] = chart.pillars
  const works = collectWorks(chart.pillars)
  const genderWord = chart.gender === 'male' ? '乾造' : '坤造'
  const headline = `${genderWord} · ${chart.dayMaster}${chart.dayMasterElement}日主 · 生于${month.zhi}月 · ${chart.directionText}`

  return {
    headline,
    sections: [
      { id: 'binzhu', title: '宾主', paragraphs: binZhu(chart) },
      { id: 'tiyong', title: '体用', paragraphs: tiYong(chart.pillars) },
      {
        id: 'zuogong',
        title: '做功',
        paragraphs: works.length
          ? ['做功看主位怎样与宾位发生关系。合、冲、刑、穿、墓都算作用；没有作用的字先放下，不逐字下断。下面只写原局里比较清楚的几条。']
          : ['主位和宾位之间没有形成明显的合、冲、刑、穿或墓。传统上这叫作做功不显，原局偏静，更适合慢慢积累，而不是指望一条现成的取用通道。'],
        notes: works,
      },
      { id: 'lu', title: '禄命', paragraphs: luMing(chart.pillars, chart.dayMaster) },
      { id: 'personality', title: '性格', paragraphs: personality(chart.pillars) },
      { id: 'career', title: '事业', paragraphs: career(chart.pillars) },
      { id: 'wealth', title: '财运', paragraphs: wealth(chart.pillars) },
      { id: 'marriage', title: '婚姻', paragraphs: marriage(chart) },
      { id: 'health', title: '健康', paragraphs: health(chart.pillars, day, year, hour) },
    ],
  }
}

export function describeLuck(chart: Chart, luck: LuckPillar): string {
  if (!luck.ganZhi) {
    return `虚岁${luck.startAge}至${luck.endAge}（${luck.startYear}–${luck.endYear}）尚未交大运。这段仍以家庭和月令为主，十年一柱的节奏还没展开。`
  }
  const stem = luck.ganZhi[0]
  const branch = luck.ganZhi[1]
  const god = tenGod(chart.dayMaster, stem)
  const relations: string[] = []
  for (const pillar of chart.pillars) {
    const combined = STEM_HE[stem] === pillar.gan
    if (combined) relations.push(`天干合${pillar.label}${pillar.gan}`)
    if (pillar.key === 'day' && !combined && controls(stem, pillar.gan)) relations.push(`天干克日主（${god}）`)
    if (pillar.key === 'day' && !combined && controls(pillar.gan, stem)) relations.push(`日主克运干（${god}）`)
    const rel = branchRelation(branch, pillar.zhi)
    if (rel) relations.push(`${rel}${pillar.label}${pillar.zhi}`)
  }
  const relationText = relations.length
    ? `与原局的作用：${relations.join('、')}。`
    : '与原局四柱没有直接的合、冲、刑、穿，这十年更像背景，而不是强烈引动。'
  return `${luck.ganZhi}运，天干${stem}对日主为${god}。${relationText}${luckTone(god, relations)}虚岁${luck.startAge}–${luck.endAge}，公历${luck.startYear}–${luck.endYear}。`
}

export function describeFlow(chart: Chart, flow: FlowYear): string {
  const stem = flow.ganZhi[0]
  const branch = flow.ganZhi[1]
  const god = tenGod(chart.dayMaster, stem)
  const relations: string[] = []
  for (const pillar of chart.pillars) {
    if (STEM_HE[stem] === pillar.gan) relations.push(`合${pillar.label}${pillar.gan}`)
    const rel = branchRelation(branch, pillar.zhi)
    if (rel) relations.push(`${rel}${pillar.label}${pillar.zhi}`)
  }
  const relationText = relations.length ? `与原局：${relations.join('、')}。` : '与原局没有直接的合、冲、刑、穿。'
  return `${flow.year}年 ${flow.ganZhi}（虚岁${flow.age}），天干对日主为${god}。${relationText}流年只说明这一年可能引动什么，不断具体事件。`
}

export function readingText(reading: Reading): string {
  const parts = [reading.headline]
  for (const section of reading.sections) {
    parts.push(section.title, ...section.paragraphs)
    for (const note of section.notes ?? []) parts.push(note.title, note.text)
  }
  return parts.join('\n')
}

export function containsBannedClaim(text: string): string | null {
  return BANNED.find((word) => text.includes(word)) ?? null
}

function binZhu(chart: Chart): string[] {
  const lines = chart.pillars.map((pillar) => {
    const qi = pillar.hide[0]
    return `${pillar.label}${pillar.gan}${pillar.zhi}在${pillar.side}位，天干${pillar.ganGod}，地支本气${qi.gan}为${qi.god}。`
  })
  return [
    '本盘以年柱、月柱为宾，日柱、时柱为主。宾位多看祖上、父母、早年环境和外部平台；主位多看自己、配偶宫、子女、产出和归宿。日干是一切十神的中心。',
    lines.join(''),
    chart.yearNote ?? `农历年干支与八字年柱同为${chart.pillars[0].gan}${chart.pillars[0].zhi}，这次出生没有落在春节和立春之间。`,
  ]
}

function tiYong(pillars: Pillar[]): string[] {
  const ti: string[] = []
  const yong: string[] = []
  const food: string[] = []
  const hiddenYong: string[] = []
  for (const pillar of pillars) {
    const god = pillar.ganGod
    const spot = `${pillar.label}天干${pillar.gan}（${god}）`
    if (isTi(god)) ti.push(spot)
    else if (isYong(god)) yong.push(spot)
    else food.push(spot)
    for (const hidden of pillar.hide) {
      if (isYong(hidden.god)) hiddenYong.push(`${pillar.label}${pillar.zhi}藏${hidden.gan}（${hidden.god}）`)
    }
  }
  return [
    `体是日主和印、比劫，当作自己的人、工具和后盾。用是财与官杀，当作出去要取的资源、职位和责任。食伤放在中间：既能代表才干，也能去生财、制官杀。`,
    `明面的体：${ti.join('、') || '天干上除日主外不明显'}。明面的用：${yong.join('、') || '天干未见财官'}。食伤：${food.join('、') || '天干未见'}。`,
    hiddenYong.length
      ? `藏干里的财官：${hiddenYong.join('、')}。藏得深，传统上不如透出清楚，但仍是原局的暗处。`
      : '藏干里没有另起的财官。',
  ]
}

function luMing(pillars: Pillar[], dayStem: string): string[] {
  const lu = LU[dayStem]
  const spots = pillars.filter((pillar) => pillar.zhi === lu)
  const linked = pillars.some((pillar) => pillar.zhi !== lu && branchRelation(lu, pillar.zhi))
  if (!spots.length) {
    return [
      `日主${dayStem}的禄在${lu}，四柱不见这个字。禄代表身体、俸禄和自己站得住的位置。不见禄时，传统上改看比劫和日支是否做事，不单凭有没有禄断高低。`,
    ]
  }
  const where = spots.map((pillar) => `${pillar.label}（${pillar.side}）`).join('、')
  const place = spots.some((pillar) => pillar.side === '主')
    ? '禄落在主位，自身有一个可站的支点。'
    : '禄落在宾位，根基更偏环境和平台，要看它与日时有没有合冲。'
  const work = linked
    ? '禄支和其他地支有合、冲、刑或穿，禄参与了作用。'
    : '禄支没有和其他地支形成合、冲、刑、穿，传统上这叫禄还没明显做功。'
  return [`禄在${lu}，见于${where}。${place}${work}只凭禄做功，传统上多与身体力行、岗位和竞争有关，不必说成高低的唯一标准。`]
}

function personality(pillars: Pillar[]): string[] {
  const day = pillars[2]
  const month = pillars[1]
  const counts = new Map<string, number>()
  for (const pillar of pillars) {
    addCount(counts, pillar.ganGod)
    addCount(counts, pillar.hide[0].god)
  }
  let top = '印'
  let topScore = -1
  for (const [name, score] of counts) {
    if (score > topScore) {
      top = name
      topScore = score
    }
  }
  return [
    PERSONALITY[day.gan],
    `月令${month.zhi}，时值${seasonOf(month.zhi)}，${BRANCH_ELEMENT[month.zhi]}气当令。月令是外部环境的底色，不单独决定成就。`,
    groupSentence(top),
  ]
}

function groupSentence(group: string): string {
  switch (group) {
    case '比劫':
      return '十神里比劫偏多。传统上自我意识清楚，同辈和朋友的影响大，也容易在合作里计较彼此的份。'
    case '食伤':
      return '十神里食伤偏多。传统上想表达、重技艺和想法，适合把心里的东西做成作品或方法。'
    case '财':
      return '十神里财星偏多。传统上务实，在意结果和资源，做事会先问成不成、值不值。'
    case '官杀':
      return '十神里官杀偏多。传统上规矩、责任和压力都比较近，宜用制度和技能承接，不宜只靠硬扛。'
    default:
      return '十神里印星偏多。传统上重学习、文书和长辈或平台的庇护，想清楚了再动。'
  }
}

function career(pillars: Pillar[]): string[] {
  const stems = pillars.map((pillar) => ({ pillar, god: pillar.ganGod }))
  const officer = stems.filter((item) => item.god === '正官' || item.god === '七杀')
  const food = stems.filter((item) => item.god === '食神' || item.god === '伤官')
  const print = stems.filter((item) => item.god === '正印' || item.god === '偏印')
  const lines: string[] = []
  if (officer.some((item) => item.pillar.side === '宾')) {
    lines.push('官杀透在宾位。传统上责任、职位和规则更多来自外部平台，自己要有一条能接住它的技艺或证件。')
  }
  if (officer.some((item) => item.pillar.side === '主')) {
    lines.push('官杀透在主位。压力容易进到自己和家庭这一侧，宜分成可执行的职责，而不是整个人被事情占满。')
  }
  if (food.length && officer.length) {
    lines.push('食伤与官杀同见。传统上可以用技术、表达、流程去疏导职位带来的压力，这是常见的做事路径。')
  } else if (food.length) {
    lines.push('食伤透出而官杀不显。出路更偏作品、手艺、内容或专业服务，不一定走编制和头衔。')
  }
  if (print.length) {
    lines.push('印星透出。文书、资格、研究和能提供庇护的机构，传统上都是可走的方向。')
  }
  if (!lines.length) {
    lines.push('事业星不集中。传统上更宜把一个月令里做得到的技能做深，而不是同时追很多头衔。')
  }
  lines.push('以上是结构倾向，不是职业名单。')
  return lines
}

function wealth(pillars: Pillar[]): string[] {
  const wealthSpots: string[] = []
  const peerSpots: string[] = []
  for (const pillar of pillars) {
    if (pillar.ganGod === '正财' || pillar.ganGod === '偏财') {
      wealthSpots.push(`${pillar.label}天干${pillar.ganGod}（${pillar.side}）`)
    }
    if (pillar.ganGod === '比肩' || pillar.ganGod === '劫财') peerSpots.push(pillar.label)
    for (const hidden of pillar.hide) {
      if ((hidden.god === '正财' || hidden.god === '偏财') && hidden === pillar.hide[0]) {
        wealthSpots.push(`${pillar.label}本气${hidden.god}（${pillar.side}）`)
      }
    }
  }
  const lines = [
    wealthSpots.length
      ? `财星见于${wealthSpots.join('、')}。在主位，传统上与自己绑得更紧；在宾位，要看有没有被日时合住、冲开或制住，否则更像环境里的资源。`
      : '天干和地支本气都没有明财。传统上收入更依赖技能和职位间接转成钱，而不是手里现成的财星。',
  ]
  if (peerSpots.length && wealthSpots.length) {
    lines.push(`比劫见于${peerSpots.join('、')}，又有财星。传统上有竞争、合伙和分利的象，账目和约定宜写清楚。`)
  }
  lines.push('财运句子只描述传统符号，不预测具体收入。')
  return lines
}

function marriage(chart: Chart): string[] {
  const day = chart.pillars[2]
  const spouseGods = chart.gender === 'male' ? ['正财', '偏财'] : ['正官', '七杀']
  const spouseName = chart.gender === 'male' ? '妻星（财）' : '夫星（官杀）'
  const found: string[] = []
  for (const pillar of chart.pillars) {
    if (spouseGods.includes(pillar.ganGod)) found.push(`${pillar.label}天干${pillar.ganGod}`)
    for (const hidden of pillar.hide) {
      if (spouseGods.includes(hidden.god)) found.push(`${pillar.label}藏${hidden.gan}${hidden.god}`)
    }
  }
  const relations: string[] = []
  for (const pillar of chart.pillars) {
    if (pillar.key === 'day') continue
    const rel = branchRelation(day.zhi, pillar.zhi)
    if (rel) relations.push(`${rel}${pillar.label}${pillar.zhi}`)
  }
  const palace = relations.length
    ? `配偶宫日支${day.zhi}与其他地支：${relations.join('、')}。`
    : `配偶宫日支${day.zhi}与其他地支没有明显的合、冲、刑、穿，传统上婚姻宫相对安静，仍要看岁运来不来冲。`
  const move = relations.some((item) => item.includes('冲'))
    ? '日支被冲，传统上主居住、合作或婚姻关系里更容易有变动。这是象征，宜经营，不是结局。'
    : relations.some((item) => item.includes('合'))
      ? '日支有合，传统上情感里较有牵绊和绑定。'
      : ''
  return [
    `${chart.gender === 'male' ? '男命以财为妻星' : '女命以官杀为夫星'}，配偶宫看日支。`,
    found.length ? `${spouseName}见于${found.slice(0, 6).join('、')}。` : `${spouseName}在四柱里不显，传统上感情更多从日支和岁运里看。`,
    palace,
    move,
    '感情能否稳定，取决于相处本身。命盘只提供传统符号，不作判决。',
  ].filter(Boolean)
}

function health(pillars: Pillar[], day: Pillar, year: Pillar, hour: Pillar): string[] {
  const counts = new Map<WuXing, number>()
  for (const element of ['木', '火', '土', '金', '水'] as WuXing[]) counts.set(element, 0)
  for (const pillar of pillars) {
    counts.set(pillar.ganElement, (counts.get(pillar.ganElement) ?? 0) + 1)
    counts.set(pillar.zhiElement, (counts.get(pillar.zhiElement) ?? 0) + 1)
  }
  const missing = [...counts].filter(([, count]) => count === 0).map(([element]) => element)
  const heavy = [...counts].filter(([, count]) => count >= 5).map(([element]) => element)
  const lines: string[] = []
  if (missing.length) {
    lines.push(`四柱天干地支不见${missing.join('、')}。传统说法会提醒起居上稍注意这一行的比喻（${missing.map(elementHint).join('；')}）。这没有医学根据。`)
  } else {
    lines.push('四柱天干地支五行没有缺行。传统上不必按「缺什么补什么」去附会。')
  }
  if (heavy.length) {
    lines.push(`${heavy.join('、')}在八个字里偏多。传统上宜有出口，让作息和劳逸不要总堆在一头。`)
  }
  const dayHit = [year, pillars[1], hour].some((pillar) => {
    const rel = branchRelation(day.zhi, pillar.zhi)
    return rel?.includes('冲') || rel?.includes('刑')
  })
  if (dayHit) {
    lines.push('日支受冲或刑。传统说法与居住、情绪和身体的紧绷有关，宜保持规律作息。这不是诊断。')
  }
  lines.push('以上只是传统五行比喻，不能用来判断疾病。身体不适请看医生。')
  return lines
}

function pressureGuide(pillars: Pillar[]): string {
  const food = pillars.some((pillar) => pillar.ganGod === '食神' || pillar.ganGod === '伤官' || pillar.hide[0].god === '食神' || pillar.hide[0].god === '伤官')
  const print = pillars.some((pillar) => pillar.ganGod === '正印' || pillar.ganGod === '偏印')
  if (food && print) return '原局既有印，也有食伤，传统上可以一边承接，一边用技艺疏导。'
  if (food) return '原局有食伤，传统上可以用技艺和表达去疏导，而不是硬顶。'
  if (print) return '原局有印，传统上可以把压力转成学习、文书或机构里的职责。'
  return '原局没有明显的食伤或印来转化，宜把事情拆小。'
}

function elementHint(element: WuXing): string {
  switch (element) {
    case '木': return '木多被说成筋脉、眼睛和情志的舒展'
    case '火': return '火多被说成睡眠和心神'
    case '土': return '土多被说成饮食和脾胃'
    case '金': return '金多被说成呼吸和皮肤'
    case '水': return '水多被说成肾与寒凉'
  }
}

function addCount(counts: Map<string, number>, god: string): void {
  const group = GOD_GROUP[god]
  if (!group) return
  counts.set(group, (counts.get(group) ?? 0) + 1)
}

interface Draft {
  score: number
  title: string
  text: string
}

function collectWorks(pillars: Pillar[]): WorkItem[] {
  const structural: Draft[] = []
  const consumed = new Set<string>()
  const present = new Set(pillars.map((pillar) => pillar.zhi))

  for (const group of XING_GROUPS) {
    const members = group as readonly string[]
    if (!members.every((branch) => present.has(branch))) continue
    for (const branch of members) consumed.add(branch)
    structural.push({
      score: scoreOf(pillars.filter((pillar) => members.includes(pillar.zhi)), 4),
      title: `${group.join('')}三刑`,
      text: `${group.map((branch) => where(branch, pillars)).join('、')}三刑齐。这组地支里还叠着合、冲或穿。传统上主纠缠和反复加工，宜分清先处理哪一件事，不断灾祸。`,
    })
  }

  for (const group of SANHE) {
    const hit = group.branches.filter((branch) => present.has(branch))
    if (hit.length < 2) continue
    const involved = pillars.filter((pillar) => hit.includes(pillar.zhi))
    if (hit.length === 3) {
      structural.push({
        score: scoreOf(involved, 4),
        title: `三合${group.element}局`,
        text: `${group.branches.map((branch) => where(branch, pillars)).join('、')}三合成${group.element}局。成局的力量大于单支，传统上主这一行的事被聚拢。${spanPhrase(involved)}`,
      })
    } else if (hit.includes(group.mid)) {
      structural.push({
        score: scoreOf(involved, 2),
        title: `半合${group.element}`,
        text: `${hit.map((branch) => where(branch, pillars)).join('与')}半合${group.element}，中神${group.mid}在内。有聚拢的意思，不及三合齐全。${spanPhrase(involved)}`,
      })
    }
  }

  const selfSeen = new Map<string, Pillar[]>()
  for (const pillar of pillars) {
    if (!SELF_XING.has(pillar.zhi)) continue
    selfSeen.set(pillar.zhi, [...(selfSeen.get(pillar.zhi) ?? []), pillar])
  }
  for (const [branch, list] of selfSeen) {
    if (list.length < 2) continue
    structural.push({
      score: scoreOf(list, 2),
      title: `${branch}自刑`,
      text: `${list.map((pillar) => pillar.label).join('、')}都是${branch}，传统上叫自刑，主同一件事里自己跟自己过不去。宜改做法，而不是当成外来的灾。`,
    })
  }

  const day = pillars[2]
  const heTargets = pillars.filter((pillar) => pillar.key !== 'day' && STEM_HE[day.gan] === pillar.gan)
  if (heTargets.length) {
    const element = heElement(day.gan, heTargets[0].gan)
    const gods = heTargets.map((pillar) => `${pillar.label}${pillar.gan}为${pillar.ganGod}（${pillar.side}）`).join('、')
    const contest = heTargets.length > 1 ? '两处以上同来相合，有争合之象，绑定不唯一。' : ''
    structural.push({
      score: 12 + heTargets.length,
      title: isYong(heTargets[0].ganGod) ? '日干合用' : '日干相合',
      text: `日主${day.gan}合${gods}，合化为${element}。盲派看盘通常先看日干有没有合：合上财官，是直接的取用；合上印比，是把帮助绑到身上。${contest}${tagFor(day, heTargets[0], 'stem')}`,
    })
  }

  for (const pillar of pillars) {
    if (pillar.key === 'day') continue
    if (STEM_HE[day.gan] === pillar.gan) continue
    if (controls(pillar.gan, day.gan) && isYong(pillar.ganGod)) {
      structural.push({
        score: pillar.side === '宾' ? 8 : 7,
        title: `${pillar.label}克日主`,
        text: `${pillar.label}${pillar.gan}为${pillar.ganGod}，克日主，落在${pillar.side}位。官杀是责任和压力，不是吉凶判决。${pressureGuide(pillars)}`,
      })
    } else if (controls(day.gan, pillar.gan) && isYong(pillar.ganGod) && STEM_HE[day.gan] !== pillar.gan) {
      structural.push({
        score: 7,
        title: `日主克${pillar.ganGod}`,
        text: `日主克${pillar.label}${pillar.gan}（${pillar.ganGod}，${pillar.side}）。这是主位直接制财或制它所克的字。${tagFor(day, pillar, 'stem')}`,
      })
    }
  }

  for (let i = 0; i < pillars.length; i += 1) {
    for (let j = i + 1; j < pillars.length; j += 1) {
      const a = pillars[i]
      const b = pillars[j]
      if (fullGroupPair(a.zhi, b.zhi, consumed)) continue
      const rel = branchRelation(a.zhi, b.zhi)
      if (!rel) continue
      structural.push({
        score: scoreOf([a, b], rel.includes('合') || rel.includes('冲') ? 3 : 2),
        title: `${a.zhi}${b.zhi}${rel}`,
        text: branchText(a, b, rel),
      })
    }
  }

  const tomb = TOMB[day.gan]
  const tombs = pillars.filter((pillar) => pillar.zhi === tomb)
  if (tombs.length) {
    structural.push({
      score: tombs.some((pillar) => pillar.key === 'day') ? 7 : 4,
      title: `日主墓于${tomb}`,
      text: `日主${day.gan}之墓在${tomb}，见于${tombs.map((pillar) => pillar.label).join('、')}。墓有收藏、收束的意思。墓在主位，像是把事情收进自己这边；墓在宾位，则像被环境收住。`,
    })
  }

  const sheng: Draft[] = []
  const shengIn = pillars.filter((pillar) => pillar.key !== 'day' && generates(pillar.gan, day.gan))
  const shengOut = pillars.filter((pillar) => pillar.key !== 'day' && generates(day.gan, pillar.gan))
  if (shengIn.length) {
    sheng.push({
      score: 3,
      title: '印星生身',
      text: `${shengIn.map((pillar) => `${pillar.label}${pillar.gan}（${pillar.ganGod}，${pillar.side}）`).join('、')}生助日主。传统上这是文书、长辈或平台的扶助，扶助太多也会变得依赖。`,
    })
  }
  if (shengOut.length) {
    sheng.push({
      score: 2,
      title: '日主生出',
      text: `日主生${shengOut.map((pillar) => `${pillar.label}${pillar.gan}（${pillar.ganGod}）`).join('、')}。食伤是产出、表达和技艺的出口，传统上要有去处，才不会只是耗泄。`,
    })
  }

  structural.sort((a, b) => b.score - a.score)
  sheng.sort((a, b) => b.score - a.score)
  const picked = dedupe([...structural.slice(0, 6), ...sheng.slice(0, 2)])
  return picked.map(({ title, text }) => ({ title, text }))
}

function dedupe(items: Draft[]): Draft[] {
  const seen = new Set<string>()
  const result: Draft[] = []
  for (const item of items) {
    if (seen.has(item.title)) continue
    seen.add(item.title)
    result.push(item)
  }
  return result
}

function branchText(a: Pillar, b: Pillar, rel: string): string {
  const qi = `${a.label}本气${a.hide[0].gan}为${a.hide[0].god}，${b.label}本气${b.hide[0].gan}为${b.hide[0].god}。`
  let judge = ''
  if (rel.includes('合')) judge = `相合是牵住、绑定。${spanPhrase([a, b])}`
  else if (rel.includes('冲')) judge = `相冲有打开和变动的意思。${spanPhrase([a, b])}${a.key === 'day' || b.key === 'day' ? '冲到日支时，配偶宫和居住也会被带动，这是象征，不是结局。' : ''}`
  else if (rel.includes('穿')) judge = '穿是暗里不协调，传统上比正面的冲更隐，宜理解为磨擦。'
  else if (rel.includes('刑')) judge = '刑是纠缠、约束和反复加工。只有两支时，力量不及三刑齐全。'
  return `${a.label}${a.zhi}与${b.label}${b.zhi}${rel}。${qi}${judge}${tagFor(a, b, 'branch')}`
}

function tagFor(a: Pillar, b: Pillar, mode: 'stem' | 'branch'): string {
  const host = a.side === '主' && b.side === '宾' ? a : b.side === '主' && a.side === '宾' ? b : null
  const guest = host === a ? b : host === b ? a : null
  if (!host || !guest) return ''
  const hostGod = mode === 'stem' ? host.ganGod : host.hide[0].god
  const guestGod = mode === 'stem' ? guest.ganGod : guest.hide[0].god
  if ((isTi(hostGod) || hostGod === '食神' || hostGod === '伤官') && isYong(guestGod)) {
    return '可看作正向做功：主位以体或食伤去取宾位的财官。'
  }
  if (isYong(hostGod) && isTi(guestGod)) {
    return '可看作反向做功：主位的财官去作用宾位的体。这里只标结构，不断富贵等级。'
  }
  return ''
}

function spanPhrase(pillars: Pillar[]): string {
  const sides = new Set(pillars.map((pillar) => pillar.side))
  if (sides.has('主') && sides.has('宾')) return '这条作用跨着宾主，外部的事和自己有了接口。'
  if (sides.has('主')) return '作用留在主位，多与自己、配偶宫、子女或归宿有关。'
  return '作用留在宾位，更多发生在年月所代表的环境里，还要看有没有牵到日时。'
}

function scoreOf(pillars: Pillar[], extra: number): number {
  let score = extra
  for (const pillar of pillars) {
    if (pillar.key === 'day') score += 5
    if (pillar.key === 'hour') score += 2
  }
  const sides = new Set(pillars.map((pillar) => pillar.side))
  if (sides.has('主') && sides.has('宾')) score += 3
  return score
}

function where(branch: string, pillars: Pillar[]): string {
  const found = pillars.filter((pillar) => pillar.zhi === branch)
  if (!found.length) return branch
  return `${found.map((pillar) => pillar.label).join('、')}${branch}`
}

function fullGroupPair(a: string, b: string, consumed: Set<string>): boolean {
  return consumed.has(a) && consumed.has(b)
}

function luckTone(god: string, relations: string[]): string {
  const group = GOD_GROUP[god] ?? ''
  let tone = '这步运宜按原局已有的结构慢慢用，不必期待突然改命。'
  if (group === '印' || group === '比劫') tone = '传统上这步运对自身有扶助，同辈或平台也会靠近，宜分清帮助和依赖。'
  if (group === '食伤') tone = '传统上利于技艺、表达和产出，也更耗神，宜给作品一个完成的期限。'
  if (group === '财') tone = '传统上与资源、事务和现实收获更近，宜量入为出。'
  if (group === '官杀') tone = '传统上责任、规矩或压力会靠近，宜用规则和技能承接。'
  const hitDay = relations.some((item) => item.includes('日柱') && (item.includes('冲') || item.includes('刑')))
  const extra = hitDay ? '岁运冲刑到日支，居住、合作或婚姻宫更容易有变化。' : ''
  return `${tone}${extra}`
}

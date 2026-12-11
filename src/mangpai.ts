import {
  BRANCH_ELEMENT,
  LU,
  SANHE,
  SELF_XING,
  STEM_CHONG,
  STEM_HE,
  TOMB,
  XING_GROUPS,
  branchRelation,
  controls,
  elementControls,
  elementGenerates,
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

export interface ReadingFocus {
  luck?: LuckPillar
  flow?: FlowYear
}

const BANNED = ['必死', '必亡', '大凶', '癌症', '绝症', '短命', '早夭', '克死', '血光', '丧命']

const PERSONALITY: Record<string, string> = {
  甲: '甲木像向上长的树，为人坦直，要一条出得去的路，不太会长期委曲求全。',
  乙: '乙木像藤，柔韧、会转弯，擅长跟着环境协调，主意也容易被旁边的字带着走。',
  丙: '丙火像太阳，明亮、热心，喜欢把事情摊开。行动快，旺的时候也容易一下烧过。',
  丁: '丁火像灯烛，细、暖，能照见细节。外表不一定猛，里面有自己的坚持。',
  戊: '戊土像城墙和高地，稳、能扛、重信用。变化来得太快时，会先守住再动。',
  己: '己土像田园，能容、务实，照顾具体的人和事。边界不清楚时，什么都往自己这边揽。',
  庚: '庚金像斧钺，果断、重原则，要一个结果。敢决断，也要给自己留回旋。',
  辛: '辛金像首饰，精致、敏感、在意分寸。适合把事情做细，不宜长期处在粗砺的对抗里。',
  壬: '壬水像江河，思路活、能流通、兴趣广。需要一条河道，不然聪明会散。',
  癸: '癸水像雨露，细密、能渗透、感受力强。长处是体察，也容易把一件事想很多遍。',
}

const GOD_GROUP: Record<string, string> = {
  比肩: '比劫', 劫财: '比劫', 食神: '食伤', 伤官: '食伤',
  偏财: '财', 正财: '财', 七杀: '官杀', 正官: '官杀', 偏印: '印', 正印: '印',
}

const GROUP_TRAIT: Record<string, string> = {
  比劫: '自我和同辈的分量重，合作里容易计较彼此的份。',
  食伤: '想表达，重技艺和想法，心里的东西要做成作品或方法才安。',
  财: '务实，在意结果和资源，做事会先问成不成。',
  官杀: '规矩、责任和压力都近，宜用制度和技能承接。',
  印: '重学习、文书和长辈或平台的庇护，想清楚了再动。',
}

const PHASE_GLOSS: Record<string, string> = {
  旺: '得令，气势在自己这边',
  相: '月令生着日主，气势是相',
  休: '气势歇着，要靠别的字来帮',
  囚: '月令克着这一行，气势受囚',
  死: '不得令。这个「死」是旺相休囚死里的失令，指月令气势，不是寿数',
}

const STORE: Record<string, string> = { 辰: '水', 戌: '火', 丑: '金', 未: '木' }

const ELEMENT_TOMB: Record<WuXing, string | null> = {
  木: '未', 火: '戌', 金: '丑', 水: '辰', 土: null,
}

const LAYERS = ['本气', '中气', '余气'] as const

interface Spot {
  pillar: Pillar
  layer: '天干' | '本气' | '中气' | '余气'
  gan: string
  god: string
  element: WuXing
}

export function readChart(chart: Chart, focus?: ReadingFocus): Reading {
  const [year, month, day, hour] = chart.pillars
  const works = collectWorks(chart.pillars)
  const genderWord = chart.gender === 'male' ? '乾造' : '坤造'
  const sections: ReadingSection[] = [
    { id: 'binzhu', title: '宾主', paragraphs: binZhu(chart) },
    { id: 'tiyong', title: '体用', paragraphs: tiYong(chart.pillars) },
    {
      id: 'zuogong',
      title: '做功',
      paragraphs: works.length
        ? ['做功是主位和宾位之间的合、冲、刑、穿、墓、三合半合，以及日干对其他天干的合与克。下面每一条都是这四柱里实际有的，写明哪几个字、在哪一柱、宾还是主。']
        : [`${year.label}${year.gan}${year.zhi}、${month.label}${month.gan}${month.zhi}、${day.label}${day.gan}${day.zhi}、${hour.label}${hour.gan}${hour.zhi}之间没有合、冲、刑、穿，也没有三合或带中神的半合，日干也没有去合、去克别的天干。主位和宾位还没有接上，原局偏静。`],
      notes: works,
    },
    { id: 'lu', title: '禄与墓库', paragraphs: luMing(chart.pillars, chart.dayMaster) },
    { id: 'personality', title: '性格', paragraphs: personality(chart.pillars) },
    { id: 'career', title: '事业', paragraphs: career(chart.pillars) },
    { id: 'wealth', title: '财运', paragraphs: wealth(chart.pillars) },
    { id: 'marriage', title: '婚姻', paragraphs: marriage(chart) },
    { id: 'kin', title: '六亲', paragraphs: kin(chart) },
    { id: 'health', title: '健康', paragraphs: health(chart.pillars) },
  ]
  if (focus?.luck) {
    sections.push({ id: 'dayun', title: '大运', paragraphs: luckParagraphs(chart, focus.luck) })
  }
  if (focus?.flow) {
    sections.push({ id: 'liunian', title: '流年', paragraphs: flowParagraphs(chart, focus.flow, focus.luck) })
  }
  return {
    headline: `${genderWord} · ${chart.dayMaster}${chart.dayMasterElement}日主 · 生于${month.zhi}月 · ${chart.directionText}`,
    sections,
  }
}

export function describeLuck(chart: Chart, luck: LuckPillar): string {
  return luckParagraphs(chart, luck).join('')
}

export function describeFlow(chart: Chart, flow: FlowYear, luck?: LuckPillar): string {
  return flowParagraphs(chart, flow, luck).join('')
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

function luckParagraphs(chart: Chart, luck: LuckPillar): string[] {
  if (!luck.ganZhi || !luck.pillar) {
    const month = chart.pillars[1]
    return [
      `虚岁${luck.startAge}至${luck.endAge}（${luck.startYear}–${luck.endYear}）还没起运，没有独立的大运干支。这几年仍看月柱${month.gan}${month.zhi}：天干${month.gan}是${month.ganGod}，地支${month.zhi}本气${month.hide[0].gan}是${month.hide[0].god}，人在${month.side}位。`,
      notableFlows(chart, luck),
    ].filter(Boolean)
  }
  const stem = luck.ganZhi[0]
  const branch = luck.ganZhi[1]
  const god = tenGod(chart.dayMaster, stem)
  const stemNotes = stemRelations(stem, chart.pillars, chart.dayMaster)
  const branchNotes = branchRelations(branch, chart.pillars, chart.dayMaster, chart.dayXunKong)
  const hiddenHe = luck.pillar.hide.filter((item) => STEM_HE[item.gan] === chart.dayMaster)
  const lines = [
    `${luck.ganZhi}运，虚岁${luck.startAge}–${luck.endAge}，公历${luck.startYear}–${luck.endYear}。天干${stem}对日主${chart.dayMaster}是${god}，地支${branch}，日主见这个地支为${luck.pillar.diShi}。`,
    stemNotes.length
      ? `运干${stem}碰到原局：${stemNotes.join('；')}。`
      : `运干${stem}与原局四干没有合、冲、伏吟，也不生印。`,
    branchNotes.length
      ? `运支${branch}碰到原局：${branchNotes.join('；')}。`
      : `运支${branch}与原局四支没有合、冲、刑、穿，也不冲禄、不冲墓。`,
  ]
  if (hiddenHe.length) {
    lines.push(`运支${branch}藏${hiddenHe.map((item) => `${item.gan}${item.god}`).join('、')}，与日主${chart.dayMaster}相合。合在藏干里，比天干直接来合暗一档。`)
  }
  lines.push(notableFlows(chart, luck))
  lines.push(luckConclusion(god, branchNotes, stemNotes))
  return lines.filter(Boolean)
}

function flowParagraphs(chart: Chart, flow: FlowYear, luck?: LuckPillar): string[] {
  const stem = flow.ganZhi[0]
  const branch = flow.ganZhi[1]
  const god = tenGod(chart.dayMaster, stem)
  const stemNotes = stemRelations(stem, chart.pillars, chart.dayMaster)
  const branchNotes = branchRelations(branch, chart.pillars, chart.dayMaster, chart.dayXunKong)
  const luckNotes: string[] = []
  if (luck?.pillar) {
    if (stem === luck.pillar.gan) luckNotes.push(`与运干${luck.pillar.gan}伏吟`)
    else if (STEM_HE[stem] === luck.pillar.gan) luckNotes.push(`合运干${luck.pillar.gan}（${luck.pillar.ganGod}）`)
    else if (STEM_CHONG[stem] === luck.pillar.gan) luckNotes.push(`冲运干${luck.pillar.gan}（${luck.pillar.ganGod}）`)
    if (branch === luck.pillar.zhi) luckNotes.push(`与运支${luck.pillar.zhi}伏吟`)
    else {
      const rel = branchRelation(branch, luck.pillar.zhi)
      if (rel) luckNotes.push(`${rel}运支${luck.pillar.zhi}`)
    }
  }
  const lines = [
    `${flow.year}年${flow.ganZhi}，虚岁${flow.age}。天干${stem}对日主${chart.dayMaster}是${god}，地支${branch}。`,
    stemNotes.length ? `这一年的天干碰到原局：${stemNotes.join('；')}。` : `天干${stem}与原局四干没有合、冲或伏吟。`,
    branchNotes.length ? `这一年的地支碰到原局：${branchNotes.join('；')}。` : `地支${branch}与原局四支没有合、冲、刑、穿。`,
  ]
  if (luckNotes.length) {
    lines.push(`相对这步${luck?.ganZhi}运：${luckNotes.join('；')}。流年是在这十年里面引动。`)
  }
  lines.push('流年只说明这一年会碰到哪些字。')
  return lines
}

function binZhu(chart: Chart): string[] {
  const spots = spotsOf(chart.pillars)
  const exposed = (side: '宾' | '主') => spots.filter((spot) => spot.pillar.side === side && isYong(spot.god) && (spot.layer === '天干' || spot.layer === '本气'))
  const guestYong = exposed('宾')
  const hostYong = exposed('主')
  const bridge = guestYong.length && hostYong.length
    ? `宾位明处的财官有${listSpots(guestYong)}；主位明处的财官有${listSpots(hostYong)}。两边都有用，要看合冲把它们接上没有。`
    : guestYong.length
      ? `财官的明处主要在宾：${listSpots(guestYong)}。主位要靠合、冲、刑、穿把这些字取过来。`
      : hostYong.length
        ? `财官的明处主要在主：${listSpots(hostYong)}。用贴在日时上，年月更像环境。`
        : '天干和地支本气都没有财官，用收在更深的藏干里。'
  const kong = chart.dayXunKong
  const kongHits = chart.pillars.filter((pillar) => kong.includes(pillar.zhi))
  const kongLine = kongHits.length
    ? `日柱旬空${kong}。落进去的是${kongHits.map((pillar) => `${pillar.label}${pillar.zhi}`).join('、')}。旬空不是取消这支，要等岁运来冲或填实，这支所管的事才更显。`
    : `日柱旬空${kong}，四柱地支都没有填进这两个字。`
  return [
    '年柱、月柱是宾，日柱、时柱是主。宾看祖上、父母、早年环境和外部平台；主看自己、配偶宫、子女和归宿。十神全部相对日干。',
    ...chart.pillars.map(pillarSentence),
    bridge,
    kongLine,
    chart.yearNote ?? `农历年干支与八字年柱同为${chart.pillars[0].gan}${chart.pillars[0].zhi}，这次出生没有落在春节和立春之间。`,
  ]
}

function pillarSentence(pillar: Pillar): string {
  const hidden = pillar.hide.map((item, index) => `${LAYERS[index] ?? '余气'}${item.gan}${item.god}`).join('、')
  return `${pillar.label}${pillar.gan}${pillar.zhi}在${pillar.side}位。天干${pillar.gan}${pillar.ganElement}为${pillar.ganGod}，地支${pillar.zhi}${pillar.zhiElement}藏${hidden}。纳音${pillar.naYin}，日主行到这支是${pillar.diShi}。`
}

function tiYong(pillars: Pillar[]): string[] {
  const spots = spotsOf(pillars)
  const day = pillars[2]
  const ti = spots.filter((spot) => spot.layer === '天干' && isTi(spot.god))
  const yong = spots.filter((spot) => spot.layer === '天干' && isYong(spot.god))
  const food = spots.filter((spot) => spot.layer === '天干' && (spot.god === '食神' || spot.god === '伤官'))
  const hiddenYong = spots.filter((spot) => spot.layer !== '天干' && isYong(spot.god))
  const sit = roleOf(day.ganElement, day.zhiElement)
  return [
    '体是日主、印、比劫，用是财和官杀。这个「用」不是子平用神，是要去取的那一边。食伤夹在中间，可以当才干，也可以拿去生财、制官杀。',
    `天干上的体：${listSpots(ti) || '除了日主没有别的'}。天干上的用：${listSpots(yong) || '没有财官透出'}。天干上的食伤：${listSpots(food) || '没有'}。`,
    hiddenYong.length ? `藏着的财官：${listSpots(hiddenYong, 6)}。` : '藏干里也没有财官。',
    ...bridges(spots),
    `日主${day.gan}${day.ganElement}坐下${day.zhi}${day.zhiElement}，这一支是${sit}，十二长生为${day.diShi}。身坐${sit}，主位的底子先落在本气${day.hide[0].gan}${day.hide[0].god}上。`,
  ]
}

function bridges(spots: Spot[]): string[] {
  const lines: string[] = []
  const kills = spots.filter((spot) => spot.god === '七杀' || spot.god === '正官')
  const prints = spots.filter((spot) => spot.god === '正印' || spot.god === '偏印')
  const foods = spots.filter((spot) => spot.god === '食神' || spot.god === '伤官')
  const wealth = spots.filter((spot) => spot.god === '正财' || spot.god === '偏财')
  const peers = spots.filter((spot) => spot.god === '比肩' || spot.god === '劫财')
  const sha = kills.filter((spot) => spot.god === '七杀')
  if (kills.length && prints.length && elementGenerates(kills[0].element, prints[0].element)) {
    const name = sha.length ? '杀印相生' : '官印相生'
    lines.push(`${name}：${listSpots(kills)}生着${listSpots(prints)}。官杀不直接压到底，印把压力转成生身。`)
  }
  if (sha.length && foods.length && elementControls(foods[0].element, sha[0].element)) {
    lines.push(`食伤制杀：${listSpots(foods)}克着${listSpots(sha)}。才干可以拿来疏导七杀。`)
  }
  const shang = foods.filter((spot) => spot.god === '伤官')
  const zheng = kills.filter((spot) => spot.god === '正官')
  if (shang.length && zheng.length) {
    lines.push(`伤官见官：${listSpots(shang)}与${listSpots(zheng)}同在。伤官顶着正官，表达和规矩互相拉扯。`)
  }
  if (wealth.length && prints.length && elementControls(wealth[0].element, prints[0].element)) {
    lines.push(`财克印：${listSpots(wealth)}克着${listSpots(prints)}。钱和事务会牵制文书、靠山。`)
  }
  if (peers.length && wealth.length) {
    lines.push(`比劫见财：${listSpots(peers)}与${listSpots(wealth)}同盘，有竞争、合伙和分利。`)
  }
  return lines
}

function luMing(pillars: Pillar[], dayStem: string): string[] {
  const lu = LU[dayStem]
  const tomb = TOMB[dayStem]
  const kong = pillars[2].xunKong
  const found = pillars.filter((pillar) => pillar.zhi === lu)
  const lines: string[] = []
  if (!found.length) {
    const peers = pillars.filter((pillar) => pillar.ganGod === '比肩' || pillar.ganGod === '劫财')
    const empty = kong.includes(lu) ? `${lu}还在日柱旬空${kong}里，禄既不出现，又落空。` : ''
    lines.push(`日主${dayStem}的禄在${lu}，四柱没有这个字。${empty}禄是自己站得住的位置。不见禄就看比劫和日支：${peers.length ? `比劫在${peers.map((pillar) => `${pillar.label}${pillar.gan}`).join('、')}` : '天干没有比劫'}，日支${pillars[2].zhi}为${pillars[2].diShi}。`)
  } else {
    const linked = pillars.filter((pillar) => pillar.zhi !== lu && branchRelation(lu, pillar.zhi))
    const place = found.map((pillar) => `${pillar.label}（${pillar.side}，本气${pillar.hide[0].god}）`).join('、')
    const empty = found.some((pillar) => kong.includes(pillar.zhi)) ? `其中${found.filter((pillar) => kong.includes(pillar.zhi)).map((pillar) => pillar.zhi).join('、')}落在日柱旬空${kong}里，禄的位置偏虚，岁运填实或冲起时才更实。` : ''
    lines.push(`禄在${lu}，见于${place}。${found.some((pillar) => pillar.side === '主') ? '禄进了主位，自己有支点。' : '禄在宾位，根基偏环境和平台。'}${empty}${linked.length ? `禄支的作用：${linked.map((pillar) => `${branchRelation(lu, pillar.zhi)}${pillar.label}${pillar.zhi}`).join('、')}。禄已经在做事。` : '禄支没有和其他地支合冲刑穿，禄还静着。'}`)
  }
  const store = STORE[tomb] ?? ''
  const tombs = pillars.filter((pillar) => pillar.zhi === tomb)
  const openers = pillars.filter((pillar) => branchRelation(tomb, pillar.zhi)?.includes('冲'))
  const closers = pillars.filter((pillar) => branchRelation(tomb, pillar.zhi)?.includes('合'))
  const wealthTomb = ELEMENT_TOMB[controlledElement(pillars[2].ganElement)]
  const same = wealthTomb === tomb ? `日主的墓和财库是同一个${tomb}。` : ''
  if (!tombs.length) {
    lines.push(`日主${dayStem}的墓在${tomb}，${tomb}是${store}库。四柱不见这个字，日主没有进自己的墓。${same}`)
  } else {
    const motion = openers.length
      ? `${openers.map((pillar) => `${pillar.label}${pillar.zhi}`).join('、')}把墓冲开。`
      : closers.length
        ? `${closers.map((pillar) => `${pillar.label}${pillar.zhi}`).join('、')}与墓相合，库被合住。`
        : '没有地支来冲或合这个墓，墓是静的。'
    lines.push(`日主${dayStem}的墓在${tomb}，见于${tombs.map((pillar) => `${pillar.label}（${pillar.side}，本气${pillar.hide[0].god}）`).join('、')}。${tomb}是${store}库。${same}${motion}`)
  }
  return lines
}

function personality(pillars: Pillar[]): string[] {
  const day = pillars[2]
  const month = pillars[1]
  const phase = monthPhase(day.ganElement, month.zhi)
  const roots = pillars.filter((pillar) => pillar.diShi === '长生' || pillar.diShi === '临官' || pillar.diShi === '帝旺')
  const lines = [
    PERSONALITY[day.gan],
    `${day.gan}${day.ganElement}生于${month.zhi}月，时值${phase.season}，日主处在「${phase.phase}」：${PHASE_GLOSS[phase.phase]}。月支${month.zhi}本气${month.hide[0].gan}为${month.hide[0].god}，这是外部环境的底色。`,
  ]
  if (BRANCH_ELEMENT[month.zhi] === '土') {
    lines.push(`${month.zhi}本身是土，这个月土有本气。上面的旺相休囚死按四季算，土月再加这一层。`)
  }
  lines.push(roots.length
    ? `日主的长生、临官或帝旺在${roots.map((pillar) => `${pillar.label}${pillar.zhi}（${pillar.diShi}，${pillar.side}）`).join('、')}。根在这些支上。`
    : '四柱没有长生、临官或帝旺，日主缺少这类根，要看印和比劫帮不帮。')
  lines.push(dominantLine(pillars))
  return lines
}

function career(pillars: Pillar[]): string[] {
  const spots = spotsOf(pillars)
  const day = pillars[2]
  const lines: string[] = []
  const he = pillars.filter((pillar) => pillar.key !== 'day' && STEM_HE[day.gan] === pillar.gan)
  if (he.length) {
    const element = heElement(day.gan, he[0].gan)
    lines.push(`日主${day.gan}合${he.map((pillar) => `${pillar.label}${pillar.gan}${pillar.ganGod}（${pillar.side}）`).join('、')}，合化${element}。事业的接口先看被合住的${he.map((pillar) => pillar.ganGod).join('、')}：合在宾位是去取外面的平台，合在主位是事情落回日时。`)
  }
  const officers = spots.filter((spot) => (spot.god === '七杀' || spot.god === '正官') && (spot.layer === '天干' || spot.layer === '本气'))
  const prints = spots.filter((spot) => (spot.god === '正印' || spot.god === '偏印') && spot.layer === '天干')
  const foods = spots.filter((spot) => (spot.god === '食神' || spot.god === '伤官') && (spot.layer === '天干' || spot.layer === '本气'))
  if (officers.length) {
    const guest = officers.filter((spot) => spot.pillar.side === '宾')
    const host = officers.filter((spot) => spot.pillar.side === '主')
    const where = [
      guest.length ? `宾位有${listSpots(guest)}` : '',
      host.length ? `主位有${listSpots(host)}` : '',
    ].filter(Boolean).join('，')
    const side = guest.length && !host.length
      ? '压力从年月来，自己要有印或食伤接住。'
      : host.length && !guest.length
        ? '压力进了日时，事情会占到自己和家里。'
        : '宾主都有官杀，外面的规矩和身边的责任是连着的。'
    lines.push(`官杀是责任、规矩和职位。${where}。${side}`)
  }
  if (prints.length && officers.length && elementGenerates(officers[0].element, prints[0].element)) {
    lines.push(`印透在${prints.map((spot) => `${spot.pillar.label}${spot.gan}`).join('、')}，能化官杀。路径是官杀生印、印再生${day.gan}。文书、资格和能护住自己的机构，是这张盘的接法。`)
  } else if (foods.length && officers.some((spot) => spot.god === '七杀')) {
    lines.push(`食伤在${listSpots(foods)}，可以制杀。出路偏技艺、表达和把规矩做成方法。`)
  } else if (foods.length && !officers.length) {
    lines.push(`食伤在${listSpots(foods)}，官杀不在明处。出路偏作品、手艺和专业服务，头衔不是主轴。`)
  } else if (prints.length && !officers.length) {
    lines.push(`印透在${prints.map((spot) => `${spot.pillar.label}${spot.gan}`).join('、')}，官杀不在明处。学习和平台是本钱，职位要等岁运把官杀引出来。`)
  }
  const lu = LU[day.gan]
  const luPillar = pillars.find((pillar) => pillar.zhi === lu)
  if (luPillar) {
    const hits = pillars.filter((pillar) => pillar !== luPillar && branchRelation(lu, pillar.zhi))
    lines.push(`禄${lu}在${luPillar.label}（${luPillar.side}）。${hits.length ? `它被${hits.map((pillar) => `${branchRelation(lu, pillar.zhi)}${pillar.label}${pillar.zhi}`).join('、')}，岗位和身体力行的字已经在动。` : '它还没有跟别的地支合冲刑穿。'}`)
  }
  if (!lines.length) {
    lines.push(`月令${pillars[1].zhi}，日主${day.gan}坐${day.zhi}。官、印、食伤都不集中，宜把月令里做得到的一件事做深。`)
  }
  lines.push('这是原局的路径，不是一份职业名单。')
  return lines
}

function wealth(pillars: Pillar[]): string[] {
  const spots = spotsOf(pillars)
  const day = pillars[2]
  const wealthSpots = spots.filter((spot) => spot.god === '正财' || spot.god === '偏财')
  const exposed = wealthSpots.filter((spot) => spot.layer === '天干')
  const hidden = wealthSpots.filter((spot) => spot.layer !== '天干')
  const wealthElement = controlledElement(day.ganElement)
  const lines: string[] = []
  if (!wealthSpots.length) {
    lines.push(`四柱没有正财、偏财。${day.gan}的财是${wealthElement}，原局没有这个字，收入要靠食伤或职位间接转。`)
  } else {
    lines.push(`${exposed.length ? `财透在${listSpots(exposed)}。` : '财没有透到天干。'}${hidden.length ? `藏着的财在${listSpots(hidden, 6)}。` : ''}`)
  }
  if (roleOf(day.ganElement, day.zhiElement) === '财') {
    lines.push(`日支${day.zhi}本气${day.hide[0].gan}就是${day.hide[0].god}。日主坐在财上，钱和配偶宫是同一个字。`)
  }
  for (const group of SANHE) {
    if (group.element !== wealthElement) continue
    const hit = group.branches.filter((branch) => pillars.some((pillar) => pillar.zhi === branch))
    if (hit.length < 2 || (hit.length < 3 && !hit.includes(group.mid))) continue
    const where = hit.map((branch) => `${pillars.filter((pillar) => pillar.zhi === branch).map((pillar) => pillar.label).join('')}${branch}`)
    lines.push(`${where.join('、')}${hit.length === 3 ? '三合' : '半合'}${group.element}。这组成的是财，财被地支聚在这些柱上。`)
  }
  const tomb = ELEMENT_TOMB[wealthElement]
  if (tomb) {
    const tombs = pillars.filter((pillar) => pillar.zhi === tomb)
    const open = pillars.filter((pillar) => branchRelation(tomb, pillar.zhi)?.includes('冲'))
    lines.push(tombs.length
      ? `财库在${tomb}，见于${tombs.map((pillar) => `${pillar.label}（${pillar.side}）`).join('、')}。${open.length ? `${open.map((pillar) => `${pillar.label}${pillar.zhi}`).join('、')}冲开这个库。` : '没有地支来冲这个库。'}`
      : `财库${tomb}不在四柱里，财没有进库。`)
  }
  const peers = spots.filter((spot) => (spot.god === '比肩' || spot.god === '劫财') && spot.layer === '天干')
  if (peers.length && wealthSpots.length) {
    lines.push(`比劫透在${peers.map((spot) => `${spot.pillar.label}${spot.gan}`).join('、')}，又有财。合伙和分利要先把账写清楚。`)
  }
  return lines
}

function marriage(chart: Chart): string[] {
  const day = chart.pillars[2]
  const male = chart.gender === 'male'
  const spouseGods = male ? ['正财', '偏财'] : ['正官', '七杀']
  const spouseName = male ? '妻星' : '夫星'
  const found = spotsOf(chart.pillars).filter((spot) => spouseGods.includes(spot.god))
  const lines = [
    `${male ? '男命以财为妻星' : '女命以官杀为夫星'}，配偶宫是日支${day.zhi}。日支本气${day.hide[0].gan}为${day.hide[0].god}，十二长生为${day.diShi}。`,
  ]
  if (spouseGods.includes(day.hide[0].god)) {
    lines.push(`配偶宫的本气就是${spouseName}，伴侣的象直接坐在日支上。`)
  }
  lines.push(found.length
    ? `${spouseName}的落点：${listSpots(found, 6)}。`
    : `${spouseName}在四柱里不现，感情的符号主要看日支${day.zhi}，以及岁运来冲来合。`)
  let touched = false
  for (const pillar of chart.pillars) {
    if (pillar.key === 'day') continue
    const rel = branchRelation(day.zhi, pillar.zhi)
    if (!rel) continue
    touched = true
    if (rel.includes('冲')) {
      lines.push(`${pillar.label}${pillar.zhi}（${pillar.side}，本气${pillar.hide[0].god}）冲配偶宫${day.zhi}。冲是打开和变动，居住、合作或婚姻关系里更容易有挪动。宜经营，不是结局。`)
    } else if (rel.includes('合')) {
      lines.push(`${pillar.label}${pillar.zhi}（${pillar.side}，本气${pillar.hide[0].god}）合配偶宫${day.zhi}。合是绑住。${pillar.side === '主' ? '绑在主位，和子女宫或自己的归宿缠在一起。' : '宾位的字来合配偶宫，外面的环境牵着婚姻。'}`)
    } else if (rel.includes('穿')) {
      lines.push(`${pillar.label}${pillar.zhi}（${pillar.side}，本气${pillar.hide[0].god}）穿配偶宫${day.zhi}。穿是暗里的磨擦，比正面的冲隐蔽。`)
    } else if (rel.includes('刑')) {
      lines.push(`${pillar.label}${pillar.zhi}（${pillar.side}，本气${pillar.hide[0].god}）刑配偶宫${day.zhi}。刑是纠缠和反复，不是一下子冲开。`)
    }
  }
  if (!touched) {
    lines.push(`日支${day.zhi}与年支、月支、时支都没有合、冲、刑、穿。配偶宫在原局里是静的，要等大运或流年来冲、来合才动。`)
  }
  lines.push('感情能否稳定，还是看相处。上面只标这些字怎么发生关系。')
  return lines
}

function kin(chart: Chart): string[] {
  const male = chart.gender === 'male'
  const spots = spotsOf(chart.pillars)
  const overview = chart.pillars.map((pillar) => {
    const job = pillar.key === 'year' ? '祖上' : pillar.key === 'month' ? '父母与兄弟的门户' : pillar.key === 'day' ? '自己与配偶' : '子女与归宿'
    return `${pillar.label}${pillar.gan}${pillar.zhi}看${job}：天干${pillar.ganGod}，本气${pillar.hide[0].god}。`
  }).join('')
  return [
    overview,
    starLine(spots, '母星看正印', ['正印']),
    starLine(spots, '父星看偏财', ['偏财']),
    starLine(spots, '兄弟看比劫', ['比肩', '劫财']),
    starLine(spots, male ? '子女看官杀' : '子女看食伤', male ? ['正官', '七杀'] : ['食神', '伤官']),
    `配偶宫是日支${chart.pillars[2].zhi}。${male ? '妻星看财' : '夫星看官杀'}，细部在婚姻一节。`,
  ]
}

function health(pillars: Pillar[]): string[] {
  const counts = new Map<WuXing, number>()
  const where = new Map<WuXing, string[]>()
  for (const element of ['木', '火', '土', '金', '水'] as WuXing[]) {
    counts.set(element, 0)
    where.set(element, [])
  }
  for (const pillar of pillars) {
    counts.set(pillar.ganElement, (counts.get(pillar.ganElement) ?? 0) + 1)
    counts.set(pillar.zhiElement, (counts.get(pillar.zhiElement) ?? 0) + 1)
    where.get(pillar.ganElement)?.push(`${pillar.label}干${pillar.gan}`)
    where.get(pillar.zhiElement)?.push(`${pillar.label}支${pillar.zhi}`)
  }
  const census = (['木', '火', '土', '金', '水'] as WuXing[]).map((element) => {
    const list = where.get(element) ?? []
    return list.length ? `${element}${list.length}（${list.join('、')}）` : `${element}不见`
  }).join('，')
  const lines = [`八字天干地支八个字：${census}。`]
  const missing = [...counts].filter(([, count]) => count === 0).map(([element]) => element)
  const heavy = [...counts].filter(([, count]) => count >= 5).map(([element]) => element)
  if (missing.length) {
    lines.push(`不见${missing.join('、')}。旧说会用这行打比方（${missing.map(elementHint).join('；')}），没有医学根据。`)
  }
  if (heavy.length) {
    lines.push(`${heavy.join('、')}在八个字里偏多，作息和劳逸不宜总堆在这一头。`)
  }
  const day = pillars[2]
  const hits = pillars.filter((pillar) => {
    if (pillar.key === 'day') return false
    const rel = branchRelation(day.zhi, pillar.zhi)
    return rel?.includes('冲') || rel?.includes('刑')
  })
  if (hits.length) {
    const detail = hits.map((pillar) => `${pillar.label}${pillar.zhi}${branchRelation(day.zhi, pillar.zhi)}日支`).join('、')
    lines.push(`${detail}。日支受冲或刑，旧说连到居住、情绪和身体的紧绷，宜把作息放稳。这不是诊断。`)
  }
  const phase = monthPhase(day.ganElement, pillars[1].zhi)
  if (phase.phase === '死' || phase.phase === '囚') {
    lines.push(`日主在月令处「${phase.phase}」，气势上不得令，旧说会提醒这一行别耗得太过。同样不是诊断，也不涉及寿数。`)
  }
  lines.push('以上只是传统五行的比喻，不能用来判断疾病。身体不适请看医生。')
  return lines
}

function pressureGuide(pillars: Pillar[]): string {
  const prints = pillars.filter((pillar) => pillar.ganGod === '正印' || pillar.ganGod === '偏印')
  const foods = pillars.filter((pillar) => pillar.ganGod === '食神' || pillar.ganGod === '伤官' || pillar.hide[0].god === '食神' || pillar.hide[0].god === '伤官')
  if (prints.length && foods.length) {
    return `盘里有${prints.map((pillar) => `${pillar.label}${pillar.gan}${pillar.ganGod}`).join('、')}，也有食伤，可以一边用印接，一边用技艺疏导。`
  }
  if (prints.length) return `${prints.map((pillar) => `${pillar.label}${pillar.gan}${pillar.ganGod}`).join('、')}能化这个官杀。`
  if (foods.length) return `食伤在${foods.map((pillar) => pillar.label).join('、')}，可以拿来制化。`
  return '原局没有透出的印或食伤来转化，宜把事情拆小。'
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

function dominantLine(pillars: Pillar[]): string {
  const spots = spotsOf(pillars).filter((spot) => spot.layer === '天干' || spot.layer === '本气')
  const groups = new Map<string, Spot[]>()
  for (const spot of spots) {
    const group = GOD_GROUP[spot.god]
    if (!group) continue
    groups.set(group, [...(groups.get(group) ?? []), spot])
  }
  let top = '印'
  let topSpots: Spot[] = []
  for (const [name, list] of groups) {
    if (list.length > topSpots.length) {
      top = name
      topSpots = list
    }
  }
  if (!topSpots.length) return '天干和本气上十神不集中。'
  return `天干和本气里，${top}最多，是${listSpots(topSpots)}。${GROUP_TRAIT[top]}`
}

function starLine(spots: Spot[], title: string, gods: string[]): string {
  const found = spots.filter((spot) => gods.includes(spot.god))
  if (!found.length) return `${title}，天干和藏干里都没有。这一亲不靠星，改看宫位：年是祖，月是父母门户，时是子女。`
  const exposed = found.filter((spot) => spot.layer === '天干')
  const hidden = found.filter((spot) => spot.layer !== '天干')
  return `${title}：${exposed.length ? `透在${listSpots(exposed)}。` : '没有透干。'}${hidden.length ? `藏在${listSpots(hidden, 5)}。` : ''}`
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
  const day = pillars[2]

  for (const group of XING_GROUPS) {
    const members = group as readonly string[]
    if (!members.every((branch) => present.has(branch))) continue
    for (const branch of members) consumed.add(branch)
    structural.push({
      score: scoreOf(pillars.filter((pillar) => members.includes(pillar.zhi)), 4),
      title: `${group.join('')}三刑`,
      text: `${group.map((branch) => where(branch, pillars)).join('、')}三刑齐。三刑是纠缠和反复加工，宜分清先处理哪一件，不断灾祸。${spanPhrase(pillars.filter((pillar) => members.includes(pillar.zhi)))}`,
    })
  }

  for (const group of SANHE) {
    const hit = group.branches.filter((branch) => present.has(branch))
    if (hit.length < 2) continue
    const involved = pillars.filter((pillar) => hit.includes(pillar.zhi))
    const role = roleOf(day.ganElement, group.element)
    if (hit.length === 3) {
      structural.push({
        score: scoreOf(involved, 4),
        title: `三合${group.element}局`,
        text: `${group.branches.map((branch) => where(branch, pillars)).join('、')}三合成${group.element}局。合成的${group.element}对日主${day.gan}是${role}，这一行的事被聚拢。${spanPhrase(involved)}`,
      })
    } else if (hit.includes(group.mid)) {
      structural.push({
        score: scoreOf(involved, 2),
        title: `半合${group.element}`,
        text: `${hit.map((branch) => where(branch, pillars)).join('与')}半合${group.element}，中神${group.mid}在内。合成的${group.element}对日主${day.gan}是${role}，有聚拢，不及三合齐全。${spanPhrase(involved)}`,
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
      text: `${list.map((pillar) => pillar.label).join('、')}都是${branch}，自刑是同一件事里自己跟自己过不去。宜改做法。`,
    })
  }

  const stemSeen = new Map<string, Pillar[]>()
  for (const pillar of pillars) {
    if (pillar.key === 'day') continue
    stemSeen.set(pillar.gan, [...(stemSeen.get(pillar.gan) ?? []), pillar])
  }
  for (const [gan, list] of stemSeen) {
    if (list.length < 2) continue
    structural.push({
      score: 6,
      title: `${gan}伏吟`,
      text: `${list.map((pillar) => `${pillar.label}${pillar.gan}（${pillar.ganGod}，${pillar.side}）`).join('与')}是同一个天干。${list[0].ganGod}在这些位置上重复出现。`,
    })
  }

  const heTargets = pillars.filter((pillar) => pillar.key !== 'day' && STEM_HE[day.gan] === pillar.gan)
  if (heTargets.length) {
    const element = heElement(day.gan, heTargets[0].gan)
    const gods = heTargets.map((pillar) => `${pillar.label}${pillar.gan}为${pillar.ganGod}（${pillar.side}）`).join('、')
    const contest = heTargets.length > 1 ? '两处以上同来相合，有争合，绑定不唯一。' : ''
    const taking = isYong(heTargets[0].ganGod) ? '合上的是财官，日干直接去取用。' : '合上的是印比，帮助被绑到日主身上。'
    structural.push({
      score: 12 + heTargets.length,
      title: isYong(heTargets[0].ganGod) ? '日干合用' : '日干相合',
      text: `日主${day.gan}合${gods}，合化${element}。${taking}${contest}${tagFor(day, heTargets[0], 'stem')}`,
    })
  }

  for (const pillar of pillars) {
    if (pillar.key === 'day') continue
    if (STEM_HE[day.gan] === pillar.gan) continue
    if (controls(pillar.gan, day.gan) && isYong(pillar.ganGod)) {
      const chong = STEM_CHONG[pillar.gan] === day.gan ? `，与日主${day.gan}天干相冲` : ''
      structural.push({
        score: pillar.side === '宾' ? 8 : 7,
        title: `${pillar.label}克日主`,
        text: `${pillar.label}${pillar.gan}为${pillar.ganGod}${chong}，克日主，落在${pillar.side}位。官杀是责任和压力。${pressureGuide(pillars)}`,
      })
    } else if (controls(day.gan, pillar.gan) && isYong(pillar.ganGod)) {
      structural.push({
        score: 7,
        title: `日主克${pillar.ganGod}`,
        text: `日主${day.gan}克${pillar.label}${pillar.gan}（${pillar.ganGod}，${pillar.side}）。主位直接制这个财或它所克的字。${tagFor(day, pillar, 'stem')}`,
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
      text: `日主${day.gan}之墓在${tomb}，见于${tombs.map((pillar) => `${pillar.label}（${pillar.side}）`).join('、')}。${tomb}是${STORE[tomb] ?? ''}库。墓在主位，事情收进自己这边；墓在宾位，则像被环境收住。`,
    })
  }

  const sheng: Draft[] = []
  const shengIn = pillars.filter((pillar) => pillar.key !== 'day' && generates(pillar.gan, day.gan))
  const shengOut = pillars.filter((pillar) => pillar.key !== 'day' && generates(day.gan, pillar.gan))
  if (shengIn.length) {
    sheng.push({
      score: 3,
      title: '印星生身',
      text: `${shengIn.map((pillar) => `${pillar.label}${pillar.gan}（${pillar.ganGod}，${pillar.side}）`).join('、')}生助日主${day.gan}。这是文书、长辈或平台的扶助。扶助太多，也会变成依赖。`,
    })
  }
  if (shengOut.length) {
    sheng.push({
      score: 2,
      title: '日主生出',
      text: `日主${day.gan}生${shengOut.map((pillar) => `${pillar.label}${pillar.gan}（${pillar.ganGod}，${pillar.side}）`).join('、')}。食伤是产出和技艺的出口，要有去处，才不会只是耗泄。`,
    })
  }

  structural.sort((a, b) => b.score - a.score)
  sheng.sort((a, b) => b.score - a.score)
  return dedupe([...structural.slice(0, 8), ...sheng.slice(0, 2)]).map(({ title, text }) => ({ title, text }))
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
  const qi = `${a.label}${a.zhi}本气${a.hide[0].gan}为${a.hide[0].god}，${b.label}${b.zhi}本气${b.hide[0].gan}为${b.hide[0].god}`
  let judge = ''
  if (rel.includes('合')) judge = `合是绑住。${spanPhrase([a, b])}`
  else if (rel.includes('冲')) judge = `冲是打开和变动。${spanPhrase([a, b])}${a.key === 'day' || b.key === 'day' ? '冲到日支，配偶宫和居住一起被带动。宜经营，不是结局。' : ''}`
  else if (rel.includes('穿')) judge = '穿是暗里的磨擦，比正面的冲隐蔽。'
  else if (rel.includes('刑')) judge = '刑是纠缠和反复加工。只有两支时，不及三刑齐全。'
  return `${a.label}${a.zhi}与${b.label}${b.zhi}${rel}。${qi}。${judge}${tagFor(a, b, 'branch')}`
}

function tagFor(a: Pillar, b: Pillar, mode: 'stem' | 'branch'): string {
  const host = a.side === '主' && b.side === '宾' ? a : b.side === '主' && a.side === '宾' ? b : null
  const guest = host === a ? b : host === b ? a : null
  if (!host || !guest) return ''
  const hostGod = mode === 'stem' ? host.ganGod : host.hide[0].god
  const guestGod = mode === 'stem' ? guest.ganGod : guest.hide[0].god
  if ((isTi(hostGod) || hostGod === '食神' || hostGod === '伤官') && isYong(guestGod)) {
    return `主位${host.label}的${hostGod}去取宾位${guest.label}的${guestGod}，这是正向做功。`
  }
  if (isYong(hostGod) && isTi(guestGod)) {
    return `主位${host.label}的${hostGod}去作用宾位${guest.label}的${guestGod}，这是反向做功。`
  }
  return ''
}

function spanPhrase(pillars: Pillar[]): string {
  const sides = new Set(pillars.map((pillar) => pillar.side))
  if (sides.has('主') && sides.has('宾')) return '这条作用跨着宾主，外部的事和自己有了接口。'
  if (sides.has('主')) return '作用留在主位，多与自己、配偶宫、子女或归宿有关。'
  return '作用留在宾位，发生在年月所代表的环境里。'
}

function scoreOf(list: Pillar[], extra: number): number {
  let score = extra
  for (const pillar of list) {
    if (pillar.key === 'day') score += 5
    if (pillar.key === 'hour') score += 2
  }
  const sides = new Set(list.map((pillar) => pillar.side))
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

function spotsOf(pillars: Pillar[]): Spot[] {
  const list: Spot[] = []
  for (const pillar of pillars) {
    list.push({ pillar, layer: '天干', gan: pillar.gan, god: pillar.ganGod, element: pillar.ganElement })
    pillar.hide.forEach((hidden, index) => {
      list.push({
        pillar,
        layer: LAYERS[index] ?? '余气',
        gan: hidden.gan,
        god: hidden.god,
        element: hidden.element,
      })
    })
  }
  return list
}

function spotName(spot: Spot): string {
  if (spot.layer === '天干') return `${spot.pillar.label}天干${spot.gan}（${spot.god}，${spot.pillar.side}）`
  return `${spot.pillar.label}${spot.pillar.zhi}${spot.layer}${spot.gan}（${spot.god}）`
}

function listSpots(items: Spot[], limit = 4): string {
  if (!items.length) return ''
  const shown = items.slice(0, limit).map(spotName)
  return items.length > limit ? `${shown.join('、')}等${items.length}处` : shown.join('、')
}

function roleOf(day: WuXing, other: WuXing): '比劫' | '印' | '食伤' | '财' | '官杀' {
  if (other === day) return '比劫'
  if (elementGenerates(other, day)) return '印'
  if (elementGenerates(day, other)) return '食伤'
  if (elementControls(day, other)) return '财'
  return '官杀'
}

function controlledElement(day: WuXing): WuXing {
  const elements: WuXing[] = ['木', '火', '土', '金', '水']
  return elements.find((element) => elementControls(day, element)) ?? '土'
}

function monthPhase(day: WuXing, monthZhi: string): { season: string, phase: string } {
  const season = seasonOf(monthZhi)
  const table: Record<string, Record<WuXing, string>> = {
    春: { 木: '旺', 火: '相', 水: '休', 金: '囚', 土: '死' },
    夏: { 火: '旺', 土: '相', 木: '休', 水: '囚', 金: '死' },
    秋: { 金: '旺', 水: '相', 土: '休', 火: '囚', 木: '死' },
    冬: { 水: '旺', 木: '相', 金: '休', 土: '囚', 火: '死' },
  }
  return { season, phase: table[season][day] }
}

function stemRelations(stem: string, pillars: Pillar[], dayStem: string): string[] {
  const god = tenGod(dayStem, stem)
  const notes: string[] = []
  for (const pillar of pillars) {
    if (pillar.gan === stem) {
      notes.push(`与${pillar.label}天干${pillar.gan}伏吟，同是${pillar.ganGod}`)
    } else if (STEM_HE[stem] === pillar.gan) {
      notes.push(`合${pillar.label}${pillar.gan}（${pillar.ganGod}，${pillar.side}），合化${heElement(stem, pillar.gan)}`)
    } else if (STEM_CHONG[stem] === pillar.gan) {
      const extra = pillar.key === 'day' && controls(stem, pillar.gan) ? `，并克日主，十神是${god}` : ''
      notes.push(`冲${pillar.label}${pillar.gan}（${pillar.ganGod}，${pillar.side}）${extra}`)
    } else if (pillar.key === 'day' && controls(stem, pillar.gan)) {
      notes.push(`克日主${pillar.gan}，十神是${god}`)
    } else if (pillar.key === 'day' && controls(pillar.gan, stem)) {
      notes.push(`被日主${pillar.gan}所克，十神是${god}`)
    } else if (pillar.key === 'day' && generates(stem, pillar.gan)) {
      notes.push(`生助日主，十神是${god}`)
    } else if (generates(stem, pillar.gan) && (pillar.ganGod === '正印' || pillar.ganGod === '偏印')) {
      notes.push(`生${pillar.label}${pillar.gan}（${pillar.ganGod}，${pillar.side}）`)
    }
  }
  return notes
}

function branchRelations(branch: string, pillars: Pillar[], dayStem: string, kong: string): string[] {
  const notes: string[] = []
  const lu = LU[dayStem]
  const tomb = TOMB[dayStem]
  for (const pillar of pillars) {
    if (pillar.zhi === branch) {
      notes.push(`与${pillar.label}${pillar.zhi}伏吟`)
      continue
    }
    const rel = branchRelation(branch, pillar.zhi)
    if (!rel) continue
    const empty = kong.includes(pillar.zhi) ? '，这支在日柱旬空里' : ''
    notes.push(`${rel}${pillar.label}${pillar.zhi}（${pillar.side}，本气${pillar.hide[0].god}）${empty}`)
  }
  if (branch === lu) notes.push(`就是日主的禄${lu}`)
  if (branch === tomb) notes.push(`就是日主的墓${tomb}`)
  if (branch !== lu && branchRelation(branch, lu)?.includes('冲')) notes.push(`冲日主的禄${lu}`)
  if (branch !== tomb && branchRelation(branch, tomb)?.includes('冲')) notes.push(`冲开日主的墓${tomb}`)
  for (const group of SANHE) {
    if (!group.branches.includes(branch)) continue
    const others = group.branches.filter((item) => item !== branch && pillars.some((pillar) => pillar.zhi === item))
    if (!others.length) continue
    const withMid = others.includes(group.mid) || branch === group.mid
    if (others.length >= 2) notes.push(`与原局${others.join('、')}合成${group.element}局`)
    else if (withMid) notes.push(`与原局${others.join('、')}半合${group.element}`)
  }
  if (kong.includes(branch)) notes.push(`填实日柱旬空的${branch}`)
  return notes
}

function notableFlows(chart: Chart, luck: LuckPillar): string {
  if (!luck.flows.length) return ''
  const lu = LU[chart.dayMaster]
  const tomb = TOMB[chart.dayMaster]
  const hits: string[] = []
  for (const flow of luck.flows) {
    const branch = flow.ganZhi[1]
    const tags: string[] = []
    for (const pillar of chart.pillars) {
      const rel = branchRelation(branch, pillar.zhi)
      if (!rel) continue
      if (pillar.key === 'day' || rel.includes('冲') || rel.includes('合')) tags.push(`${rel}${pillar.label}${pillar.zhi}`)
    }
    if (branch === lu) tags.push('临禄')
    if (branch === tomb) tags.push('入墓')
    if (chart.dayXunKong.includes(branch)) tags.push('填实旬空')
    if (tags.length) hits.push(`${flow.year}年${flow.ganZhi}（虚岁${flow.age}，${tags.join('、')}）`)
  }
  if (!hits.length) return '这十年的流年没有再单独冲合日支、禄或墓，主要跟着运支走。'
  const shown = hits.slice(0, 6)
  const more = hits.length > 6 ? `另外还有${hits.length - 6}年也有触动。` : ''
  return `这十年里碰得比较明显的流年：${shown.join('；')}。${more}`
}

function luckConclusion(god: string, branchNotes: string[], stemNotes: string[]): string {
  const pieces: string[] = []
  if (branchNotes.some((item) => item.includes('冲日柱'))) {
    pieces.push('运支冲到日支，配偶宫和居住会被这十年带动。宜经营，不是结局。')
  } else if (branchNotes.some((item) => item.includes('冲日主的禄'))) {
    pieces.push('禄被运支冲起，岗位和身体力行的象会比原局更显。')
  } else if (branchNotes.some((item) => item.includes('冲开日主的墓') || item.includes('就是日主的墓'))) {
    pieces.push('墓被这步运碰到，事情偏向收束，或库里的字被翻出来。')
  } else if (stemNotes.some((item) => item.includes('合') && item.includes('日主'))) {
    pieces.push('有干来合日主，这十年的事容易和自己绑在一起。')
  }
  if (branchNotes.some((item) => item.includes('冲') && item.includes('旬空'))) {
    pieces.push('被冲的那支又在旬空里，这十年是把它从空里激起来。')
  }
  const group = GOD_GROUP[god] ?? ''
  if (group === '官杀') pieces.push('运干是官杀，责任和规矩会靠近，宜用原局已有的印或食伤去接。')
  else if (group === '印') pieces.push('运干是印，文书、学习和平台的扶助会靠近。')
  else if (group === '财') pieces.push('运干是财，资源和事务更近。')
  else if (group === '食伤') pieces.push('运干是食伤，表达和技艺有出口，也更耗神。')
  else if (group === '比劫') pieces.push('运干是比劫，同辈和自我会站到前面。')
  return pieces.join('') || '这步运就按上面的合冲去看，起止年份已经写在这十年上。'
}

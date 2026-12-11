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
  const month = chart.pillars[1]
  const works = collectWorks(chart.pillars)
  const genderWord = chart.gender === 'male' ? '乾造' : '坤造'
  const sections: ReadingSection[] = [
    { id: 'binzhu', title: '宾主', paragraphs: binZhu(chart) },
    { id: 'tiyong', title: '体用', paragraphs: tiYong(chart.pillars) },
    {
      id: 'zuogong',
      title: '做功',
      paragraphs: [workVerdict(chart.pillars, works)],
      notes: works,
    },
    { id: 'lu', title: '禄与墓库', paragraphs: luMing(chart.pillars, chart.dayMaster) },
    { id: 'personality', title: '性格', paragraphs: personality(chart.pillars) },
    { id: 'career', title: '事业', paragraphs: career(chart.pillars) },
    { id: 'wealth', title: '财运', paragraphs: wealth(chart.pillars) },
    { id: 'marriage', title: '婚姻', paragraphs: marriage(chart, focus?.luck) },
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
      `虚岁${luck.startAge}至${luck.endAge}（${luck.startYear}–${luck.endYear}）还没起运。这几年没有一步大运来改格局，日子仍贴着月柱${month.gan}${month.zhi}的${month.ganGod}。起运之后才是十年一柱。`,
      notableFlows(chart, luck),
    ].filter(Boolean)
  }
  const stem = luck.ganZhi[0]
  const branch = luck.ganZhi[1]
  const god = tenGod(chart.dayMaster, stem)
  const stemNotes = stemRelations(stem, chart.pillars, chart.dayMaster)
  const branchNotes = branchRelations(branch, chart.pillars, chart.dayMaster, chart.dayXunKong)
  const hiddenHe = luck.pillar.hide.filter((item) => STEM_HE[item.gan] === chart.dayMaster)
  const basis = [
    stemNotes.length ? `运干${stem}：${stemNotes.join('；')}。` : '',
    branchNotes.length ? `运支${branch}：${branchNotes.join('；')}。` : '',
    hiddenHe.length ? `运支还藏${hiddenHe.map((item) => `${item.gan}${item.god}`).join('、')}，与日主${chart.dayMaster}相合，合在藏干里，比天干来合暗一档。` : '',
    notableFlows(chart, luck),
  ].filter(Boolean).join('')
  return [luckVerdict(chart, luck, god, stemNotes, branchNotes), basis]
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
  const basis = [
    stemNotes.length ? `天干：${stemNotes.join('；')}。` : `天干${stem}与原局四干没有合、冲或伏吟。`,
    branchNotes.length ? `地支：${branchNotes.join('；')}。` : `地支${branch}与原局四支没有合、冲、刑、穿。`,
    luckNotes.length ? `相对这步${luck?.ganZhi}运：${luckNotes.join('；')}。` : '',
  ].filter(Boolean).join('')
  return [flowVerdict(flow, god, stemNotes, branchNotes), basis]
}

function binZhu(chart: Chart): string[] {
  const spots = spotsOf(chart.pillars)
  const exposed = (side: '宾' | '主') => spots.filter((spot) => spot.pillar.side === side && isYong(spot.god) && (spot.layer === '天干' || spot.layer === '本气'))
  const guestYong = exposed('宾')
  const hostYong = exposed('主')
  const kong = chart.dayXunKong
  const kongHits = chart.pillars.filter((pillar) => kong.includes(pillar.zhi))
  const guestKind = yongKind(guestYong)
  const hostKind = yongKind(hostYong)
  let verdict = guestYong.length && hostYong.length
    ? `宾主两边都有用，但不是同一件事。宾位${briefSpots(guestYong)}是${yongPlace(guestYong, '宾')}，主位${briefSpots(hostYong)}是${yongPlace(hostYong, '主')}。人从年月取事，在日时收住。`
    : guestYong.length
      ? `用在宾、不在主。${guestKind}在年月（${briefSpots(guestYong)}），自己这一侧要靠合冲去取，不取就只是环境里的${guestKind}。`
      : hostYong.length
        ? `用在主、不在宾。${hostKind}贴在日时（${briefSpots(hostYong)}），年月更像环境，事情落在自己和家里。`
        : '天干和本气都没有财官。用藏得深，这张盘不靠明面的财官做功。'
  verdict += kongHits.length === 1
    ? `旬空${kong}落在${kongHits[0].label}${kongHits[0].zhi}，这一支偏虚，岁运冲起或填实才显。`
    : kongHits.length > 1
      ? `旬空${kong}落在${kongHits.map((pillar) => `${pillar.label}${pillar.zhi}`).join('、')}，这几支偏虚，岁运冲起或填实才显。`
      : `日柱旬空${kong}没有填进四柱，地支是实的。`
  const basis = `四柱是${chart.pillars.map((pillar) => `${pillar.label}${pillar.gan}${pillar.zhi}${pillar.ganGod}`).join('，')}。`
  const lines = [verdict, basis]
  if (chart.yearNote) lines.push(chart.yearNote)
  return lines
}

function tiYong(pillars: Pillar[]): string[] {
  const spots = spotsOf(pillars)
  const day = pillars[2]
  const ti = spots.filter((spot) => spot.layer === '天干' && isTi(spot.god))
  const yong = spots.filter((spot) => spot.layer === '天干' && isYong(spot.god))
  const food = spots.filter((spot) => spot.layer === '天干' && (spot.god === '食神' || spot.god === '伤官'))
  const hiddenYong = spots.filter((spot) => spot.layer !== '天干' && isYong(spot.god))
  const visible = spots.filter((spot) => spot.layer === '天干' || spot.layer === '本气')
  const links = bridges(visible)
  const sit = roleOf(day.ganElement, day.zhiElement)
  const sitLine = sit === '财'
    ? `身坐财，主位的底子是配偶宫里的${day.hide[0].god}`
    : sit === '官杀'
      ? `身坐官杀，主位的底子是规矩和压力`
      : sit === '印'
        ? `身坐印，主位的底子是庇护`
        : sit === '食伤'
          ? `身坐食伤，主位的底子是产出`
          : `身坐比劫，主位的底子是自己和同辈`
  const primary = links.find((line) => line.startsWith('伤官见官'))
    ?? links.find((line) => line.startsWith('杀印') || line.startsWith('官印'))
    ?? links.find((line) => line.startsWith('食伤制杀'))
    ?? links[0]
  const rest = links.filter((line) => line !== primary).map((line) => line.split('：')[0])
  const meaning = !primary
    ? '用神多半藏着，要等岁运引出来'
    : primary.startsWith('伤官见官')
      ? '表达会顶着规矩'
      : primary.startsWith('杀印') || primary.startsWith('官印')
        ? '压力能转成生身，靠山比硬顶有用'
        : primary.startsWith('食伤制杀')
          ? '才干是用来疏导七杀的'
          : primary.startsWith('财克印')
            ? '钱会削靠山'
            : '比劫会来分财'
  const officerStems = yong.filter((spot) => spot.god === '正官' || spot.god === '七杀')
  const transformed = links.some((line) => line.startsWith('杀印') || line.startsWith('官印'))
  let verdict = primary
    ? `体用的主路是${primary.split('：')[0]}。${meaning}。${rest.length ? `旁边还有${rest.join('、')}。` : ''}${sitLine}。`
    : `体用之间没有一条又透又通的桥。${sitLine}。`
  if (officerStems.length && !transformed) {
    verdict = `官杀在${briefSpots(officerStems)}，印不在天干和本气上，化不成官印。${verdict}`
  }
  const visiblePrints = visible.filter((spot) => spot.god === '正印' || spot.god === '偏印')
  const basis = `天干上的体：${listSpots(ti) || '除了日主没有别的'}。天干上的用：${listSpots(yong) || '没有财官透出'}。天干上的食伤：${listSpots(food) || '没有'}。印在天干或本气：${visiblePrints.length ? briefSpots(visiblePrints) : '没有'}。${hiddenYong.length ? `藏着的财官：${listSpots(hiddenYong, 6)}。` : '藏干里也没有财官。'}`
  return [verdict, basis]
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
  const day = pillars[2]
  const kong = day.xunKong
  const found = pillars.filter((pillar) => pillar.zhi === lu)
  const linked = pillars.filter((pillar) => pillar.zhi !== lu && branchRelation(lu, pillar.zhi))
  const tombs = pillars.filter((pillar) => pillar.zhi === tomb)
  const openers = pillars.filter((pillar) => branchRelation(tomb, pillar.zhi)?.includes('冲'))
  const closers = pillars.filter((pillar) => branchRelation(tomb, pillar.zhi)?.includes('合'))
  const store = STORE[tomb] ?? ''
  const sameTomb = ELEMENT_TOMB[controlledElement(day.ganElement)] === tomb
  let verdict = ''
  if (!found.length) {
    verdict = `禄在${lu}，四柱没有这个字，没有一个现成的站桩。人要靠日支${day.zhi}的${day.diShi}${kong.includes(lu) ? `，而且${lu}还在旬空${kong}里，站桩更虚` : ''}。`
  } else {
    const where = found.map((pillar) => `${pillar.label}${pillar.side}`).join('、')
    const moving = linked.length
      ? `这个禄已被${linked.map((pillar) => `${branchRelation(lu, pillar.zhi)}${pillar.label}${pillar.zhi}`).join('、')}拉动，岗位是活的`
      : '禄还没被合冲拉动，位置有，事还静'
    const empty = found.some((pillar) => kong.includes(pillar.zhi)) ? '，又落在旬空里，看着有，填实才实' : ''
    verdict = `禄在${where}的${lu}。${moving}${empty}。`
  }
  if (!tombs.length) {
    verdict += sameTomb
      ? `墓和财库同是${tomb}，原局没有这个字，收成和存钱都要等岁运冲${tomb}才动。`
      : `日主的墓${tomb}不在盘里，${store}库也没摆出来。`
  } else if (openers.length) {
    verdict += `墓${tomb}在${tombs.map((pillar) => pillar.label).join('、')}，被${openers.map((pillar) => `${pillar.label}${pillar.zhi}`).join('、')}冲开，库里的字会出来。`
  } else if (closers.length) {
    verdict += `墓${tomb}在${tombs.map((pillar) => pillar.label).join('、')}，被${closers.map((pillar) => `${pillar.label}${pillar.zhi}`).join('、')}合住，库是关着的。`
  } else {
    verdict += `墓${tomb}在${tombs.map((pillar) => pillar.label).join('、')}，没有冲也没有合，库是静的。`
  }
  const basis = `禄支${lu}${found.length ? `见于${found.map((pillar) => pillar.label).join('、')}` : '不见'}。墓支${tomb}是${store}库，${tombs.length ? `见于${tombs.map((pillar) => pillar.label).join('、')}` : '不见'}。`
  return [verdict, basis]
}

function personality(pillars: Pillar[]): string[] {
  const day = pillars[2]
  const month = pillars[1]
  const phase = monthPhase(day.ganElement, month.zhi)
  const roots = pillars.filter((pillar) => pillar.diShi === '长生' || pillar.diShi === '临官' || pillar.diShi === '帝旺')
  const top = topGroup(pillars)
  const phaseLine: Record<string, string> = {
    旺: '月令就是自己的气，做事有底气，也容易把场面撑满',
    相: '月令来生，人有后劲，适合把事情做长',
    休: '自己的气在歇着，要借印或比劫才稳',
    囚: '月令克着日主，外面的规矩比性情响，人会先适应再坚持',
    死: '不得月令，不能靠声势，脾气收在里面，要靠转化才出得去',
  }
  const rootLine = roots.length
    ? `能靠的根在${roots.map((pillar) => `${pillar.label}${pillar.zhi}（${pillar.diShi}）`).join('、')}`
    : '四柱没有长生、临官、帝旺，根不在明处'
  const earth = BRANCH_ELEMENT[month.zhi] === '土' ? `${month.zhi}月土还有本气，四季的失令和土的本气叠在一起。` : ''
  const verdict = `${day.gan}${day.ganElement}生在${month.zhi}月，${phaseLine[phase.phase]}。${top.verdict}${rootLine}。`
  const basis = `${earth}月支${month.zhi}本气${month.hide[0].gan}为${month.hide[0].god}。${PHASE_GLOSS[phase.phase]}。${top.basis}`
  return [verdict, basis]
}

function career(pillars: Pillar[]): string[] {
  const spots = spotsOf(pillars)
  const day = pillars[2]
  const he = pillars.filter((pillar) => pillar.key !== 'day' && STEM_HE[day.gan] === pillar.gan)
  const officers = spots.filter((spot) => (spot.god === '七杀' || spot.god === '正官') && (spot.layer === '天干' || spot.layer === '本气'))
  const prints = spots.filter((spot) => (spot.god === '正印' || spot.god === '偏印') && spot.layer === '天干')
  const foods = spots.filter((spot) => (spot.god === '食神' || spot.god === '伤官') && spot.layer === '天干')
  const foodQi = spots.filter((spot) => (spot.god === '食神' || spot.god === '伤官') && (spot.layer === '天干' || spot.layer === '本气'))
  const wealth = spots.filter((spot) => (spot.god === '正财' || spot.god === '偏财') && spot.layer === '天干')
  const shang = foods.filter((spot) => spot.god === '伤官')
  const zheng = officers.filter((spot) => spot.god === '正官')
  const lu = LU[day.gan]
  const luPillar = pillars.find((pillar) => pillar.zhi === lu)
  const luHits = luPillar ? pillars.filter((pillar) => pillar !== luPillar && branchRelation(lu, pillar.zhi)) : []
  let verdict = ''
  if (shang.length && zheng.length) {
    verdict = `事业里表达和职位顶着。伤官${shang.map((spot) => `${spot.pillar.label}${spot.gan}`).join('、')}对上正官${zheng.map((spot) => `${spot.pillar.label}${spot.gan}`).join('、')}，适合把标准做成手艺、审核和精加工，不适合只守一个不能顶嘴的位子。`
  } else if (he.length && he.some((pillar) => isYong(pillar.ganGod))) {
    verdict = `日主${day.gan}直接合上${he.map((pillar) => `${pillar.label}${pillar.gan}${pillar.ganGod}`).join('、')}。事业和这个${he.map((pillar) => pillar.ganGod).join('、')}绑在一起，${he.some((pillar) => pillar.side === '宾') ? '接口在外面的平台' : '事情落回日时'}。`
  } else if (prints.length && officers.length && elementGenerates(officers[0].element, prints[0].element)) {
    const name = officers.some((spot) => spot.god === '七杀') ? '杀印' : '官印'
    verdict = `事业走${name}。${briefSpots(officers)}压下来，${prints.map((spot) => `${spot.pillar.label}${spot.gan}`).join('、')}接住再生${day.gan}。适合文书、资格、机构和能护住自己的职务，不靠透干的手艺去闯。`
  } else if (foods.length && wealth.length) {
    verdict = `事业走食伤生财。${foods.map((spot) => `${spot.pillar.label}${spot.gan}${spot.god}`).join('、')}去生${wealth.map((spot) => `${spot.pillar.label}${spot.gan}${spot.god}`).join('、')}，适合把想法做成能换钱的事务和经营，头衔不是主轴。`
  } else if (foodQi.length && officers.some((spot) => spot.god === '七杀')) {
    verdict = `事业靠才干制杀。食伤在${briefSpots(foodQi)}，用来疏导${briefSpots(officers.filter((spot) => spot.god === '七杀'))}，适合技艺、表达和把规矩做成方法。`
  } else if (foods.length) {
    verdict = `官杀不在明处，出路在作品和专业服务。食伤在${foods.map((spot) => `${spot.pillar.label}${spot.gan}`).join('、')}，宜把一件手艺做完。`
  } else if (prints.length) {
    verdict = `印在${prints.map((spot) => `${spot.pillar.label}${spot.gan}`).join('、')}，官杀不透。学习和平台是本钱，职位要等岁运把官杀引出来。`
  } else {
    verdict = `官、印、食伤都不集中。宜把${pillars[1].zhi}月令里做得到的一件事做深。`
  }
  if (luPillar) {
    verdict += luHits.length
      ? `禄${lu}在${luPillar.label}，已被${luHits.map((pillar) => `${branchRelation(lu, pillar.zhi)}${pillar.zhi}`).join('、')}拉动，岗位是动的。`
      : `禄${lu}在${luPillar.label}，还没被合冲拉动。`
  }
  const printQi = spots.filter((spot) => (spot.god === '正印' || spot.god === '偏印') && spot.layer === '本气')
  const printText = prints.length
    ? `透干${prints.map((spot) => `${spot.pillar.label}${spot.gan}`).join('、')}`
    : printQi.length
      ? `不透干，本气在${briefSpots(printQi)}`
      : '天干和本气都没有'
  const basis = `官杀：${officers.length ? briefSpots(officers) : '天干和本气不见'}。印：${printText}。食伤透干：${foods.length ? foods.map((spot) => `${spot.pillar.label}${spot.gan}`).join('、') : '没有'}。`
  return [verdict, basis]
}

function wealth(pillars: Pillar[]): string[] {
  const spots = spotsOf(pillars)
  const day = pillars[2]
  const wealthSpots = spots.filter((spot) => spot.god === '正财' || spot.god === '偏财')
  const exposed = wealthSpots.filter((spot) => spot.layer === '天干')
  const wealthElement = controlledElement(day.ganElement)
  const foods = spots.filter((spot) => (spot.god === '食神' || spot.god === '伤官') && spot.layer === '天干')
  const peers = spots.filter((spot) => (spot.god === '比肩' || spot.god === '劫财') && (spot.layer === '天干' || spot.layer === '本气'))
  const peerStems = peers.filter((spot) => spot.layer === '天干')
  let verdict = ''
  if (!wealthSpots.length) {
    verdict = `盘里没有财星。${day.gan}的财是${wealthElement}，钱不从现成的财字里长，要从食伤或职位里转出来。`
  } else if (!exposed.length && roleOf(day.ganElement, day.zhiElement) === '财') {
    verdict = `钱不从天干进来，坐在自己脚下。日支${day.zhi}本气${day.hide[0].gan}就是${day.hide[0].god}，钱和配偶宫是同一个字。`
  } else if (exposed.length && exposed.every((spot) => spot.pillar.side === '宾')) {
    verdict = `财透在宾位${exposed.map((spot) => `${spot.pillar.label}${spot.gan}${spot.god}`).join('、')}。钱在环境和平台里，要主位去合、去克，才进自己口袋。`
  } else if (exposed.length) {
    verdict = `财透在${exposed.map((spot) => `${spot.pillar.label}${spot.gan}${spot.god}`).join('、')}，钱有明路，落在${exposed.map((spot) => spot.pillar.side).join('、')}。`
  } else if (wealthSpots.length) {
    verdict = `财不透干，落在${briefSpots(wealthSpots)}。钱在地支里，要合冲才取得到。`
  }
  if (foods.length && exposed.length) {
    verdict += `${foods.map((spot) => `${spot.pillar.label}${spot.gan}${spot.god}`).join('、')}来生这笔财，钱是做出来的。`
  }
  for (const group of SANHE) {
    if (group.element !== wealthElement) continue
    const hit = group.branches.filter((branch) => pillars.some((pillar) => pillar.zhi === branch))
    if (hit.length < 2 || (hit.length < 3 && !hit.includes(group.mid))) continue
    const where = hit.map((branch) => `${pillars.filter((pillar) => pillar.zhi === branch).map((pillar) => pillar.label).join('')}${branch}`)
    verdict += `${where.join('、')}${hit.length === 3 ? '三合' : '半合'}成${group.element}，财被地支聚到这些柱上。`
  }
  const tomb = ELEMENT_TOMB[wealthElement]
  if (tomb) {
    const tombs = pillars.filter((pillar) => pillar.zhi === tomb)
    const open = pillars.filter((pillar) => branchRelation(tomb, pillar.zhi)?.includes('冲'))
    verdict += tombs.length
      ? `财库${tomb}在${tombs.map((pillar) => pillar.label).join('、')}${open.length ? `，被${open.map((pillar) => pillar.zhi).join('')}冲开，库里的钱会动` : '，没有冲来开库，宜等岁运'}。`
      : `财库${tomb}不在四柱，没有一个合好的库可囤，宜流转。`
  }
  if (peerStems.length && wealthSpots.length) {
    verdict += `比劫透在${peerStems.map((spot) => `${spot.pillar.label}${spot.gan}`).join('、')}，明面会来分利，账要先写清。`
  } else if (peers.length && wealthSpots.length && !peerStems.length) {
    verdict += `比劫不透干，只藏在${peers.map((spot) => `${spot.pillar.label}${spot.pillar.zhi}`).join('、')}，夺财在暗处，不在明面。`
  }
  const basis = wealthSpots.length
    ? `财的落点：${listSpots(wealthSpots, 5)}。`
    : `正财偏财都不出现，财的五行是${wealthElement}。`
  return [verdict, basis]
}

function marriage(chart: Chart, luck?: LuckPillar): string[] {
  const day = chart.pillars[2]
  const male = chart.gender === 'male'
  const spouseGods = male ? ['正财', '偏财'] : ['正官', '七杀']
  const spouseName = male ? '妻星' : '夫星'
  const found = spotsOf(chart.pillars).filter((spot) => spouseGods.includes(spot.god))
  const exposed = found.filter((spot) => spot.layer === '天干')
  const hidden = found.filter((spot) => spot.layer !== '天干')
  const onPalace = spouseGods.includes(day.hide[0].god)
  const rels = chart.pillars.flatMap((pillar) => {
    if (pillar.key === 'day') return []
    const rel = branchRelation(day.zhi, pillar.zhi)
    return rel ? [{ pillar, rel }] : []
  })
  const he = rels.filter((item) => item.rel.includes('合'))
  const chong = rels.filter((item) => item.rel.includes('冲'))
  const chuan = rels.filter((item) => item.rel.includes('穿'))
  const elsewhere = hidden.filter((spot) => !(spot.pillar.key === 'day' && spot.layer === '本气'))
  let verdict = ''
  if (!found.length) {
    verdict += `${spouseName}四柱不显，天干和藏干里都没有。婚姻主要看日支${day.zhi}，以及岁运来冲来合。`
  } else if (onPalace && exposed.length) {
    verdict += `${spouseName}透在${exposed.map((spot) => `${spot.pillar.label}${spot.gan}`).join('、')}，又坐在日支${day.zhi}，关系不容易只守一处。`
  } else if (onPalace) {
    verdict += `${spouseName}不在天干上，坐在配偶宫${day.zhi}里。${male ? '婚姻和财是同一个字' : '夫星和配偶宫是同一个字'}。`
    if (elsewhere.length) verdict += `另外还藏在${briefSpots(elsewhere)}。`
  } else if (exposed.length) {
    verdict += `${spouseName}透在${exposed.map((spot) => `${spot.pillar.label}${spot.gan}`).join('、')}，人在${[...new Set(exposed.map((spot) => spot.pillar.side))].join('、')}，不坐在日支脚下。`
    if (hidden.length) verdict += `藏干里还有${briefSpots(hidden)}。`
  } else {
    verdict += `${spouseName}不透干，藏在${briefSpots(hidden)}。日支${day.zhi}仍是配偶宫，本气是${day.hide[0].god}。`
  }
  if (he.length && !chong.length) {
    verdict += `${he.map((item) => `${item.pillar.label}${item.pillar.zhi}`).join('、')}来合日支，合比冲显，牵绊重于散。${he.some((item) => item.pillar.side === '主') ? '绑在主位，和子女、归宿缠在一起。' : '宾位的字来牵婚姻。'}`
  } else if (chong.length && !he.length) {
    verdict += `${chong.map((item) => `${item.pillar.label}${item.pillar.zhi}`).join('、')}冲开配偶宫，居住和关系里容易有挪动。`
  } else if (he.length && chong.length) {
    verdict += `日支一边被${he.map((item) => item.pillar.zhi).join('')}合住，一边被${chong.map((item) => item.pillar.zhi).join('')}冲开，绑和动同时在。`
  } else if (!rels.length) {
    verdict += `日支${day.zhi}与年月时没有合冲刑穿，配偶宫原局是静的，要等岁运来冲才动。`
  }
  if (chuan.length) verdict += `${chuan.map((item) => `${item.pillar.label}${item.pillar.zhi}`).join('、')}穿着日支，暗里有摩擦。`
  if (luck?.ganZhi) {
    const rel = branchRelation(luck.ganZhi[1], day.zhi)
    const years = luck.flows.filter((flow) => branchRelation(flow.ganZhi[1], day.zhi)).slice(0, 3)
    if (rel) {
      verdict += `眼下${luck.ganZhi}运${rel}日支，这十年配偶宫被运支引动${years.length ? `，${years.map((flow) => `${flow.year}年${flow.ganZhi}`).join('、')}尤其贴着这个宫` : ''}。`
    } else if (years.length) {
      verdict += `眼下${luck.ganZhi}运的地支不直接作用日支，但这十年里${years.map((flow) => `${flow.year}年${flow.ganZhi}`).join('、')}会碰到配偶宫。`
    } else {
      verdict += `眼下${luck.ganZhi}运不冲不合日支，这十年婚姻宫不是被运支直接打开的。`
    }
  }
  const basis = found.length
    ? `${spouseName}在${listSpots(found, 4)}。日支${day.zhi}本气${day.hide[0].gan}${day.hide[0].god}，十二长生为${day.diShi === '死' ? '「死」（长生表上的气势，不是寿数）' : day.diShi}。`
    : `日支${day.zhi}本气${day.hide[0].gan}${day.hide[0].god}，十二长生为${day.diShi === '死' ? '「死」（长生表上的气势，不是寿数）' : day.diShi}。`
  return [verdict, basis]
}

function kin(chart: Chart): string[] {
  const male = chart.gender === 'male'
  const spots = spotsOf(chart.pillars)
  const hour = chart.pillars[3]
  const month = chart.pillars[1]
  const mother = spots.filter((spot) => spot.god === '正印')
  const father = spots.filter((spot) => spot.god === '偏财')
  const sibling = spots.filter((spot) => spot.god === '比肩' || spot.god === '劫财')
  const childGods = male ? ['正官', '七杀'] : ['食神', '伤官']
  const child = spots.filter((spot) => childGods.includes(spot.god))
  const motherStem = mother.filter((spot) => spot.layer === '天干')
  const fatherStem = father.filter((spot) => spot.layer === '天干')
  const childStem = child.filter((spot) => spot.layer === '天干')
  const verdict = [
    motherStem.length
      ? `母亲这一层是显的。正印透在${motherStem.map((spot) => spot.pillar.label).join('、')}，靠山和养育写在明处。`
      : mother.length
        ? '母星正印只藏不透，母亲的象有，但不站到天干上。'
        : spots.some((spot) => spot.god === '偏印' && spot.layer === '天干')
          ? `正印不出现。偏印透在${spots.filter((spot) => spot.god === '偏印' && spot.layer === '天干').map((spot) => `${spot.pillar.label}${spot.gan}`).join('、')}，靠山是偏印，不是正印所代表的母亲。`
          : `正印不出现，母亲这一层改看月柱${month.gan}${month.zhi}这个门户。`,
    fatherStem.length
      ? `父星偏财透在${fatherStem.map((spot) => `${spot.pillar.label}${spot.gan}`).join('、')}，父亲或外部的财比母亲更靠前。`
      : father.length
        ? `父星偏财不透，藏在${father.slice(0, 2).map((spot) => `${spot.pillar.label}${spot.pillar.zhi}`).join('、')}，父亲的象偏暗，容易跟藏它的那一宫搅在一起。`
        : '偏财不出现，父亲这一层不靠财星，改看年柱。',
    sibling.some((spot) => spot.layer === '天干')
      ? '比劫透干，兄弟同辈会来分事、分财。'
      : sibling.length
        ? '兄弟只藏不透，同辈不在明面上争。'
        : '比劫不出现，同辈的星不在盘里。',
    childStem.length
      ? `${male ? '子女看的官杀' : '子女看的食伤'}透在${childStem.map((spot) => spot.pillar.label).join('、')}，子女的象先出现在那一柱。时柱${hour.gan}${hour.zhi}本身是${hour.ganGod}。`
      : `子女星不在天干。时柱${hour.gan}${hour.zhi}以${hour.ganGod}看子女宫，子女的事更看这个宫。`,
  ].join('')
  return [
    verdict,
    starLine(spots, '母星正印', ['正印']),
    starLine(spots, '父星偏财', ['偏财']),
    starLine(spots, '兄弟比劫', ['比肩', '劫财']),
    starLine(spots, male ? '子女官杀' : '子女食伤', childGods),
    `配偶宫是日支${chart.pillars[2].zhi}。${male ? '妻星看财' : '夫星看官杀'}，配偶的断语在婚姻一节。`,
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
  const missing = [...counts].filter(([, count]) => count === 0).map(([element]) => element)
  const heavy = [...counts].filter(([, count]) => count >= 5).map(([element]) => element)
  const day = pillars[2]
  const hits = pillars.filter((pillar) => {
    if (pillar.key === 'day') return false
    const rel = branchRelation(day.zhi, pillar.zhi)
    return Boolean(rel?.includes('冲') || rel?.includes('刑'))
  })
  const phase = monthPhase(day.ganElement, pillars[1].zhi)
  let verdict = phase.phase === '死' || phase.phase === '囚'
    ? `${day.gan}${day.ganElement}在${pillars[1].zhi}月不得令，气势上宜收着用，别跟月令耗。`
    : phase.phase === '旺'
      ? `${day.ganElement}当令，精力偏旺，宜有出口，别只往一处堆。`
      : `${day.gan}${day.ganElement}在${pillars[1].zhi}月处「${phase.phase}」，作息跟着这个气势走。`
  verdict += hits.length
    ? `${hits.map((pillar) => {
      const rel = branchRelation(day.zhi, pillar.zhi) ?? ''
      const kind = rel.includes('冲') ? '冲' : rel.includes('穿') && rel.includes('刑') ? '穿兼刑' : rel.includes('穿') ? '穿' : '刑'
      return `${pillar.label}${pillar.zhi}${kind}到日支${day.zhi}`
    }).join('、')}。居住和作息容易跟着紧，宜把作息放稳。`
    : `日支${day.zhi}没有被冲，也没有被刑。`
  if (missing.length) verdict += `八字不见${missing.join('、')}，旧说会在${missing.map(elementHint).join('；')}上留神。`
  if (heavy.length) verdict += `${heavy.join('、')}偏多，劳逸不宜总堆在这一头。`
  return [
    verdict,
    `八个字：${census}。`,
    '这是传统五行的比喻，不能用来判断疾病，也不谈寿数。身体不适请看医生。',
  ]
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
    case '木': return '筋脉、眼睛和情志'
    case '火': return '睡眠和心神'
    case '土': return '饮食和脾胃'
    case '金': return '呼吸和皮肤'
    case '水': return '肾与寒凉'
  }
}

function topGroup(pillars: Pillar[]): { verdict: string, basis: string } {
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
  if (!topSpots.length) return { verdict: '十神不集中，性情没有一条特别响的线。', basis: '天干和本气上十神分散。' }
  return {
    verdict: `${GROUP_TRAIT[top].replace(/。$/, '')}，就近${briefSpots(topSpots)}。`,
    basis: `天干和本气里${top}最多：${listSpots(topSpots)}。`,
  }
}

function briefSpots(items: Spot[], limit = 3): string {
  const shown = items.slice(0, limit).map((spot) => spot.layer === '天干'
    ? `${spot.pillar.label}${spot.gan}${spot.god}`
    : `${spot.pillar.label}${spot.pillar.zhi}${spot.god}`)
  return items.length > limit ? `${shown.join('、')}等` : shown.join('、')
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
    const taking = isYong(heTargets[0].ganGod)
      ? `合上的是${[...new Set(heTargets.map((pillar) => pillar.ganGod))].join('、')}，日干直接去取用。`
      : '合上的是印比，帮助被绑到日主身上。'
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

function luckVerdict(chart: Chart, luck: LuckPillar, god: string, stemNotes: string[], branchNotes: string[]): string {
  const group = GOD_GROUP[god] ?? ''
  const bits: string[] = []
  const chongDay = stemNotes.some((item) => item.includes('冲') && item.includes('日主'))
  const feedsPrint = stemNotes.some((item) => item.includes('正印') || item.includes('偏印'))
  const chongPrint = stemNotes.some((item) => item.includes('冲') && item.includes('印'))
  if (group === '官杀' && chongDay && feedsPrint) {
    bits.push(`这十年${god}贴身来克，同时去生印。压力比原局更近，接法仍是印，宜收成学习和职务，不宜跟杀硬顶`)
  } else if (group === '官杀' && chongDay) {
    bits.push(`这十年${god}冲克日主。责任和规矩压到身上，宜用原局的印或食伤接`)
  } else if (group === '财' && chongPrint) {
    bits.push('这十年财来冲印。钱和事务会挤掉文书和靠山，宜把账目和职务分开')
  } else if (group === '财') {
    bits.push('这十年财当值，资源和事务靠近，宜量入为出')
  } else if (group === '印') {
    bits.push('这十年印当值，文书、学习和平台会来扶，也要分清扶助和依赖')
  } else if (group === '食伤') {
    bits.push('这十年食伤当值，表达和技艺有出口，也更耗神，宜给一件事定完成的期限')
  } else if (group === '比劫') {
    bits.push('这十年比劫当值，同辈和自我站到前面，有财时要防分利')
  }
  const echo = stemNotes.find((item) => item.includes('伏吟'))
  const echoed = echo?.match(/与(.+?)伏吟/)?.[1]
  if (echoed) bits.push(`运干与${echoed}伏吟，这一步把同一个字再加重`)
  const lead = [...branchNotes].sort((a, b) => branchRank(b) - branchRank(a))[0]
  if (lead) bits.push(branchSentence(luck.ganZhi[1], lead, '这十年').replace(/^地支/, '运支'))
  if (branchNotes.some((item) => item.includes('墓')) && !(lead ?? '').includes('墓')) {
    bits.push('这一步也碰到日主的墓，事情往收束走')
  }
  if (branchNotes.some((item) => item.includes('冲日主的禄')) && !(lead ?? '').includes('禄')) {
    bits.push('禄也被运支冲到，岗位比原局更显')
  }
  const dayYears = luck.flows.filter((flow) => branchRelation(flow.ganZhi[1], chart.pillars[2].zhi)).slice(0, 3)
  if (dayYears.length) bits.push(`配偶宫要盯${dayYears.map((flow) => `${flow.year}年${flow.ganZhi}`).join('、')}`)
  const body = bits.length ? `${bits.join('。')}。` : '这步运按上面的合冲来用。'
  return `${luck.ganZhi}运，虚岁${luck.startAge}–${luck.endAge}，公历${luck.startYear}–${luck.endYear}。${body}`
}

function flowVerdict(flow: FlowYear, god: string, stemNotes: string[], branchNotes: string[]): string {
  const stem = flow.ganZhi[0]
  const branch = flow.ganZhi[1]
  const named = stemNotes.map(plain).filter((item) => item.includes('柱') || item.includes('日主')).slice(0, 3)
  const stemLine = named.length
    ? `天干${stem}是${god}，${named.join('，')}`
    : `天干${stem}是${god}，跟四柱天干没有合、冲`
  const branchNote = [...branchNotes].sort((a, b) => branchRank(b) - branchRank(a))[0]
  const branchLine = branchNote ? branchSentence(branch, branchNote, '这一年') : `地支${branch}与原局四支没有合、冲、刑、穿`
  return `${flow.year}年${flow.ganZhi}，虚岁${flow.age}。${stemLine}。${branchLine}。`
}

function withoutKongLabel(note: string): string {
  return note.replace(/日柱旬空/g, '')
}

function branchRank(note: string): number {
  const text = withoutKongLabel(note)
  if (/冲日柱/.test(text)) return 100
  if (/[刑穿]日柱/.test(text)) return 90
  if (/合日柱/.test(text)) return 80
  if (note.includes('禄')) return 70
  if (note.includes('墓')) return 60
  if (note.includes('旬空') || note.includes('填实')) return 50
  if (note.includes('冲')) return 40
  if (note.includes('伏吟')) return 30
  if (note.includes('合')) return 20
  return 10
}

function branchSentence(branch: string, note: string, span: '这一年' | '这十年'): string {
  const text = withoutKongLabel(note)
  const clean = plain(note).replace(/^六合兼刑/, '合兼刑').replace(/^六冲兼刑/, '冲兼刑').replace(/^相穿兼刑/, '穿兼刑').replace(/^六冲/, '冲').replace(/^六合/, '合').replace(/^相穿/, '穿').replace(/^相刑/, '刑')
  if (/冲日柱/.test(text)) return `地支${branch}${clean}，配偶宫被冲开，居住和关系${span}会动`
  if (/[刑穿]日柱/.test(text)) return `地支${branch}${clean}，配偶宫被刑穿，婚姻宫${span}有磨`
  if (/合日柱/.test(text)) return `地支${branch}${clean}，配偶宫被合住`
  if (note.includes('禄')) return `地支${branch}冲到禄，岗位被引动`
  if (note.includes('墓')) return `地支${branch}${note.includes('冲') ? '冲开墓' : '入墓'}，事情往收束走`
  if (note.includes('旬空') && note.includes('冲')) return `地支${branch}冲开旬空里的字，原来偏虚的字被激起来`
  if (note.includes('填实') || note.includes('旬空')) return `地支${branch}填实旬空，原来偏虚的字会显出来`
  return `地支${branch}${clean}`
}

function workVerdict(pillars: Pillar[], works: WorkItem[]): string {
  const day = pillars[2]
  const halves = works.filter((item) => item.title.startsWith('半合') || item.title.startsWith('三合'))
  const cross = works.filter((item) => item.text.includes('跨着宾主') && !halves.includes(item))
  const home = works.filter((item) => item.text.includes('留在主位'))
  const kill = pillars.find((pillar) => pillar.key !== 'day' && controls(pillar.gan, day.gan) && isYong(pillar.ganGod))
  const he = pillars.filter((pillar) => pillar.key !== 'day' && STEM_HE[day.gan] === pillar.gan)
  const bits: string[] = []
  const named = works.slice(0, 3).map((item) => item.title).join('、')
  if (halves.length) {
    const crosses = halves.some((item) => item.text.includes('跨着宾主'))
    bits.push(`${halves.map((item) => item.title).join('、')}把字聚成局${crosses ? '，跨宾主的那些已经把外面的事牵到日时' : ''}`)
  }
  if (cross.length) bits.push(`${cross.map((item) => item.title).slice(0, 2).join('、')}也跨着宾主`)
  if (home.length) bits.push(`留在主位的是${home.map((item) => item.title).slice(0, 2).join('、')}，配偶宫和归宿自己先绑住`)
  if (he.length) bits.push(`日主${day.gan}还去合${he.map((pillar) => `${pillar.label}${pillar.gan}${pillar.ganGod}`).join('、')}，取用是直接绑上的`)
  if (kill && !he.some((pillar) => pillar === kill)) bits.push(`${kill.label}${kill.gan}${kill.ganGod}克到日主，这股压力要印或食伤来接`)
  if (!bits.length && !named) {
    return `${pillars.map((pillar) => `${pillar.gan}${pillar.zhi}`).join('、')}之间没有合冲可做功。主和宾没接上，宜守月令里已有的事，不要等一条现成的通道。`
  }
  return `这张盘先看${named || '原局的作用'}。${bits.join('。')}。`
}

function yongKind(spots: Spot[]): string {
  const wealth = spots.some((spot) => spot.god.includes('财'))
  const officer = spots.some((spot) => spot.god === '七杀' || spot.god === '正官')
  if (wealth && officer) return '财官'
  if (wealth) return '财'
  if (officer) return '官杀'
  return '用'
}

function yongPlace(spots: Spot[], side: '宾' | '主'): string {
  const wealth = spots.some((spot) => spot.god.includes('财'))
  const officer = spots.some((spot) => spot.god === '七杀' || spot.god === '正官')
  if (side === '宾') {
    if (wealth && officer) return '外面的财和压力'
    if (officer) return '外面的规矩和压力'
    return '外面的资源和平台'
  }
  if (wealth && officer) return '自己脚下的财和责任'
  if (officer) return '自己身边的责任'
  return '自己脚下要守的财'
}

function plain(note: string): string {
  return note.replace(/（[^）]*）/g, '').split('，')[0]
}

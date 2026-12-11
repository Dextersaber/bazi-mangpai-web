import { Lunar, LunarYear, Solar } from 'lunar-javascript'
import { formatClock, formatSignedMinutes } from './format'
import {
  BRANCH_ELEMENT,
  STEM_ELEMENT,
  animalOf,
  diShi,
  hiddenStems,
  isYangStem,
  mingGong,
  monthName,
  naYin,
  shenGong,
  shichenOfHour,
  taiYuan,
  tenGod,
  xunKong,
} from './ganzhi'
import { addMinutes, beijingClockToUtcMs, equationOfTimeMinutes, trueSolarOffsetMinutes } from './solarTime'
import type { Chart, ChartOptions, Clock, DayBoundary, Gender, LunarInput, LuckPillar, Pillar, SolarTermMark } from './types'

export class ChartError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ChartError'
  }
}

export function leapMonthOf(year: number): number {
  if (!Number.isInteger(year)) return 0
  return LunarYear.fromYear(year).getLeapMonth() as number
}

export function chartFromLunar(input: LunarInput): Chart {
  validateLunar(input)
  const monthArg = input.leap ? -input.month : input.month
  let lunar: any
  try {
    lunar = Lunar.fromYmdHms(input.year, monthArg, input.day, input.hour, input.minute, 0)
  } catch (error) {
    throw new ChartError(translateLunarError(error))
  }
  const solar = lunar.getSolar()
  const clock = parseClock(solar.toYmdHms() as string)
  return chartFromBeijingClock(clock, input)
}

export function chartFromBeijingClock(clock: Clock, options: ChartOptions): Chart {
  if (!Number.isFinite(options.longitude) || options.longitude < -180 || options.longitude > 180) {
    throw new ChartError('经度要在 −180 到 180 之间，东经为正。')
  }
  const boundary = options.boundary
  const beijingPack = loadEight(clock, boundary)
  const useTrueSolar = options.trueSolar !== false
  const utc = beijingClockToUtcMs(clock)
  const longitudeMinutes = 4 * (options.longitude - 120)
  const equationMinutes = useTrueSolar ? equationOfTimeMinutes(utc) : 0
  const offset = useTrueSolar ? trueSolarOffsetMinutes(utc, options.longitude) : 0
  const trueSolar = useTrueSolar ? addMinutes(clock, offset) : { ...clock }
  const truePack = loadEight(trueSolar, boundary)

  const dayStem = truePack.eight.getDayGan() as string
  const yearStem = beijingPack.eight.getYearGan() as string
  const yearBranch = beijingPack.eight.getYearZhi() as string
  const monthStem = beijingPack.eight.getMonthGan() as string
  const monthBranch = beijingPack.eight.getMonthZhi() as string
  const timeBranch = truePack.eight.getTimeZhi() as string

  const pillars: [Pillar, Pillar, Pillar, Pillar] = [
    makePillar(beijingPack.eight, 'Year', 'year', '年柱', '宾', dayStem),
    makePillar(beijingPack.eight, 'Month', 'month', '月柱', '宾', dayStem),
    makePillar(truePack.eight, 'Day', 'day', '日柱', '主', dayStem),
    makePillar(truePack.eight, 'Time', 'hour', '时柱', '主', dayStem),
  ]

  const genderCode = options.gender === 'male' ? 1 : 0
  const yun = beijingPack.eight.getYun(genderCode, 2)
  const forward = Boolean(yun.isForward())
  const expectForward = (isYangStem(yearStem) && options.gender === 'male') || (!isYangStem(yearStem) && options.gender === 'female')
  if (forward !== expectForward) {
    throw new Error('大运顺逆与年干阴阳、性别的规则不一致')
  }

  const luck = readLuck(yun.getDaYun(), dayStem)
  const prevJie = readTerm(beijingPack.lunar.getPrevJie?.())
  const nextJie = readTerm(beijingPack.lunar.getNextJie?.())
  const lunarYearGanzhi = beijingPack.lunar.getYearInGanZhi() as string
  const baziYear = pillars[0].gan + pillars[0].zhi
  const yearNote = lunarYearGanzhi === baziYear
    ? null
    : `农历年份干支是${lunarYearGanzhi}（正月初一换岁，生肖${beijingPack.lunar.getYearShengXiao()}），八字年柱是${baziYear}（立春换岁，生肖${animalOf(yearBranch)}）。盘面生肖按立春。`

  const full = [
    truePack.eight.getYear(),
    truePack.eight.getMonth(),
    truePack.eight.getDay(),
    truePack.eight.getTime(),
  ].join(' ')
  const shown = pillars.map((pillar) => pillar.gan + pillar.zhi).join(' ')
  const pillarsDiffer = full !== shown
  const differNote = pillarsDiffer
    ? `若年柱、月柱也改按真太阳时计算，四柱是${full}。本盘年、月仍按出生瞬间与节气时刻比较，只有日柱、时柱用真太阳时。靠近立春或节气时，两种算法会不一样。`
    : null

  const startYears = yun.getStartYear() as number
  const startMonths = yun.getStartMonth() as number
  const startDays = yun.getStartDay() as number
  const startHours = yun.getStartHour() as number
  const startAt = parseClock(yun.getStartSolar().toYmdHms() as string)

  return {
    gender: options.gender,
    boundary,
    placeName: options.placeName,
    longitude: options.longitude,
    inputNote: options.inputNote ?? '',
    lunarLabel: `农历${beijingPack.lunar.getYear()}年${beijingPack.lunar.getMonthInChinese()}月${beijingPack.lunar.getDayInChinese()}`,
    lunarYearGanzhi,
    lunarShengXiao: beijingPack.lunar.getYearShengXiao() as string,
    shengXiao: animalOf(yearBranch),
    yearNote,
    beijing: clock,
    trueSolar,
    shichenBeijing: shichenOfHour(clock.hour),
    shichenTrue: shichenOfHour(trueSolar.hour),
    longitudeMinutes,
    equationMinutes,
    appliedMinutes: Math.round(offset),
    pillars,
    dayMaster: dayStem,
    dayMasterElement: STEM_ELEMENT[dayStem],
    forward,
    directionText: directionText(yearStem, options.gender, forward),
    startYears,
    startMonths,
    startDays,
    startHours,
    startAt,
    startText: `${formatSpan(startYears, startMonths, startDays, startHours)}起运，公历${formatClock(startAt)}。${directionText(yearStem, options.gender, forward)}，从月柱${monthStem}${monthBranch}起${forward ? '顺' : '逆'}行。`,
    luck,
    prevJie,
    nextJie,
    solarTermText: solarTermText(pillars[1].zhi, prevJie, nextJie),
    taiYuan: taiYuan(monthStem, monthBranch),
    mingGong: mingGong(yearStem, monthBranch, timeBranch),
    shenGong: shenGong(yearStem, monthBranch, timeBranch),
    dayXunKong: pillars[2].xunKong,
    fullTrueSolar: full,
    pillarsDiffer,
    differNote,
    conventionText: conventionText(boundary),
  }
}

/**
 * 参考年落在某一步大运里，就选那一步（在世的人看到的是当下这十年）。
 * 参考年已经走出排出的十年，或还没进入，改选第一步真正的大运。
 * 历史命盘若按「超出末运就钳在最后一运」，盘面会停在末运上，例如一八九三年的盘在二〇二六年会显示一九八〇年代那一步。
 */
export function pickLuckIndex(luck: LuckPillar[], year: number): number {
  const hit = luck.findIndex((item) => year >= item.startYear && year <= item.endYear)
  if (hit >= 0) return hit
  const first = luck.findIndex((item) => item.ganZhi)
  return first >= 0 ? first : 0
}

function validateLunar(input: LunarInput): void {
  if (!Number.isInteger(input.year) || input.year < 1600 || input.year > 2100) {
    throw new ChartError('农历年份请填 1600 到 2100。')
  }
  if (!Number.isInteger(input.month) || input.month < 1 || input.month > 12) {
    throw new ChartError('农历月份请选正月到十二月。')
  }
  if (!Number.isInteger(input.day) || input.day < 1 || input.day > 30) {
    throw new ChartError('农历日要在初一到三十之间。')
  }
  if (!Number.isInteger(input.hour) || input.hour < 0 || input.hour > 23 || !Number.isInteger(input.minute) || input.minute < 0 || input.minute > 59) {
    throw new ChartError('时间要是 0–23 时、0–59 分。')
  }
  const leap = leapMonthOf(input.year)
  if (input.leap && leap !== input.month) {
    throw new ChartError(leap
      ? `${input.year}年的闰月是${monthName(leap)}，不能把${monthName(input.month)}当作闰月。`
      : `${input.year}年没有闰月。`)
  }
}

function translateLunarError(error: unknown): string {
  const message = error instanceof Error ? error.message : ''
  if (message.includes('days')) return '这个农历月没有这一天。大月三十天，小月二十九天。'
  if (message.includes('month')) return '农历月份无法换算。若勾了闰月，请确认该年确有这个闰月。'
  return '无法换算这个农历日期，请检查年月日。'
}

function loadEight(clock: Clock, boundary: DayBoundary) {
  const solar = Solar.fromYmdHms(clock.year, clock.month, clock.day, clock.hour, clock.minute, clock.second || 0)
  const lunar = solar.getLunar()
  const eight = lunar.getEightChar()
  eight.setSect(boundary === 'late-zi' ? 1 : 2)
  return { solar, lunar, eight }
}

function makePillar(eight: any, which: 'Year' | 'Month' | 'Day' | 'Time', key: Pillar['key'], label: string, side: Pillar['side'], dayStem: string): Pillar {
  const gan = eight[`get${which}Gan`]() as string
  const zhi = eight[`get${which}Zhi`]() as string
  return finishPillar(gan, zhi, key, label, side, dayStem)
}

function finishPillar(gan: string, zhi: string, key: Pillar['key'], label: string, side: Pillar['side'], dayStem: string): Pillar {
  return {
    key,
    label,
    side,
    gan,
    zhi,
    ganGod: key === 'day' ? '日主' : tenGod(dayStem, gan),
    ganElement: STEM_ELEMENT[gan],
    zhiElement: BRANCH_ELEMENT[zhi],
    hide: hiddenStems(zhi).map((stem) => ({
      gan: stem,
      god: tenGod(dayStem, stem),
      element: STEM_ELEMENT[stem],
    })),
    naYin: naYin(gan, zhi),
    diShi: diShi(dayStem, zhi),
    xunKong: xunKong(gan, zhi),
  }
}

function readLuck(list: any[], dayStem: string): LuckPillar[] {
  return list.map((item) => {
    const ganZhi = String(item.getGanZhi() ?? '').trim()
    const flows = (item.getLiuNian() as any[]).map((flow) => ({
      year: flow.getYear() as number,
      age: flow.getAge() as number,
      ganZhi: flow.getGanZhi() as string,
    }))
    return {
      index: item.getIndex() as number,
      ganZhi,
      startYear: item.getStartYear() as number,
      endYear: item.getEndYear() as number,
      startAge: item.getStartAge() as number,
      endAge: item.getEndAge() as number,
      flows,
      pillar: ganZhi ? finishPillar(ganZhi[0], ganZhi[1], 'luck', '大运', '运', dayStem) : null,
    }
  })
}

function readTerm(term: any): SolarTermMark | null {
  if (!term || typeof term.getName !== 'function' || typeof term.getSolar !== 'function') return null
  return { name: term.getName() as string, at: parseClock(term.getSolar().toYmdHms() as string) }
}

function solarTermText(monthBranch: string, prev: SolarTermMark | null, next: SolarTermMark | null): string {
  if (!prev || !next) return `月柱地支为${monthBranch}。月柱以节换月，不以农历初一换月；年柱以立春换年。`
  return `月柱以节换月，不以农历初一换月。出生在「${prev.name}」（${formatClock(prev.at)}）之后、「${next.name}」（${formatClock(next.at)}）之前，所以月支取${monthBranch}。年柱以立春换年。`
}

function directionText(yearStem: string, gender: Gender, forward: boolean): string {
  const year = isYangStem(yearStem) ? '阳年' : '阴年'
  const person = gender === 'male' ? '男' : '女'
  return `${year}${person}${forward ? '顺排' : '逆排'}`
}

function formatSpan(years: number, months: number, days: number, hours: number): string {
  const parts = [`${years}年`, `${months}个月`, `${days}天`]
  if (hours) parts.push(`${hours}小时`)
  return `出生后${parts.join('')}`
}

function conventionText(boundary: DayBoundary): string {
  if (boundary === 'late-zi') {
    return '日界用「晚子换日」：23:00 起，日柱算次日，时柱也按次日的日干起子时。传统以子时为一天的开始。'
  }
  return '日界用「零点换日」：23:00–23:59 日柱仍属当日，时柱仍按次日的日干起子时。两种算法的差别只在日柱。'
}

export function parseClock(value: string): Clock {
  const [date, time] = value.trim().split(/\s+/)
  const [year, month, day] = date.split('-').map(Number)
  const [hour, minute, second] = time.split(':').map(Number)
  return { year, month, day, hour, minute, second: second || 0 }
}

export function formatOffset(chart: Pick<Chart, 'longitudeMinutes' | 'equationMinutes' | 'appliedMinutes'>): string {
  return `经度时差 ${formatSignedMinutes(chart.longitudeMinutes)}，均时差 ${formatSignedMinutes(chart.equationMinutes)}，取整后 ${formatSignedMinutes(chart.appliedMinutes, 0)}`
}

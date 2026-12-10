export type Gender = 'male' | 'female'
export type DayBoundary = 'late-zi' | 'midnight'
export type WuXing = '木' | '火' | '土' | '金' | '水'
export type PillarKey = 'year' | 'month' | 'day' | 'hour' | 'luck'

export interface Clock {
  year: number
  month: number
  day: number
  hour: number
  minute: number
  second: number
}

export interface HiddenStem {
  gan: string
  god: string
  element: WuXing
}

export interface Pillar {
  key: PillarKey
  label: string
  side: '宾' | '主' | '运'
  gan: string
  zhi: string
  ganGod: string
  ganElement: WuXing
  zhiElement: WuXing
  hide: HiddenStem[]
  naYin: string
  diShi: string
  xunKong: string
}

export interface FlowYear {
  year: number
  age: number
  ganZhi: string
}

export interface LuckPillar {
  index: number
  ganZhi: string
  startYear: number
  endYear: number
  startAge: number
  endAge: number
  flows: FlowYear[]
  pillar: Pillar | null
}

export interface SolarTermMark {
  name: string
  at: Clock
}

export interface Chart {
  gender: Gender
  boundary: DayBoundary
  placeName: string
  longitude: number
  inputNote: string
  lunarLabel: string
  lunarYearGanzhi: string
  lunarShengXiao: string
  shengXiao: string
  yearNote: string | null
  beijing: Clock
  trueSolar: Clock
  shichenBeijing: string
  shichenTrue: string
  longitudeMinutes: number
  equationMinutes: number
  appliedMinutes: number
  pillars: [Pillar, Pillar, Pillar, Pillar]
  dayMaster: string
  dayMasterElement: WuXing
  forward: boolean
  directionText: string
  startYears: number
  startMonths: number
  startDays: number
  startHours: number
  startAt: Clock
  startText: string
  luck: LuckPillar[]
  prevJie: SolarTermMark | null
  nextJie: SolarTermMark | null
  solarTermText: string
  taiYuan: string
  mingGong: string
  shenGong: string
  dayXunKong: string
  fullTrueSolar: string
  pillarsDiffer: boolean
  differNote: string | null
  conventionText: string
}

export interface ChartOptions {
  gender: Gender
  boundary: DayBoundary
  longitude: number
  placeName: string
  /** 默认 true。测试对照历法库时可关掉，只按传入钟点排盘。 */
  trueSolar?: boolean
  inputNote?: string
}

export interface LunarInput extends ChartOptions {
  year: number
  month: number
  day: number
  leap: boolean
  hour: number
  minute: number
}

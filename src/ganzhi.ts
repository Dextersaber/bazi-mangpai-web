import { LunarUtil } from 'lunar-javascript'
import type { WuXing } from './types'

export const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'] as const
export const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'] as const

const GAN = ['', ...STEMS]
const ZHI1 = ['', ...BRANCHES]
const MONTH_ZHI = ['', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥', '子', '丑']

export const STEM_ELEMENT: Record<string, WuXing> = {
  甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土',
  己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水',
}

export const BRANCH_ELEMENT: Record<string, WuXing> = {
  子: '水', 丑: '土', 寅: '木', 卯: '木', 辰: '土', 巳: '火',
  午: '火', 未: '土', 申: '金', 酉: '金', 戌: '土', 亥: '水',
}

const ANIMALS = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪']

const REL = [
  ['比肩', '劫财'],
  ['食神', '伤官'],
  ['偏财', '正财'],
  ['七杀', '正官'],
  ['偏印', '正印'],
] as const

/** 十神。同阴阳取左列（比肩、食神、偏财、七杀、偏印）。 */
export function tenGod(dayStem: string, otherStem: string): string {
  const dayIndex = STEMS.indexOf(dayStem as (typeof STEMS)[number])
  const otherIndex = STEMS.indexOf(otherStem as (typeof STEMS)[number])
  const diff = (Math.floor(otherIndex / 2) - Math.floor(dayIndex / 2) + 5) % 5
  const samePolarity = dayIndex % 2 === otherIndex % 2
  return REL[diff][samePolarity ? 0 : 1]
}

export function isYangStem(stem: string): boolean {
  return STEMS.indexOf(stem as (typeof STEMS)[number]) % 2 === 0
}

export function animalOf(branch: string): string {
  return ANIMALS[BRANCHES.indexOf(branch as (typeof BRANCHES)[number])] ?? ''
}

export function seasonOf(branch: string): string {
  if ('寅卯辰'.includes(branch)) return '春'
  if ('巳午未'.includes(branch)) return '夏'
  if ('申酉戌'.includes(branch)) return '秋'
  return '冬'
}

/** 日主在该地支的十二长生，阳干顺行、阴干逆行，与 lunar-javascript 一致。 */
export function diShi(dayStem: string, branch: string): string {
  const branchIndex = BRANCHES.indexOf(branch as (typeof BRANCHES)[number])
  const offset = LunarUtil.CHANG_SHENG_OFFSET[dayStem] as number
  const yang = isYangStem(dayStem)
  const index = offset + (yang ? branchIndex : -branchIndex)
  const wrapped = ((index % 12) + 12) % 12
  return LunarUtil.CHANG_SHENG[wrapped] as string
}

export function naYin(gan: string, zhi: string): string {
  return LunarUtil.NAYIN[gan + zhi] as string
}

export function hiddenStems(branch: string): string[] {
  return [...(LunarUtil.ZHI_HIDE_GAN[branch] as string[])]
}

/** 旬空两字，甲子旬为戌亥。 */
export function xunKong(gan: string, zhi: string): string {
  const start = (BRANCHES.indexOf(zhi as (typeof BRANCHES)[number]) - STEMS.indexOf(gan as (typeof STEMS)[number]) + 12) % 12
  return BRANCHES[(start + 10) % 12] + BRANCHES[(start + 11) % 12]
}

export function taiYuan(monthStem: string, monthBranch: string): string {
  const stem = STEMS[(STEMS.indexOf(monthStem as (typeof STEMS)[number]) + 1) % 10]
  const branch = BRANCHES[(BRANCHES.indexOf(monthBranch as (typeof BRANCHES)[number]) + 3) % 12]
  return stem + branch
}

/** 命宫：月支、时支都按寅月起算，年干取立春年。 */
export function mingGong(yearStem: string, monthBranch: string, timeBranch: string): string {
  const monthIndex = MONTH_ZHI.indexOf(monthBranch)
  const timeIndex = MONTH_ZHI.indexOf(timeBranch)
  const sum = monthIndex + timeIndex
  const offset = (sum >= 14 ? 26 : 14) - sum
  let ganIndex = (STEMS.indexOf(yearStem as (typeof STEMS)[number]) + 1) * 2 + offset
  while (ganIndex > 10) ganIndex -= 10
  return GAN[ganIndex] + MONTH_ZHI[offset]
}

/** 身宫：时支按子起算。 */
export function shenGong(yearStem: string, monthBranch: string, timeBranch: string): string {
  const monthIndex = MONTH_ZHI.indexOf(monthBranch)
  const timeIndex = ZHI1.indexOf(timeBranch)
  let offset = monthIndex + timeIndex
  if (offset > 12) offset -= 12
  let ganIndex = (STEMS.indexOf(yearStem as (typeof STEMS)[number]) + 1) * 2 + offset
  while (ganIndex > 10) ganIndex -= 10
  return GAN[ganIndex] + MONTH_ZHI[offset]
}

export const STEM_HE: Record<string, string> = {
  甲: '己', 己: '甲', 乙: '庚', 庚: '乙', 丙: '辛', 辛: '丙', 丁: '壬', 壬: '丁', 戊: '癸', 癸: '戊',
}

export const STEM_HE_ELEMENT: Record<string, WuXing> = {
  甲己: '土', 乙庚: '金', 丙辛: '水', 丁壬: '木', 戊癸: '火',
}

export const STEM_CHONG: Record<string, string> = {
  甲: '庚', 庚: '甲', 乙: '辛', 辛: '乙', 丙: '壬', 壬: '丙', 丁: '癸', 癸: '丁',
}

const GENERATES: Record<WuXing, WuXing> = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' }
const CONTROLS: Record<WuXing, WuXing> = { 木: '土', 火: '金', 土: '水', 金: '木', 水: '火' }

export function generates(stemA: string, stemB: string): boolean {
  return GENERATES[STEM_ELEMENT[stemA]] === STEM_ELEMENT[stemB]
}

export function controls(stemA: string, stemB: string): boolean {
  return CONTROLS[STEM_ELEMENT[stemA]] === STEM_ELEMENT[stemB]
}

export function elementGenerates(a: WuXing, b: WuXing): boolean {
  return GENERATES[a] === b
}

export function elementControls(a: WuXing, b: WuXing): boolean {
  return CONTROLS[a] === b
}

export function heElement(stemA: string, stemB: string): WuXing | null {
  if (STEM_HE[stemA] !== stemB) return null
  return STEM_HE_ELEMENT[stemA + stemB] ?? STEM_HE_ELEMENT[stemB + stemA] ?? null
}

const LIUHE: Record<string, string> = {
  子: '丑', 丑: '子', 寅: '亥', 亥: '寅', 卯: '戌', 戌: '卯', 辰: '酉', 酉: '辰', 巳: '申', 申: '巳', 午: '未', 未: '午',
}
const LIUCHONG: Record<string, string> = {
  子: '午', 午: '子', 丑: '未', 未: '丑', 寅: '申', 申: '寅', 卯: '酉', 酉: '卯', 辰: '戌', 戌: '辰', 巳: '亥', 亥: '巳',
}
const LIUHAI: Record<string, string> = {
  子: '未', 未: '子', 丑: '午', 午: '丑', 寅: '巳', 巳: '寅', 卯: '辰', 辰: '卯', 申: '亥', 亥: '申', 酉: '戌', 戌: '酉',
}

const XING = new Set([
  '寅巳', '巳寅', '巳申', '申巳', '寅申', '申寅',
  '丑戌', '戌丑', '戌未', '未戌',
  '子卯', '卯子',
])

export const SELF_XING = new Set(['辰', '午', '酉', '亥'])

export const XING_GROUPS = [
  ['寅', '巳', '申'],
  ['丑', '戌', '未'],
] as const

export const SANHE = [
  { branches: ['申', '子', '辰'], element: '水' as WuXing, mid: '子' },
  { branches: ['亥', '卯', '未'], element: '木' as WuXing, mid: '卯' },
  { branches: ['寅', '午', '戌'], element: '火' as WuXing, mid: '午' },
  { branches: ['巳', '酉', '丑'], element: '金' as WuXing, mid: '酉' },
]

/** 禄，即日主的临官。 */
export const LU: Record<string, string> = {
  甲: '寅', 乙: '卯', 丙: '巳', 丁: '午', 戊: '巳', 己: '午', 庚: '申', 辛: '酉', 壬: '亥', 癸: '子',
}

/** 日主之墓，取十二长生的墓支。 */
export const TOMB: Record<string, string> = {
  甲: '未', 乙: '戌', 丙: '戌', 丁: '丑', 戊: '戌', 己: '丑', 庚: '丑', 辛: '辰', 壬: '辰', 癸: '未',
}

export function branchRelation(a: string, b: string): string | null {
  if (a === b) return null
  const he = LIUHE[a] === b
  const chong = LIUCHONG[a] === b
  const hai = LIUHAI[a] === b
  const xing = XING.has(a + b)
  if (he && xing) return '六合兼刑'
  if (he) return '六合'
  if (chong && xing) return '六冲兼刑'
  if (chong) return '六冲'
  if (hai && xing) return '相穿兼刑'
  if (xing) return '相刑'
  if (hai) return '相穿'
  return null
}

export function shichenOfHour(hour: number): string {
  const names = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥']
  return names[Math.floor(((hour + 1) % 24) / 2)]
}

export const SHICHEN = [
  { id: 'zaozi', label: '早子（00:00–01:00）', hour: 0, minute: 30 },
  { id: 'chou', label: '丑（01:00–03:00）', hour: 2, minute: 0 },
  { id: 'yin', label: '寅（03:00–05:00）', hour: 4, minute: 0 },
  { id: 'mao', label: '卯（05:00–07:00）', hour: 6, minute: 0 },
  { id: 'chen', label: '辰（07:00–09:00）', hour: 8, minute: 0 },
  { id: 'si', label: '巳（09:00–11:00）', hour: 10, minute: 0 },
  { id: 'wu', label: '午（11:00–13:00）', hour: 12, minute: 0 },
  { id: 'wei', label: '未（13:00–15:00）', hour: 14, minute: 0 },
  { id: 'shen', label: '申（15:00–17:00）', hour: 16, minute: 0 },
  { id: 'you', label: '酉（17:00–19:00）', hour: 18, minute: 0 },
  { id: 'xu', label: '戌（19:00–21:00）', hour: 20, minute: 0 },
  { id: 'hai', label: '亥（21:00–23:00）', hour: 22, minute: 0 },
  { id: 'wanzi', label: '晚子（23:00–24:00）', hour: 23, minute: 30 },
] as const

export function monthName(month: number): string {
  return ['', '正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'][month] ?? ''
}

export function isYong(god: string): boolean {
  return god === '正财' || god === '偏财' || god === '正官' || god === '七杀'
}

export function isTi(god: string): boolean {
  return god === '日主' || god === '比肩' || god === '劫财' || god === '正印' || god === '偏印'
}

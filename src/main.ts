import './style.css'
import { ChartError, chartFromLunar, leapMonthOf, pickLuckIndex } from './chart'
import { SHICHEN, monthName } from './ganzhi'
import { readChart } from './mangpai'
import { findCity, searchPlaces, type Place } from './places'
import { renderResult } from './render'
import type { Chart, DayBoundary, Gender, LunarInput } from './types'

const form = must<HTMLFormElement>('#form')
const result = must<HTMLElement>('#result')
const yearInput = must<HTMLInputElement>('#year')
const monthInput = must<HTMLSelectElement>('#month')
const dayInput = must<HTMLInputElement>('#day')
const leapInput = must<HTMLInputElement>('#leap')
const leapLabel = must<HTMLElement>('#leap-label')
const leapHint = must<HTMLElement>('#leap-hint')
const shichenInput = must<HTMLSelectElement>('#shichen')
const shichenBox = must<HTMLElement>('#shichen-box')
const clockBox = must<HTMLElement>('#clock-box')
const hourInput = must<HTMLInputElement>('#hour')
const minuteInput = must<HTMLInputElement>('#minute')
const placeInput = must<HTMLInputElement>('#place')
const placeList = must<HTMLElement>('#place-list')
const placePicked = must<HTMLElement>('#place-picked')
const manualInput = must<HTMLInputElement>('#manual')
const lngInput = must<HTMLInputElement>('#lng')
const boundaryInput = must<HTMLSelectElement>('#boundary')
const errorNode = must<HTMLElement>('#form-error')

let picked: Place | null = null
let matches: Place[] = []
let current: Chart | null = null
let luckIndex = 0
let flowYear = 0

for (const item of SHICHEN) {
  const option = document.createElement('option')
  option.value = item.id
  option.textContent = item.label
  shichenInput.append(option)
}

yearInput.addEventListener('input', refreshLeap)
monthInput.addEventListener('change', () => {
  const leap = currentLeap()
  if (leap && Number(monthInput.value) !== leap) leapInput.checked = false
})
leapInput.addEventListener('change', () => {
  const leap = currentLeap()
  if (leapInput.checked && leap) monthInput.value = String(leap)
})

for (const input of form.querySelectorAll<HTMLInputElement>('input[name="timemode"]')) {
  input.addEventListener('change', syncTimeMode)
}

placeInput.addEventListener('input', () => {
  matches = searchPlaces(placeInput.value)
  paintPlaces()
})
placeInput.addEventListener('focus', () => {
  matches = searchPlaces(placeInput.value)
  paintPlaces()
})
placeList.addEventListener('mousedown', (event) => {
  const button = (event.target as HTMLElement).closest('button')
  if (!button) return
  event.preventDefault()
  const place = matches[Number(button.dataset.index)]
  if (place) choosePlace(place)
})
document.addEventListener('click', (event) => {
  if (!(event.target as HTMLElement).closest('.place-wrap')) placeList.hidden = true
})
manualInput.addEventListener('change', () => {
  lngInput.disabled = !manualInput.checked
  if (manualInput.checked) lngInput.focus()
  paintPicked()
})

form.addEventListener('submit', (event) => {
  event.preventDefault()
  submitForm(true)
})

result.addEventListener('click', (event) => {
  if (!current) return
  const target = event.target as Element
  const luckButton = target.closest<Element>('[data-luck]')
  if (luckButton) {
    luckIndex = Number((luckButton as HTMLElement).dataset.luck)
    flowYear = preferredFlow(current.luck[luckIndex])
    paint(false)
    return
  }
  const flowButton = target.closest<Element>('[data-flow]')
  if (flowButton) {
    flowYear = Number((flowButton as HTMLElement).dataset.flow)
    paint(false)
  }
})
result.addEventListener('keydown', (event) => {
  if (event.key !== 'Enter' && event.key !== ' ') return
  const target = event.target as Element
  if (!target.closest('[data-luck], [data-flow]')) return
  event.preventDefault()
  target.dispatchEvent(new MouseEvent('click', { bubbles: true }))
})

must<HTMLButtonElement>('#ex-mao').addEventListener('click', () => {
  fill({ year: 1893, month: 11, day: 19, leap: false, mode: 'shichen', shichen: 'chen', gender: 'male', place: '韶山市' })
})
must<HTMLButtonElement>('#ex-leap').addEventListener('click', () => {
  fill({ year: 2020, month: 4, day: 1, leap: true, mode: 'clock', hour: 12, minute: 0, gender: 'female', place: '上海市' })
})
must<HTMLButtonElement>('#ex-term').addEventListener('click', () => {
  fill({ year: 1987, month: 12, day: 17, leap: false, mode: 'clock', hour: 22, minute: 43, gender: 'male', place: '北京市' })
})
must<HTMLButtonElement>('#ex-west').addEventListener('click', () => {
  fill({ year: 2020, month: 4, day: 24, leap: true, mode: 'clock', hour: 12, minute: 0, gender: 'male', place: '乌鲁木齐市' })
})

restoreQuery()
refreshLeap()
syncTimeMode()

function submitForm(scroll: boolean): void {
  try {
    const input = readInput()
    current = chartFromLunar(input)
    const today = new Date().getFullYear()
    luckIndex = pickLuckIndex(current.luck, today)
    flowYear = preferredFlow(current.luck[luckIndex])
    errorNode.textContent = ''
    writeQuery(input)
    paint(scroll)
  } catch (error) {
    errorNode.textContent = error instanceof Error ? error.message : '起盘失败'
  }
}

function paint(scroll: boolean): void {
  if (!current) return
  const today = new Date().getFullYear()
  const luck = current.luck[luckIndex]
  const flow = luck?.flows.find((item) => item.year === flowYear) ?? luck?.flows[0]
  result.innerHTML = renderResult(current, readChart(current, { luck, flow }), { luckIndex, flowYear, todayYear: today })
  if (!scroll) return
  const heading = result.querySelector('h2')
  result.scrollIntoView({ behavior: 'smooth', block: 'start' })
  if (heading instanceof HTMLElement) heading.focus()
}

function readInput(): LunarInput {
  const year = Number(yearInput.value)
  const month = Number(monthInput.value)
  const day = Number(dayInput.value)
  const mode = timeMode()
  const shichen = SHICHEN.find((item) => item.id === shichenInput.value) ?? SHICHEN[0]
  const hour = mode === 'shichen' ? shichen.hour : Number(hourInput.value)
  const minute = mode === 'shichen' ? shichen.minute : Number(minuteInput.value)
  const gender = (form.querySelector<HTMLInputElement>('input[name="gender"]:checked')?.value ?? 'male') as Gender
  const boundary = boundaryInput.value as DayBoundary
  if (!manualInput.checked && !picked) throw new ChartError('请搜索并选择出生城市或省份，或改为手动填写经度。')
  const longitude = Number(lngInput.value)
  if (!Number.isFinite(longitude)) throw new ChartError('请填写经度。东经为正，例如北京 116.40。')
  const placeName = manualInput.checked
    ? `${picked ? `${picked.n} · ` : ''}东经 ${longitude.toFixed(2)}°`
    : `${picked!.n} · ${picked!.p}`
  const inputNote = mode === 'shichen'
    ? `时刻按${shichen.label}的正中，记成北京时间 ${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}。`
    : `时刻按北京时间钟点 ${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}。`
  return {
    year, month, day, leap: leapInput.checked, hour, minute,
    gender, boundary, longitude, placeName, inputNote,
  }
}

function refreshLeap(): void {
  const year = Number(yearInput.value)
  if (!Number.isInteger(year) || year < 1600 || year > 2100) {
    leapInput.disabled = true
    leapInput.checked = false
    leapLabel.textContent = '闰月'
    leapHint.textContent = '年份用 1600–2100 的农历年。春节前出生，仍填那个农历年。'
    return
  }
  let leap = 0
  try {
    leap = leapMonthOf(year)
  } catch {
    leap = 0
  }
  if (!leap) {
    leapInput.disabled = true
    leapInput.checked = false
    leapLabel.textContent = '闰月'
    leapHint.textContent = `${year}年没有闰月。`
    return
  }
  leapInput.disabled = false
  leapLabel.textContent = `闰${monthName(leap)}`
  leapHint.textContent = `${year}年有闰${monthName(leap)}。勾选后，月份会改到这个闰月。`
  if (leapInput.checked) monthInput.value = String(leap)
}

function currentLeap(): number {
  const year = Number(yearInput.value)
  if (!Number.isInteger(year)) return 0
  try {
    return leapMonthOf(year)
  } catch {
    return 0
  }
}

function syncTimeMode(): void {
  const clock = timeMode() === 'clock'
  shichenBox.hidden = clock
  clockBox.hidden = !clock
}

function timeMode(): 'shichen' | 'clock' {
  return form.querySelector<HTMLInputElement>('input[name="timemode"]:checked')?.value === 'clock' ? 'clock' : 'shichen'
}

function paintPlaces(): void {
  if (!matches.length || document.activeElement !== placeInput) {
    placeList.hidden = true
    placeList.innerHTML = ''
    return
  }
  placeList.hidden = false
  placeList.innerHTML = matches.map((place, index) => {
    const kind = place.lv === 'province' ? '省会经度' : place.p
    return `<li><button type="button" data-index="${index}">${escapeText(place.n)}<small>${escapeText(kind)} · 东经 ${place.lng.toFixed(2)}°</small></button></li>`
  }).join('')
}

function choosePlace(place: Place): void {
  picked = place
  placeInput.value = place.n
  lngInput.value = place.lng.toFixed(2)
  manualInput.checked = false
  lngInput.disabled = true
  placeList.hidden = true
  paintPicked()
}

function paintPicked(): void {
  if (manualInput.checked && lngInput.value) {
    placePicked.textContent = `使用手动经度：东经 ${Number(lngInput.value).toFixed(2)}°${picked ? `（原选 ${picked.n}）` : ''}`
    return
  }
  placePicked.textContent = picked ? `已选 ${picked.n} · ${picked.p} · 东经 ${picked.lng.toFixed(2)}°` : ''
}

function preferredFlow(luck: Chart['luck'][number] | undefined): number {
  if (!luck?.flows.length) return 0
  const today = new Date().getFullYear()
  return luck.flows.find((item) => item.year === today)?.year ?? luck.flows[0].year
}

function fill(example: {
  year: number
  month: number
  day: number
  leap: boolean
  mode: 'shichen' | 'clock'
  shichen?: string
  hour?: number
  minute?: number
  gender: Gender
  place: string
}): void {
  yearInput.value = String(example.year)
  monthInput.value = String(example.month)
  dayInput.value = String(example.day)
  refreshLeap()
  leapInput.checked = example.leap
  if (example.leap) monthInput.value = String(example.month)
  const modeInput = form.querySelector<HTMLInputElement>(`input[name="timemode"][value="${example.mode}"]`)
  if (modeInput) modeInput.checked = true
  syncTimeMode()
  if (example.shichen) shichenInput.value = example.shichen
  if (example.hour != null) hourInput.value = String(example.hour)
  if (example.minute != null) minuteInput.value = String(example.minute)
  const genderInput = form.querySelector<HTMLInputElement>(`input[name="gender"][value="${example.gender}"]`)
  if (genderInput) genderInput.checked = true
  boundaryInput.value = 'late-zi'
  const place = findCity(example.place)
  if (place) choosePlace(place)
  submitForm(true)
}

function writeQuery(input: LunarInput): void {
  const params = new URLSearchParams()
  params.set('y', String(input.year))
  params.set('m', String(input.month))
  params.set('d', String(input.day))
  params.set('leap', input.leap ? '1' : '0')
  params.set('mode', timeMode())
  params.set('sc', shichenInput.value)
  params.set('hh', String(input.hour))
  params.set('mm', String(input.minute))
  params.set('g', input.gender === 'male' ? 'm' : 'f')
  params.set('lng', input.longitude.toFixed(2))
  params.set('place', picked?.n ?? '')
  params.set('bd', input.boundary)
  params.set('manual', manualInput.checked ? '1' : '0')
  history.replaceState(null, '', `?${params.toString()}`)
}

function restoreQuery(): void {
  const params = new URLSearchParams(location.search)
  if (!params.has('y')) return
  yearInput.value = params.get('y') ?? ''
  monthInput.value = params.get('m') ?? '1'
  dayInput.value = params.get('d') ?? ''
  refreshLeap()
  leapInput.checked = params.get('leap') === '1'
  const mode = params.get('mode') === 'clock' ? 'clock' : 'shichen'
  const modeInput = form.querySelector<HTMLInputElement>(`input[name="timemode"][value="${mode}"]`)
  if (modeInput) modeInput.checked = true
  syncTimeMode()
  if (params.get('sc')) shichenInput.value = params.get('sc')!
  hourInput.value = params.get('hh') ?? '12'
  minuteInput.value = params.get('mm') ?? '0'
  const gender = params.get('g') === 'f' ? 'female' : 'male'
  const genderInput = form.querySelector<HTMLInputElement>(`input[name="gender"][value="${gender}"]`)
  if (genderInput) genderInput.checked = true
  if (params.get('bd')) boundaryInput.value = params.get('bd')!
  const place = findCity(params.get('place') ?? '')
  if (place) choosePlace(place)
  if (params.get('manual') === '1') {
    manualInput.checked = true
    lngInput.disabled = false
    lngInput.value = params.get('lng') ?? ''
    paintPicked()
  }
  submitForm(false)
}

function escapeText(value: string): string {
  return value.replace(/[&<>"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[char] ?? char))
}

function must<T extends Element>(selector: string): T {
  const node = document.querySelector(selector)
  if (!node) throw new Error(`缺少 ${selector}`)
  return node as T
}

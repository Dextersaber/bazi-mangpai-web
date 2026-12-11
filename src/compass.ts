import { BRANCHES, BRANCH_ELEMENT, LU, SANHE, TOMB, branchRelation } from './ganzhi'
import { escapeHtml } from './format'
import type { Chart, Pillar, WuXing } from './types'

export interface CompassView {
  luckIndex: number
  flowYear: number
}

const FILL: Record<WuXing, string> = {
  木: '#1c6b40', 火: '#c1372c', 土: '#8d5a12', 金: '#3e4651', 水: '#1a4f8b',
}
const ON_DARK: Record<WuXing, string> = {
  木: '#8fd4a8', 火: '#f3b2a8', 土: '#e6c27a', 金: '#e3e8ee', 水: '#9ec4ef',
}
const LINK: Record<string, string> = {
  合: '#8d6a32', 冲: '#8e2a24', 刑: '#6b4b2a', 穿: '#6d6256', 局: '#1a4f8b',
}

interface Geom {
  id: string
  vb: number
  cx: number
  cy: number
  center: number
  godR: number
  godSize: number
  stemR: number
  stemSize: number
  branchR: number
  branchSize: number
  hideR: number
  hideSize: number
  zhiInner: number
  zhiOuter: number
  zhiSize: number
  luckInner: number
  luckOuter: number
  luckSize: number
  flowInner: number
  flowOuter: number
  flowSize: number
  edge: number
  brief: boolean
}

const WIDE: Geom = {
  id: 'wide',
  vb: 900,
  cx: 450,
  cy: 450,
  center: 88,
  godR: 132,
  godSize: 16,
  stemR: 182,
  stemSize: 44,
  branchR: 234,
  branchSize: 44,
  hideR: 294,
  hideSize: 15,
  zhiInner: 332,
  zhiOuter: 364,
  zhiSize: 18,
  luckInner: 368,
  luckOuter: 404,
  luckSize: 15,
  flowInner: 408,
  flowOuter: 430,
  flowSize: 13,
  edge: 446,
  brief: false,
}

const NARROW: Geom = {
  id: 'narrow',
  vb: 540,
  cx: 270,
  cy: 270,
  center: 64,
  godR: 98,
  godSize: 16,
  stemR: 140,
  stemSize: 34,
  branchR: 178,
  branchSize: 34,
  hideR: 0,
  hideSize: 0,
  zhiInner: 210,
  zhiOuter: 234,
  zhiSize: 16,
  luckInner: 240,
  luckOuter: 266,
  luckSize: 22,
  flowInner: 0,
  flowOuter: 0,
  flowSize: 0,
  edge: 266,
  brief: true,
}

const QUADRANTS: { key: Pillar['key'], angle: number }[] = [
  { key: 'year', angle: 0 },
  { key: 'month', angle: 90 },
  { key: 'day', angle: 180 },
  { key: 'hour', angle: 270 },
]

export function compassMarkup(chart: Chart, view: CompassView): string {
  return `<div class="luopan-wrap">
    <div class="luopan luopan-wide">${draw(chart, view, WIDE)}</div>
    <div class="luopan luopan-narrow">${draw(chart, view, NARROW)}</div>
  </div>`
}

function draw(chart: Chart, view: CompassView, g: Geom): string {
  const luck = chart.luck[view.luckIndex] ?? chart.luck[0]
  const flow = luck?.flows.find((item) => item.year === view.flowYear) ?? luck?.flows[0]
  const rim = g.edge
  const parts: string[] = []
  parts.push(`<defs>
    <radialGradient id="wash-${g.id}" cx="50%" cy="42%" r="65%">
      <stop offset="0%" stop-color="#fffaf2"/>
      <stop offset="100%" stop-color="#f0e4cf"/>
    </radialGradient>
  </defs>`)
  parts.push(`<circle cx="${g.cx}" cy="${g.cy}" r="${n(rim)}" fill="url(#wash-${g.id})"/>`)
  parts.push(quadrantFills(g))
  parts.push(chords(chart, g))
  parts.push(connectors(chart, g))
  parts.push(rings(g))
  parts.push(zhiRing(chart, g))
  if (g.brief) parts.push(briefBand(luck, flow, g))
  else {
    parts.push(luckRing(chart, view, g))
    parts.push(flowRing(luck, view, g))
    parts.push(`<path d="${sector(g.cx, g.cy, g.flowOuter, g.edge, 0, 180)}" fill="#1c1612"/>`)
    parts.push(`<path d="${sector(g.cx, g.cy, g.flowOuter, g.edge, 180, 360)}" fill="#1c1612"/>`)
  }
  parts.push(ticks(g, rim))
  parts.push(`<circle cx="${g.cx}" cy="${g.cy}" r="${n(rim)}" fill="none" stroke="#1c1612" stroke-width="3"/>`)
  parts.push(`<circle cx="${g.cx}" cy="${g.cy}" r="${n(rim - 5)}" fill="none" stroke="#c6a15a" stroke-width="1"/>`)
  parts.push(center(chart, g))
  parts.push(quadrantText(chart, g))
  return `<svg class="luopan-svg" viewBox="0 0 ${g.vb} ${g.vb}" role="img" aria-label="四柱罗盘，上为年柱，右为月柱，下为日柱，左为时柱">
    ${parts.join('')}
  </svg>`
}

function quadrantFills(g: Geom): string {
  const outer = (g.hideR || g.branchR) + (g.brief ? 16 : 22)
  return QUADRANTS.map((item) => {
    const fill = item.key === 'day' ? '#f8efe6' : item.key === 'hour' ? '#fbf6ec' : '#f3ead8'
    return `<path d="${sector(g.cx, g.cy, g.center + 2, outer, item.angle - 45, item.angle + 45)}" fill="${fill}" stroke="#e4d5bc" stroke-width="1"/>`
  }).join('')
}

function rings(g: Geom): string {
  const circles = [g.center, g.zhiInner, g.zhiOuter]
  if (!g.brief) circles.push(g.luckInner, g.luckOuter, g.flowOuter)
  else circles.push(g.luckInner)
  return circles.map((r) => `<circle cx="${g.cx}" cy="${g.cy}" r="${n(r)}" fill="none" stroke="#c9b89a" stroke-width="1"/>`).join('')
}

function center(chart: Chart, g: Geom): string {
  const day = chart.pillars[2]
  const fill = FILL[day.ganElement]
  const taiji = g.center * 0.78
  const stemY = g.brief ? g.cy - 2 : g.cy - 8
  const subY = stemY + (g.brief ? 22 : 28)
  const nayin = g.brief ? '' : text(g.cx, subY + 16, day.naYin, 12, '#6d6256')
  return `<g>
    <circle cx="${g.cx}" cy="${g.cy}" r="${n(g.center)}" fill="#fbf6ec" stroke="#8e2a24" stroke-width="2"/>
    <circle cx="${g.cx}" cy="${g.cy}" r="${n(g.center - 6)}" fill="none" stroke="#8e2a24" stroke-width="0.6"/>
    ${taijiMark(g.cx, g.cy, taiji)}
    ${text(g.cx, stemY, day.gan, g.brief ? 36 : 46, fill, 700)}
    ${text(g.cx, subY, `日主 · ${day.ganElement}`, g.brief ? 12 : 14, '#8e2a24', 700)}
    ${nayin}
  </g>`
}

function taijiMark(cx: number, cy: number, r: number): string {
  const d = n(r / 2)
  return `<g transform="translate(${n(cx)} ${n(cy)})" opacity="0.09">
    <circle r="${n(r)}" fill="#231e18"/>
    <path d="M0 ${n(-r)} A${n(r)} ${n(r)} 0 0 1 0 ${n(r)} A${d} ${d} 0 0 1 0 0 A${d} ${d} 0 0 0 0 ${n(-r)} Z" fill="#fbf6ec"/>
    <circle cy="${n(-r / 2)}" r="${n(r / 8)}" fill="#231e18"/>
    <circle cy="${n(r / 2)}" r="${n(r / 8)}" fill="#fbf6ec"/>
  </g>`
}

function quadrantText(chart: Chart, g: Geom): string {
  return QUADRANTS.map((item) => {
    const pillar = chart.pillars.find((entry) => entry.key === item.key)!
    const [xGod, yGod] = xy(g.cx, g.cy, g.godR, item.angle)
    const [xStem, yStem] = xy(g.cx, g.cy, g.stemR, item.angle)
    const [xBranch, yBranch] = xy(g.cx, g.cy, g.branchR, item.angle)
    const hide = g.hideR
      ? hideText(pillar, ...xy(g.cx, g.cy, g.hideR, item.angle), g.hideSize)
      : ''
    const tip = `${pillar.label}${pillar.gan}${pillar.zhi}，${pillar.side}。天干${pillar.ganGod}。藏干${pillar.hide.map((entry) => `${entry.gan}${entry.god}`).join('、')}。纳音${pillar.naYin}，地势${pillar.diShi}。`
    return `<g>
      <title>${escapeHtml(tip)}</title>
      ${text(xGod, yGod, pillar.ganGod, g.godSize, FILL[pillar.ganElement], 700)}
      ${text(xStem, yStem, pillar.gan, g.stemSize, FILL[pillar.ganElement], 700)}
      ${text(xBranch, yBranch, pillar.zhi, g.branchSize, FILL[pillar.zhiElement], 700)}
      ${hide}
    </g>`
  }).join('')
}

function hideText(pillar: Pillar, x: number, y: number, size: number): string {
  const gap = size + 3
  const start = y - ((pillar.hide.length - 1) * gap) / 2
  return pillar.hide.map((item, index) => text(x, start + index * gap, item.gan, size, FILL[item.element], 700)).join('')
}

function zhiRing(chart: Chart, g: Geom): string {
  const lu = LU[chart.dayMaster]
  const tomb = TOMB[chart.dayMaster]
  const cells = BRANCHES.map((branch, index) => {
    const owners = chart.pillars.filter((pillar) => pillar.zhi === branch)
    const angle = index * 30
    const mid = (g.zhiInner + g.zhiOuter) / 2
    const [x, y] = xy(g.cx, g.cy, mid, angle)
    const element = BRANCH_ELEMENT[branch]
    const fill = owners.length ? '#3a3128' : '#241e18'
    const color = owners.length ? ON_DARK[element] : '#f4e7cb'
    const note = [
      owners.map((pillar) => pillar.label).join(''),
      branch === lu ? '禄' : '',
      branch === tomb ? '墓' : '',
    ].filter(Boolean).join(' · ')
    const dot = branch === lu || branch === tomb
      ? `<circle cx="${n(x + g.zhiSize * 0.7)}" cy="${n(y - g.zhiSize * 0.55)}" r="3.2" fill="${branch === lu ? '#e6c27a' : '#f3b2a8'}"/>`
      : ''
    return `<g>
      <title>${escapeHtml(`${branch}${note ? `，${note}` : ''}`)}</title>
      <path d="${sector(g.cx, g.cy, g.zhiInner, g.zhiOuter, angle - 15, angle + 15)}" fill="${fill}" stroke="#c6a15a" stroke-width="0.6"/>
      ${text(x, y, branch, g.zhiSize, color, 700)}
      ${dot}
    </g>`
  }).join('')
  return cells
}

function luckRing(chart: Chart, view: CompassView, g: Geom): string {
  const count = Math.max(chart.luck.length, 1)
  const step = 360 / count
  return chart.luck.map((item, index) => {
    const mid = -step / 2 + step * index + step / 2
    const selected = index === view.luckIndex
    const label = item.ganZhi || '童'
    const name = item.ganZhi
      ? `大运${item.ganZhi}，虚岁${item.startAge}至${item.endAge}，${item.startYear}至${item.endYear}`
      : `童限，虚岁${item.startAge}至${item.endAge}`
    return hitSector({
      geom: g,
      inner: g.luckInner,
      outer: g.luckOuter,
      a0: mid - step / 2,
      a1: mid + step / 2,
      label,
      size: g.luckSize,
      selected,
      attrs: `data-luck="${index}" aria-label="${escapeHtml(name)}"`,
      fill: '#fffaf2',
    })
  }).join('')
}

function flowRing(luck: Chart['luck'][number] | undefined, view: CompassView, g: Geom): string {
  const flows = luck?.flows ?? []
  if (!flows.length) return ''
  const step = 360 / flows.length
  return flows.map((flow, index) => {
    const mid = -step / 2 + step * index + step / 2
    const selected = flow.year === view.flowYear
    return hitSector({
      geom: g,
      inner: g.flowInner,
      outer: g.flowOuter,
      a0: mid - step / 2,
      a1: mid + step / 2,
      label: flow.ganZhi,
      size: g.flowSize,
      selected,
      attrs: `data-flow="${flow.year}" aria-label="${flow.year}年${escapeHtml(flow.ganZhi)}，虚岁${flow.age}"`,
      fill: '#f7f1e4',
    })
  }).join('')
}

function briefBand(luck: Chart['luck'][number] | undefined, flow: { year: number, ganZhi: string } | undefined, g: Geom): string {
  const mid = (g.luckInner + g.luckOuter) / 2
  const luckLabel = luck?.ganZhi || '童限'
  const years = luck ? `${luck.startYear}–${luck.endYear}` : ''
  const [nx, ny] = xy(g.cx, g.cy, mid, 0)
  const [sx, sy] = xy(g.cx, g.cy, mid, 180)
  return `<g>
    <path d="${sector(g.cx, g.cy, g.luckInner, g.luckOuter, 0, 180)}" fill="#241e18"/>
    <path d="${sector(g.cx, g.cy, g.luckInner, g.luckOuter, 180, 360)}" fill="#241e18"/>
    ${text(nx, ny - 6, luckLabel, g.luckSize, '#f4e7cb', 700)}
    ${text(nx, ny + 10, years ? `运 ${years}` : '运', 10, '#e6d3a8')}
    ${text(sx, sy - 6, flow?.ganZhi || '—', g.luckSize, '#f4e7cb', 700)}
    ${text(sx, sy + 10, flow ? `岁 ${flow.year}` : '岁', 10, '#e6d3a8')}
  </g>`
}

function hitSector(args: {
  geom: Geom
  inner: number
  outer: number
  a0: number
  a1: number
  label: string
  size: number
  selected: boolean
  attrs: string
  fill: string
}): string {
  const mid = (args.a0 + args.a1) / 2
  const [x, y] = xy(args.geom.cx, args.geom.cy, (args.inner + args.outer) / 2, mid)
  const cls = args.selected ? 'luopan-hit is-selected' : 'luopan-hit'
  return `<g class="${cls}" role="button" tabindex="0" ${args.attrs}>
    <path d="${sector(args.geom.cx, args.geom.cy, args.inner, args.outer, args.a0, args.a1)}" fill="${args.fill}" stroke="#e3d5bf" stroke-width="0.8"/>
    ${text(x, y, args.label, args.size, '#231e18', args.selected ? 700 : 500)}
  </g>`
}

function ticks(g: Geom, rim: number): string {
  if (g.brief) return ''
  const lines: string[] = []
  for (let i = 0; i < 72; i += 1) {
    const major = i % 6 === 0
    const inner = rim - (major ? 12 : 6)
    const [x0, y0] = xy(g.cx, g.cy, inner, i * 5)
    const [x1, y1] = xy(g.cx, g.cy, rim - 1, i * 5)
    lines.push(`<line x1="${n(x0)}" y1="${n(y0)}" x2="${n(x1)}" y2="${n(y1)}" stroke="${major ? '#c6a15a' : '#b9a888'}" stroke-width="${major ? 1.4 : 0.6}"/>`)
  }
  return lines.join('')
}

function chords(chart: Chart, g: Geom): string {
  const r = g.branchR + 8
  const lines: string[] = []
  const pillars = chart.pillars
  for (let i = 0; i < pillars.length; i += 1) {
    for (let j = i + 1; j < pillars.length; j += 1) {
      const rel = branchRelation(pillars[i].zhi, pillars[j].zhi)
      if (!rel || pillars[i].zhi === pillars[j].zhi) continue
      const kind = rel.includes('合') ? '合' : rel.includes('冲') ? '冲' : rel.includes('刑') ? '刑' : '穿'
      lines.push(chord(g, pillars[i].zhi, pillars[j].zhi, r, LINK[kind], kind === '穿' || kind === '刑'))
    }
  }
  const present = new Set(pillars.map((pillar) => pillar.zhi))
  for (const group of SANHE) {
    const hit = group.branches.filter((branch) => present.has(branch))
    if (hit.length < 2 || (hit.length < 3 && !hit.includes(group.mid))) continue
    for (let i = 0; i < hit.length; i += 1) {
      for (let j = i + 1; j < hit.length; j += 1) {
        if (branchRelation(hit[i], hit[j])) continue
        lines.push(chord(g, hit[i], hit[j], r, LINK['局'], true))
      }
    }
  }
  return lines.join('')
}

function chord(g: Geom, a: string, b: string, r: number, color: string, dashed: boolean): string {
  const aa = branchAngle(a)
  const bb = branchAngle(b)
  const mid = midAngle(aa, bb)
  const [x0, y0] = xy(g.cx, g.cy, r, aa)
  const [x1, y1] = xy(g.cx, g.cy, r, bb)
  const [cx, cy] = xy(g.cx, g.cy, r * 0.62, mid)
  const dash = dashed ? ' stroke-dasharray="4 3"' : ''
  return `<path d="M ${n(x0)} ${n(y0)} Q ${n(cx)} ${n(cy)} ${n(x1)} ${n(y1)}" fill="none" stroke="${color}" stroke-width="1.3"${dash} opacity="0.85"/>`
}

function connectors(chart: Chart, g: Geom): string {
  return QUADRANTS.map((item) => {
    const pillar = chart.pillars.find((entry) => entry.key === item.key)!
    const fromR = g.hideR || g.branchR + 12
    const [x0, y0] = xy(g.cx, g.cy, fromR, item.angle)
    const [x1, y1] = xy(g.cx, g.cy, g.zhiInner, branchAngle(pillar.zhi))
    return `<line x1="${n(x0)}" y1="${n(y0)}" x2="${n(x1)}" y2="${n(y1)}" stroke="#b9a888" stroke-width="0.8" stroke-dasharray="2 3"/>`
  }).join('')
}

function branchAngle(branch: string): number {
  return BRANCHES.indexOf(branch as (typeof BRANCHES)[number]) * 30
}

function midAngle(a: number, b: number): number {
  const delta = (b - a + 360) % 360
  if (delta > 180) return (a - (360 - delta) / 2 + 360) % 360
  return (a + delta / 2) % 360
}

function sector(cx: number, cy: number, rInner: number, rOuter: number, a0: number, a1: number): string {
  const [x0o, y0o] = xy(cx, cy, rOuter, a0)
  const [x1o, y1o] = xy(cx, cy, rOuter, a1)
  const [x0i, y0i] = xy(cx, cy, rInner, a0)
  const [x1i, y1i] = xy(cx, cy, rInner, a1)
  const large = a1 - a0 > 180 ? 1 : 0
  return `M ${n(x0o)} ${n(y0o)} A ${n(rOuter)} ${n(rOuter)} 0 ${large} 1 ${n(x1o)} ${n(y1o)} L ${n(x1i)} ${n(y1i)} A ${n(rInner)} ${n(rInner)} 0 ${large} 0 ${n(x0i)} ${n(y0i)} Z`
}

function xy(cx: number, cy: number, r: number, deg: number): [number, number] {
  const rad = (deg * Math.PI) / 180
  return [cx + r * Math.sin(rad), cy - r * Math.cos(rad)]
}

function text(x: number, y: number, value: string, size: number, fill: string, weight = 500): string {
  return `<text x="${n(x)}" y="${n(y)}" text-anchor="middle" dominant-baseline="middle" font-size="${size}" font-weight="${weight}" fill="${fill}">${escapeHtml(value)}</text>`
}

function n(value: number): string {
  return (Math.round(value * 10) / 10).toString()
}

import { describeFlow, describeLuck, type Reading } from './mangpai'
import type { Chart, Pillar } from './types'
import { escapeHtml, formatClock, formatSignedMinutes } from './format'

export interface ResultView {
  luckIndex: number
  flowYear: number
  todayYear: number
}

export function renderResult(chart: Chart, reading: Reading, view: ResultView): string {
  const luck = chart.luck[view.luckIndex] ?? chart.luck[0]
  const flow = luck?.flows.find((item) => item.year === view.flowYear) ?? luck?.flows[0]
  return `
    <article class="result">
      <header class="result-head">
        <p class="eyebrow">四柱盘面</p>
        <h2 tabindex="-1">${escapeHtml(reading.headline)}</h2>
        <p class="place-line">${escapeHtml(chart.placeName)} · 东经 ${chart.longitude.toFixed(2)}°</p>
      </header>
      ${facts(chart)}
      <p class="swipe">窄屏可左右滑动盘面，左侧行名会固定。</p>
      <div class="board-scroll">
        <table class="board">
          <caption>年柱、月柱、日柱、时柱与所选大运</caption>
          ${boardHead(luck?.pillar ?? null, luck)}
          <tbody>
            ${row('十神', chart, luck?.pillar ?? null, (pillar) => `<span class="${pillar.ganGod === '日主' ? 'day-master' : ''}">${escapeHtml(pillar.ganGod)}</span>`)}
            ${row('天干', chart, luck?.pillar ?? null, (pillar) => wx(pillar.ganElement, pillar.gan), 'stem')}
            ${row('地支', chart, luck?.pillar ?? null, (pillar) => wx(pillar.zhiElement, pillar.zhi), 'branch')}
            ${row('藏干', chart, luck?.pillar ?? null, hideCell)}
            ${row('纳音', chart, luck?.pillar ?? null, (pillar) => escapeHtml(pillar.naYin))}
            ${row('地势', chart, luck?.pillar ?? null, (pillar) => escapeHtml(pillar.diShi))}
          </tbody>
        </table>
      </div>
      <ul class="legend" aria-label="五行颜色">
        <li><i class="wx wx-wood">木</i></li>
        <li><i class="wx wx-fire">火</i></li>
        <li><i class="wx wx-earth">土</i></li>
        <li><i class="wx wx-metal">金</i></li>
        <li><i class="wx wx-water">水</i></li>
      </ul>
      <p class="note">${escapeHtml(chart.solarTermText)}</p>
      ${chart.yearNote ? `<p class="note">${escapeHtml(chart.yearNote)}</p>` : ''}
      <p class="note">${escapeHtml(chart.conventionText)} 只知时辰、不知钟点时，取该时辰正中；晚子是所填日期的 23:30，早子是所填日期的 00:30。</p>
      <p class="note">真太阳时 = 北京时间 + 经度时差 + 均时差。${escapeHtml(formatOffsetLine(chart))}。${chart.inputNote ? escapeHtml(chart.inputNote) : ''}</p>
      ${chart.differNote ? `<p class="note warn">${escapeHtml(chart.differNote)}</p>` : ''}
      <p class="note">起运用出生瞬间到节气的精确时长（3 天折 1 年，按分钟细算），不再把经度时差减第二次。钟点按东八区标准时，不含 1986–1991 年的夏令时；若记录的是夏令时，请先改回标准时。</p>
      ${luckTimeline(chart, view)}
      ${flow ? `<p class="flow-note">${escapeHtml(describeFlow(chart, flow))}</p>` : ''}
      <div class="essay">
        ${reading.sections.map(sectionHtml).join('')}
      </div>
      <p class="disclaimer">本结果按传统盲派的宾主、体用、做功框架，用固定规则写成，只供文化娱乐和命理学习参考。它不是科学预测，不能替代医疗、法律、财务或人生决定。</p>
    </article>
  `
}

function facts(chart: Chart): string {
  const items: [string, string][] = [
    ['农历', chart.lunarLabel],
    ['公历（北京时间）', `${formatClock(chart.beijing)}（${chart.shichenBeijing}时）`],
    ['真太阳时', `${formatClock(chart.trueSolar)}（${chart.shichenTrue}时）`],
    ['日主', `${chart.dayMaster}${chart.dayMasterElement}`],
    ['生肖（立春）', chart.shengXiao],
    ['起运', chart.startText],
    ['胎元', chart.taiYuan],
    ['命宫', chart.mingGong],
    ['身宫', chart.shenGong],
    ['日柱旬空', chart.dayXunKong],
  ]
  return `<dl class="facts">${items.map(([term, detail]) => `<div><dt>${term}</dt><dd>${escapeHtml(detail)}</dd></div>`).join('')}</dl>`
}

function formatOffsetLine(chart: Chart): string {
  return `经度时差 ${formatSignedMinutes(chart.longitudeMinutes)}，均时差 ${formatSignedMinutes(chart.equationMinutes)}，计入 ${formatSignedMinutes(chart.appliedMinutes, 0)}`
}

function boardHead(luck: Pillar | null, meta: Chart['luck'][number] | undefined): string {
  const columns = [
    ['年柱', '宾'],
    ['月柱', '宾'],
    ['日柱', '主'],
    ['时柱', '主'],
    [luck ? '大运' : '童限', meta?.ganZhi || (meta ? `虚岁${meta.startAge}–${meta.endAge}` : '')],
  ]
  return `<thead><tr><th scope="col"></th>${columns.map(([title, sub]) => `<th scope="col">${title}<small>${escapeHtml(sub)}</small></th>`).join('')}</tr></thead>`
}

function row(label: string, chart: Chart, luck: Pillar | null, cell: (pillar: Pillar) => string, kind = ''): string {
  const columns = [...chart.pillars, luck]
  return `<tr class="${kind}"><th scope="row">${label}</th>${columns.map((pillar, index) => {
    const role = index === 4 ? 'luck-col' : index === 2 ? 'day-col' : index < 2 ? 'guest' : 'host'
    const body = pillar ? cell(pillar) : '<span class="muted">—</span>'
    return `<td class="${role}">${body}</td>`
  }).join('')}</tr>`
}

function hideCell(pillar: Pillar): string {
  return `<div class="hide">${pillar.hide.map((item) => `<span>${wx(item.element, item.gan)}<i>${escapeHtml(item.god)}</i></span>`).join('')}</div>`
}

function wx(element: string, text: string): string {
  const name = { 木: 'wood', 火: 'fire', 土: 'earth', 金: 'metal', 水: 'water' }[element] ?? ''
  return `<b class="wx wx-${name}">${escapeHtml(text)}</b>`
}

function luckTimeline(chart: Chart, view: ResultView): string {
  const cards = chart.luck.map((item, index) => {
    const selected = index === view.luckIndex ? ' is-selected' : ''
    const now = view.todayYear >= item.startYear && view.todayYear <= item.endYear ? ' is-now' : ''
    const pillar = item.pillar
    const body = pillar
      ? `${wx(pillar.ganElement, pillar.gan)}${wx(pillar.zhiElement, pillar.zhi)}<small>${escapeHtml(pillar.ganGod)}</small>`
      : `<b class="muted">童限</b>`
    return `<button type="button" class="luck-card${selected}${now}" data-luck="${index}">
      ${body}
      <em>虚岁 ${item.startAge}–${item.endAge}</em>
      <span>${item.startYear}–${item.endYear}</span>
      ${now ? '<i class="now">今年</i>' : ''}
    </button>`
  }).join('')
  const luck = chart.luck[view.luckIndex]
  const flows = luck?.flows.map((flow) => {
    const on = flow.year === view.flowYear ? ' is-selected' : ''
    return `<button type="button" class="flow${on}" data-flow="${flow.year}">${flow.year}<small>${escapeHtml(flow.ganZhi)}</small></button>`
  }).join('') ?? ''
  return `<section class="luck-block">
    <h3>大运</h3>
    <p>原局是主，岁运是宾。点一柱，可看它与原局的合冲，以及该运里的流年。虚岁按出生当年作一岁。</p>
    <div class="luck-scroll">${cards}</div>
    ${luck ? `<p class="luck-note">${escapeHtml(describeLuck(chart, luck))}</p>` : ''}
    <h3>流年</h3>
    <div class="flow-scroll">${flows}</div>
  </section>`
}

function sectionHtml(section: Reading['sections'][number]): string {
  const notes = (section.notes ?? []).map((note) => `<div class="work"><h4>${escapeHtml(note.title)}</h4><p>${escapeHtml(note.text)}</p></div>`).join('')
  return `<section id="${section.id}"><h3>${escapeHtml(section.title)}</h3>${section.paragraphs.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join('')}${notes}</section>`
}

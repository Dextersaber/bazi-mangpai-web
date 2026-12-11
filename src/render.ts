import { compassMarkup } from './compass'
import type { Reading } from './mangpai'
import type { Chart, Pillar } from './types'
import { escapeHtml, formatClock, formatSignedMinutes } from './format'

export interface ResultView {
  luckIndex: number
  flowYear: number
  todayYear: number
}

export function renderResult(chart: Chart, reading: Reading, view: ResultView): string {
  return `
    <article class="result">
      <header class="result-head">
        <p class="eyebrow">四柱罗盘</p>
        <h2 tabindex="-1">${escapeHtml(reading.headline)}</h2>
        <p class="place-line">${escapeHtml(chart.placeName)} · 东经 ${chart.longitude.toFixed(2)}°</p>
      </header>
      ${facts(chart)}
      ${compassMarkup(chart, view)}
      <p class="luopan-caption">上为年柱、右为月柱、下为日柱、左为时柱。年与月为宾，日与时为主。外圈十二支按子在北、顺时针排列，虚线连到各柱的地支。合为褐线，冲为朱线，刑、穿为虚线，半合三合为蓝虚线。宽屏的最外两圈是大运和流年，点一下可换；窄屏把所选的大运、流年写在外环上，下面的按钮一样能换。</p>
      ${detailTable(chart)}
      <ul class="legend" aria-label="五行颜色">
        <li><i class="wx wx-wood">木</i></li>
        <li><i class="wx wx-fire">火</i></li>
        <li><i class="wx wx-earth">土</i></li>
        <li><i class="wx wx-metal">金</i></li>
        <li><i class="wx wx-water">水</i></li>
      </ul>
      ${luckTimeline(chart, view, reading)}
      <div class="essay">
        ${reading.sections.filter((section) => section.id !== 'dayun' && section.id !== 'liunian').map(sectionHtml).join('')}
      </div>
      <p class="note">${escapeHtml(chart.solarTermText)}</p>
      ${chart.yearNote ? `<p class="note">${escapeHtml(chart.yearNote)}</p>` : ''}
      <p class="note">${escapeHtml(chart.conventionText)} 只知时辰、不知钟点时，取该时辰正中；晚子是所填日期的 23:30，早子是所填日期的 00:30。</p>
      <p class="note">真太阳时 = 北京时间 + 经度时差 + 均时差。${escapeHtml(formatOffsetLine(chart))}。${chart.inputNote ? escapeHtml(chart.inputNote) : ''}</p>
      ${chart.differNote ? `<p class="note warn">${escapeHtml(chart.differNote)}</p>` : ''}
      <p class="note">起运用出生瞬间到节气的精确时长（3 天折 1 年，按分钟细算），不再把经度时差减第二次。钟点按东八区标准时，不含 1986–1991 年的夏令时；若记录的是夏令时，请先改回标准时。</p>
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

function detailTable(chart: Chart): string {
  const head = chart.pillars.map((pillar) => `<th scope="col">${pillar.label}<small>${pillar.side}</small></th>`).join('')
  const line = (label: string, cell: (pillar: Pillar) => string, kind = '') =>
    `<tr class="${kind}"><th scope="row">${label}</th>${chart.pillars.map((pillar) => `<td class="${pillar.side === '宾' ? 'guest' : 'host'} ${pillar.key === 'day' ? 'day-col' : ''}">${cell(pillar)}</td>`).join('')}</tr>`
  return `<table class="detail">
    <caption>四柱细目。罗盘上藏干只标本字，十神、纳音和地势写在这里。</caption>
    <thead><tr><th scope="col"></th>${head}</tr></thead>
    <tbody>
      ${line('十神', (pillar) => `<span class="${pillar.ganGod === '日主' ? 'day-master' : ''}">${escapeHtml(pillar.ganGod)}</span>`)}
      ${line('天干', (pillar) => wx(pillar.ganElement, pillar.gan), 'stem')}
      ${line('地支', (pillar) => wx(pillar.zhiElement, pillar.zhi), 'branch')}
      ${line('藏干', hideCell)}
      ${line('纳音', (pillar) => escapeHtml(pillar.naYin))}
      ${line('地势', (pillar) => escapeHtml(pillar.diShi))}
    </tbody>
  </table>`
}

function hideCell(pillar: Pillar): string {
  return `<div class="hide">${pillar.hide.map((item) => `<span>${wx(item.element, item.gan)}<i>${escapeHtml(item.god)}</i></span>`).join('')}</div>`
}

function wx(element: string, text: string): string {
  const name = { 木: 'wood', 火: 'fire', 土: 'earth', 金: 'metal', 水: 'water' }[element] ?? ''
  return `<b class="wx wx-${name}">${escapeHtml(text)}</b>`
}

function luckTimeline(chart: Chart, view: ResultView, reading: Reading): string {
  const inRange = chart.luck.some((item) => view.todayYear >= item.startYear && view.todayYear <= item.endYear)
  const selected = chart.luck[view.luckIndex]
  const rangeNote = inRange || !selected
    ? ''
    : `<p class="note">公历${view.todayYear}年不在这张盘排出的大运里。罗盘和说明先落在第一步大运${selected.ganZhi ? `「${selected.ganZhi}」` : ''}上，可以点其他十年。</p>`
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
  const dayun = reading.sections.find((section) => section.id === 'dayun')
  const flowSection = reading.sections.find((section) => section.id === 'liunian')
  return `<section class="luck-block">
    <h3>大运</h3>
    <p class="hint">点一柱，罗盘和下面的断语按这一步重写。虚岁按出生当年作一岁。</p>
    ${rangeNote}
    <div class="luck-scroll">${cards}</div>
    <div class="reading" id="dayun">${paragraphsHtml(dayun?.paragraphs ?? [])}</div>
    <h3>流年</h3>
    <div class="flow-scroll">${flows}</div>
    <div class="reading" id="liunian">${paragraphsHtml(flowSection?.paragraphs ?? [])}</div>
  </section>`
}

function paragraphsHtml(paragraphs: string[]): string {
  return paragraphs.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join('')
}

function sectionHtml(section: Reading['sections'][number]): string {
  const notes = (section.notes ?? []).map((note) => `<div class="work"><h4>${escapeHtml(note.title)}</h4><p>${escapeHtml(note.text)}</p></div>`).join('')
  return `<section id="${section.id}"><h3>${escapeHtml(section.title)}</h3>${section.paragraphs.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join('')}${notes}</section>`
}

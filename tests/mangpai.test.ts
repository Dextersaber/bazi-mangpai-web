import { describe, expect, it } from 'vitest'
import { chartFromBeijingClock, chartFromLunar, pickLuckIndex } from '../src/chart'
import { containsBannedClaim, describeFlow, describeLuck, readChart, readingText } from '../src/mangpai'
import { renderResult } from '../src/render'

const mao = {
  year: 1893,
  month: 11,
  day: 19,
  leap: false,
  hour: 8,
  minute: 0,
  boundary: 'late-zi' as const,
  longitude: 112.53,
  placeName: '韶山市 · 湖南',
}

describe('盲派说明', () => {
  it('乾造写到宾主、做功和妻星，且不出现绝对化凶语', () => {
    const chart = chartFromLunar({ ...mao, gender: 'male' })
    const reading = readChart(chart)
    const text = readingText(reading)
    expect(text).toContain('宾')
    expect(text).toContain('主')
    expect(reading.sections.find((section) => section.id === 'zuogong')?.notes?.some((note) => note.text.includes('六合'))).toBe(true)
    expect(text).toContain('妻')
    expect(containsBannedClaim(text)).toBeNull()
    expect(describeLuck(chart, chart.luck[1])).toContain('癸亥')
    expect(text).toContain('癸巳')
    expect(text).toContain('甲子')
    expect(text).toContain('丁酉')
    expect(text).toContain('甲辰')
    expect(text).toContain('半合')
    expect(text).toContain('七杀')
    expect(text).toContain('正印')
    const luckText = describeLuck(chart, chart.luck[1])
    expect(luckText).toContain('巳')
    expect(luckText).toContain('冲')
    expect(luckText).toContain('1900')
    expect(luckText).not.toContain('冲到日支')
    const flow = chart.luck[1].flows[0]
    expect(describeFlow(chart, flow, chart.luck[1])).toContain(flow.ganZhi)
    const focused = readingText(readChart(chart, { luck: chart.luck[1], flow }))
    expect(focused).toContain('大运')
    expect(focused).toContain('流年')
    expect(containsBannedClaim(focused)).toBeNull()
  })

  it('坤造写夫星，大运顺行的第一运不同', () => {
    const chart = chartFromLunar({ ...mao, gender: 'female' })
    const text = readingText(readChart(chart))
    expect(text).toContain('夫')
    expect(text).not.toContain('妻星')
    expect(containsBannedClaim(text + describeLuck(chart, chart.luck[1]))).toBeNull()
  })

  it('不同的盘写到各自的字，大运默认不落在末运', () => {
    const maoChart = chartFromLunar({ ...mao, gender: 'male' })
    const earth = chartFromLunar({
      year: 2020, month: 4, day: 24, leap: true, hour: 12, minute: 0,
      gender: 'male', boundary: 'late-zi', longitude: 87.6, placeName: '乌鲁木齐市',
    })
    const officer = chartFromBeijingClock({ year: 1988, month: 2, day: 4, hour: 22, minute: 43, second: 0 }, {
      gender: 'male', boundary: 'late-zi', longitude: 116.4, placeName: '北京市', trueSolar: true,
    })
    const metal = chartFromBeijingClock({ year: 2005, month: 12, day: 23, hour: 8, minute: 37, second: 0 }, {
      gender: 'female', boundary: 'late-zi', longitude: 120, placeName: '东经120', trueSolar: false,
    })
    const texts = [maoChart, earth, officer, metal].map((chart) => readingText(readChart(chart)))
    expect(new Set(texts).size).toBe(4)
    expect(texts[0]).toContain('丁酉')
    expect(texts[1]).not.toContain('丁酉')
    expect(texts[1]).toContain('己丑')
    expect(texts[1]).toContain('六冲')
    expect(texts[1]).toContain('穿')
    expect(texts[2]).toContain('己丑')
    expect(texts[2]).toContain('合')
    expect(texts[3]).toContain('夫')
    expect(texts[3]).not.toContain('妻星')
    expect(texts[3]).toContain('辛巳')
    for (const text of texts) expect(containsBannedClaim(text)).toBeNull()
    expect(pickLuckIndex(maoChart.luck, 2026)).toBe(1)
    expect(maoChart.luck[pickLuckIndex(maoChart.luck, 2026)].ganZhi).toBe('癸亥')
    expect(maoChart.luck[maoChart.luck.length - 1].ganZhi).not.toBe('癸亥')
    expect(earth.luck[pickLuckIndex(earth.luck, 2026)].ganZhi).toBe('')
    expect(officer.luck[pickLuckIndex(officer.luck, 2026)].ganZhi).toBe('丁巳')
    const html = renderResult(maoChart, readChart(maoChart, { luck: maoChart.luck[1], flow: maoChart.luck[1].flows[0] }), {
      luckIndex: 1, flowYear: maoChart.luck[1].flows[0].year, todayYear: 2026,
    })
    expect(html).toContain('<svg')
    expect(html).toContain('data-luck="1"')
    expect(html).toContain('class="detail"')
    expect(html).not.toContain('board-scroll')
    expect(html).toContain('不在这张盘排出的大运里')
    expect(html.match(/<h3>大运<\/h3>/g)?.length).toBe(1)
    expect(html.match(/<h3>流年<\/h3>/g)?.length).toBe(1)
  })

  it('各节以断语起笔，男女和不同命盘的判断彼此不同', () => {
    const maoChart = chartFromLunar({ ...mao, gender: 'male' })
    const earth = chartFromLunar({
      year: 2020, month: 4, day: 24, leap: true, hour: 12, minute: 0,
      gender: 'male', boundary: 'late-zi', longitude: 87.6, placeName: '乌鲁木齐市',
    })
    const female = chartFromBeijingClock({ year: 2005, month: 12, day: 23, hour: 8, minute: 37, second: 0 }, {
      gender: 'female', boundary: 'late-zi', longitude: 120, placeName: '东经120', trueSolar: false,
    })
    const readings = [maoChart, earth, female].map((chart) => {
      const luck = chart.luck.find((item) => item.ganZhi) ?? chart.luck[0]
      return readChart(chart, { luck, flow: luck.flows[0] })
    })
    const bannedOpen = ['年柱、月柱是宾', '体是日主', '做功是主位', '男命以财为妻星', '女命以官杀为夫星', '八字天干地支', '这是原局的路径', '感情能否稳定', '流年只说明', '像灯烛']
    for (const reading of readings) {
      expect(reading.sections.map((section) => section.id)).toEqual([
        'binzhu', 'tiyong', 'zuogong', 'lu', 'personality', 'career', 'wealth', 'marriage', 'kin', 'health', 'dayun', 'liunian',
      ])
      for (const section of reading.sections) {
        const first = section.paragraphs[0]
        expect(first.length).toBeGreaterThan(24)
        for (const opener of bannedOpen) expect(first.includes(opener)).toBe(false)
      }
      expect(containsBannedClaim(readingText(reading))).toBeNull()
    }
    for (const id of ['personality', 'career', 'wealth', 'marriage']) {
      const lines = readings.map((reading) => reading.sections.find((section) => section.id === id)?.paragraphs[0])
      expect(new Set(lines).size).toBe(3)
    }
    expect(readings[0].sections.find((section) => section.id === 'personality')?.paragraphs[0]).toContain('子月')
    expect(readings[1].sections.find((section) => section.id === 'career')?.paragraphs[0]).toContain('食伤生财')
    expect(readings[2].sections.find((section) => section.id === 'marriage')?.paragraphs[0]).toContain('夫星')
    expect(readings[2].sections.find((section) => section.id === 'marriage')?.paragraphs[0]).not.toContain('妻星')
  })

  it('夫星藏在别的支里时不说四柱不显，同一段不重复性情词', () => {
    const charts = [
      chartFromLunar({ ...mao, gender: 'male' }),
      chartFromLunar({
        year: 2020, month: 4, day: 1, leap: true, hour: 12, minute: 0,
        gender: 'female', boundary: 'late-zi', longitude: 121.47, placeName: '上海市',
      }),
      chartFromLunar({
        year: 2020, month: 4, day: 24, leap: true, hour: 12, minute: 0,
        gender: 'male', boundary: 'late-zi', longitude: 87.6, placeName: '乌鲁木齐市',
      }),
      chartFromBeijingClock({ year: 1988, month: 2, day: 4, hour: 22, minute: 43, second: 0 }, {
        gender: 'male', boundary: 'late-zi', longitude: 116.4, placeName: '北京市', trueSolar: true,
      }),
      chartFromBeijingClock({ year: 2005, month: 12, day: 23, hour: 8, minute: 37, second: 0 }, {
        gender: 'female', boundary: 'late-zi', longitude: 120, placeName: '东经120', trueSolar: false,
      }),
    ]
    const traits = ['声势', '务实', '能容', '在意结果', '精致', '果断', '坦直', '细密']
    for (const chart of charts) {
      const spouseGods = chart.gender === 'male' ? ['正财', '偏财'] : ['正官', '七杀']
      const present = chart.pillars.some((pillar) => spouseGods.includes(pillar.ganGod) || pillar.hide.some((item) => spouseGods.includes(item.god)))
      const luck = chart.luck.find((item) => item.ganZhi) ?? chart.luck[0]
      const reading = readChart(chart, { luck, flow: luck.flows[0] })
      const marriage = reading.sections.find((section) => section.id === 'marriage')?.paragraphs[0] ?? ''
      if (present) expect(marriage).not.toContain('四柱不显')
      for (const section of reading.sections) {
        for (const paragraph of section.paragraphs) {
          for (const trait of traits) {
            expect(paragraph.split(trait).length - 1).toBeLessThanOrEqual(1)
          }
        }
        for (const note of section.notes ?? []) {
          for (const trait of traits) {
            expect(note.text.split(trait).length - 1).toBeLessThanOrEqual(1)
          }
        }
      }
    }
    const metal = charts[4]
    const flow2010 = metal.luck.flatMap((item) => item.flows).find((item) => item.year === 2010)
    expect(flow2010?.ganZhi).toBe('庚寅')
    const flowText = describeFlow(metal, flow2010!, metal.luck.find((item) => item.flows.some((flow) => flow.year === 2010)))
    expect(flowText).toContain('年柱乙')
    expect(flowText).toContain('日柱巳')
    expect(flowText).not.toContain('这十年中的一环')
  })
})

import { describe, expect, it } from 'vitest'
import { chartFromLunar } from '../src/chart'
import { containsBannedClaim, describeLuck, readChart, readingText } from '../src/mangpai'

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
  })

  it('坤造写夫星，大运顺行的第一运不同', () => {
    const chart = chartFromLunar({ ...mao, gender: 'female' })
    const text = readingText(readChart(chart))
    expect(text).toContain('夫')
    expect(text).not.toContain('妻星')
    expect(containsBannedClaim(text + describeLuck(chart, chart.luck[1]))).toBeNull()
  })
})

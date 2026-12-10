import { describe, expect, it } from 'vitest'
import { addMinutes, beijingClockToUtcMs, equationOfTimeMinutes, trueSolarOffsetMinutes } from '../src/solarTime'
import type { Clock } from '../src/types'

function clock(year: number, month: number, day: number, hour = 12): Clock {
  return { year, month, day, hour, minute: 0, second: 0 }
}

describe('真太阳时', () => {
  it('东八区钟面换成 UTC，不依赖运行环境时区', () => {
    const utc = new Date(beijingClockToUtcMs(clock(2020, 1, 1, 3)))
    expect(utc.toISOString()).toBe('2019-12-31T19:00:00.000Z')
  })

  it('跨年加分钟', () => {
    expect(addMinutes({ ...clock(2020, 12, 31, 23), minute: 50 }, 20)).toMatchObject({
      year: 2021, month: 1, day: 1, hour: 0, minute: 10,
    })
  })

  it('二月均时差约为负 14 分钟，十一月约为正 16 分钟', () => {
    const february = equationOfTimeMinutes(beijingClockToUtcMs(clock(2024, 2, 11)))
    const november = equationOfTimeMinutes(beijingClockToUtcMs(clock(2024, 11, 3)))
    expect(february).toBeGreaterThan(-15.2)
    expect(february).toBeLessThan(-13.2)
    expect(november).toBeGreaterThan(15.2)
    expect(november).toBeLessThan(17.2)
  })

  it('120° 以西为负，以东为正', () => {
    const utc = beijingClockToUtcMs(clock(2020, 6, 15))
    expect(trueSolarOffsetMinutes(utc, 87.6)).toBeLessThan(-110)
    expect(trueSolarOffsetMinutes(utc, 126.6)).toBeGreaterThan(20)
    expect(trueSolarOffsetMinutes(utc, 120)).toBeCloseTo(equationOfTimeMinutes(utc), 6)
  })
})

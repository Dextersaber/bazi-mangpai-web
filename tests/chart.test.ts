import { LunarUtil, Solar } from 'lunar-javascript'
import { describe, expect, it } from 'vitest'
import { chartFromBeijingClock, chartFromLunar, leapMonthOf } from '../src/chart'
import { STEMS, branchRelation, diShi, heElement, tenGod, xunKong } from '../src/ganzhi'
import { findCity, searchPlaces } from '../src/places'
import type { Clock, Gender } from '../src/types'

const male = {
  gender: 'male' as Gender,
  boundary: 'late-zi' as const,
  longitude: 120,
  placeName: '东经120',
  trueSolar: false,
}

function clock(year: number, month: number, day: number, hour: number, minute: number, second = 0): Clock {
  return { year, month, day, hour, minute, second }
}

describe('十神、地支关系与历法库', () => {
  it('十神与 lunar-javascript 的表一致', () => {
    for (const day of STEMS) {
      for (const other of STEMS) {
        expect(tenGod(day, other)).toBe(LunarUtil.SHI_SHEN[day + other])
      }
    }
  })

  it('五合、六冲、六合兼刑', () => {
    expect(heElement('丁', '壬')).toBe('木')
    expect(heElement('甲', '己')).toBe('土')
    expect(branchRelation('子', '午')).toBe('六冲')
    expect(branchRelation('巳', '申')).toBe('六合兼刑')
    expect(branchRelation('寅', '巳')).toBe('相穿兼刑')
    expect(branchRelation('辰', '酉')).toBe('六合')
  })

  it('关闭真太阳时时，四柱、十神、藏干、纳音、地势、宫位与库一致', () => {
    const birth = clock(2005, 12, 23, 8, 37)
    const chart = chartFromBeijingClock(birth, male)
    const eight = Solar.fromYmdHms(2005, 12, 23, 8, 37, 0).getLunar().getEightChar()
    eight.setSect(1)
    expect(chart.pillars.map((pillar) => pillar.gan + pillar.zhi)).toEqual([
      eight.getYear(), eight.getMonth(), eight.getDay(), eight.getTime(),
    ])
    expect(chart.pillars.map((pillar) => pillar.ganGod)).toEqual(['偏财', '正印', '日主', '伤官'])
    expect(chart.pillars[2].hide.map((item) => item.gan).join(',')).toBe('丙,庚,戊')
    expect(chart.pillars[2].hide.map((item) => item.god).join(',')).toBe('正官,劫财,正印')
    expect(chart.pillars.map((pillar) => pillar.naYin)).toEqual([
      eight.getYearNaYin(), eight.getMonthNaYin(), eight.getDayNaYin(), eight.getTimeNaYin(),
    ])
    expect(chart.pillars.map((pillar) => pillar.diShi)).toEqual([
      eight.getYearDiShi(), eight.getMonthDiShi(), eight.getDayDiShi(), eight.getTimeDiShi(),
    ])
    expect(chart.dayXunKong).toBe(eight.getDayXunKong())
    expect(xunKong('辛', '巳')).toBe(eight.getDayXunKong())
    expect(chart.mingGong).toBe(eight.getMingGong())
    expect(chart.shenGong).toBe(eight.getShenGong())
    expect(chart.taiYuan).toBe(eight.getTaiYuan())
    expect(diShi('辛', '子')).toBe(eight.getMonthDiShi())
  })
})

describe('节气、闰月、早晚子', () => {
  it('农历正月初一若在立春前，年柱仍是上一年，月柱仍是丑月', () => {
    const chart = chartFromLunar({
      ...male,
      year: 1966,
      month: 1,
      day: 1,
      leap: false,
      hour: 12,
      minute: 0,
    })
    expect(chart.beijing).toMatchObject({ year: 1966, month: 1, day: 21 })
    expect(chart.lunarYearGanzhi).toBe('丙午')
    expect(chart.pillars[0].gan + chart.pillars[0].zhi).toBe('乙巳')
    expect(chart.shengXiao).toBe('蛇')
    expect(chart.pillars[1].zhi).toBe('丑')
    expect(chart.yearNote).toContain('立春')
  })

  it('立春后一分钟换年柱和月柱；真太阳时若退回立春前，只在附注里另列', () => {
    const chart = chartFromBeijingClock(clock(1988, 2, 4, 22, 43), {
      ...male,
      trueSolar: true,
    })
    expect(chart.pillars[0].gan + chart.pillars[0].zhi).toBe('戊辰')
    expect(chart.pillars[1].gan + chart.pillars[1].zhi).toBe('甲寅')
    expect(chart.pillarsDiffer).toBe(true)
    expect(chart.fullTrueSolar.startsWith('丁卯 癸丑')).toBe(true)
    expect(chart.pillars[2].gan + chart.pillars[2].zhi).toBe('己丑')
    expect(chart.pillars[3].gan + chart.pillars[3].zhi).toBe('乙亥')
  })

  it('闰四月与平四月不是同一天', () => {
    expect(leapMonthOf(2020)).toBe(4)
    expect(leapMonthOf(2023)).toBe(2)
    expect(leapMonthOf(2025)).toBe(6)
    expect(leapMonthOf(1893)).toBe(0)
    const leap = chartFromLunar({
      ...male,
      gender: 'female',
      year: 2020,
      month: 4,
      day: 1,
      leap: true,
      hour: 12,
      minute: 0,
    })
    const plain = chartFromLunar({
      ...male,
      year: 2020,
      month: 4,
      day: 1,
      leap: false,
      hour: 12,
      minute: 0,
    })
    expect(leap.beijing).toMatchObject({ year: 2020, month: 5, day: 23 })
    expect(leap.lunarLabel).toContain('闰四')
    expect(plain.beijing.month).not.toBe(5)
    expect(() => chartFromLunar({
      ...male,
      year: 2020,
      month: 5,
      day: 1,
      leap: true,
      hour: 12,
      minute: 0,
    })).toThrow(/闰月/)
  })

  it('23:30 的日柱随早晚子约定变化，时柱都是戊子', () => {
    const birth = clock(1988, 2, 15, 23, 30)
    const late = chartFromBeijingClock(birth, male)
    const midnight = chartFromBeijingClock(birth, { ...male, boundary: 'midnight' })
    expect(late.pillars[2].gan + late.pillars[2].zhi).toBe('辛丑')
    expect(late.pillars[3].gan + late.pillars[3].zhi).toBe('戊子')
    expect(midnight.pillars[2].gan + midnight.pillars[2].zhi).toBe('庚子')
    expect(midnight.pillars[3].gan + midnight.pillars[3].zhi).toBe('戊子')
  })
})

describe('已知命盘与真太阳时', () => {
  it('农历一八九三年十一月十九辰时、韶山、乾造：癸巳 甲子 丁酉 甲辰，阴男逆行', () => {
    const chart = chartFromLunar({
      year: 1893,
      month: 11,
      day: 19,
      leap: false,
      hour: 8,
      minute: 0,
      gender: 'male',
      boundary: 'late-zi',
      longitude: 112.53,
      placeName: '韶山市 · 湖南',
    })
    expect(chart.beijing).toMatchObject({ year: 1893, month: 12, day: 26, hour: 8, minute: 0 })
    expect(chart.pillars.map((pillar) => pillar.gan + pillar.zhi).join(' ')).toBe('癸巳 甲子 丁酉 甲辰')
    expect(chart.shichenTrue).toBe('辰')
    expect(chart.forward).toBe(false)
    expect(chart.directionText).toBe('阴年男逆排')
    expect(chart.startYears).toBe(6)
    expect(chart.startMonths).toBe(4)
    expect(chart.startDays).toBe(18)
    expect(chart.luck[1].ganZhi).toBe('癸亥')
    expect(chart.luck[1].startYear).toBe(1900)
    const female = chartFromLunar({
      year: 1893,
      month: 11,
      day: 19,
      leap: false,
      hour: 8,
      minute: 0,
      gender: 'female',
      boundary: 'late-zi',
      longitude: 112.53,
      placeName: '韶山市 · 湖南',
    })
    expect(female.forward).toBe(true)
    expect(female.directionText).toBe('阴年女顺排')
    expect(female.luck[1].ganZhi).toBe('乙丑')
  })

  it('乌鲁木齐正午的时柱从午退到巳，年月仍按节气瞬间', () => {
    const chart = chartFromBeijingClock(clock(2020, 6, 15, 12, 0), {
      gender: 'male',
      boundary: 'late-zi',
      longitude: 87.6,
      placeName: '乌鲁木齐市',
      trueSolar: true,
    })
    expect(chart.shichenBeijing).toBe('午')
    expect(chart.shichenTrue).toBe('巳')
    expect(chart.pillars.map((pillar) => pillar.gan + pillar.zhi).join(' ')).toBe('庚子 壬午 己丑 己巳')
    expect(chart.trueSolar.hour).toBeLessThan(11)
    expect(chart.appliedMinutes).toBeLessThan(-100)
  })
})

describe('城市经度', () => {
  it('能搜到省份、韶山和乌鲁木齐', () => {
    expect(searchPlaces('湖南').some((place) => place.n === '湖南省')).toBe(true)
    expect(searchPlaces('湖南').some((place) => place.n === '长沙市')).toBe(true)
    expect(findCity('韶山市')?.lng).toBeCloseTo(112.53, 1)
    expect(findCity('乌鲁木齐市')?.lng).toBeCloseTo(87.6, 1)
    expect(findCity('北京市')?.p).toBe('北京')
  })
})

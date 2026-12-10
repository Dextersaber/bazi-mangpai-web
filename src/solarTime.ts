import type { Clock } from './types'

/**
 * 均时差，单位分钟。真太阳时 = 地方平太阳时 + 均时差。
 * 公式取自 NOAA Global Monitoring Laboratory 太阳计算器公开算法
 * （geom mean longitude / anomaly、轨道偏心率、黄赤交角修正后的 equation of time）。
 * 该结果约为视太阳时减平太阳时。
 */
export function equationOfTimeMinutes(utcMs: number): number {
  const t = (utcMs / 86_400_000 + 2_440_587.5 - 2_451_545.0) / 36_525
  const l0 = mod(280.46646 + t * (36_000.76983 + t * 0.0003032), 360)
  const m = 357.52911 + t * (35_999.05029 - 0.0001537 * t)
  const e = 0.016708634 - t * (0.000042037 + 0.0000001267 * t)
  const obliquity = meanObliquity(t) + 0.00256 * Math.cos(deg(125.04 - 1934.136 * t))
  const y = Math.tan(deg(obliquity) / 2)
  const y2 = y * y
  const eTime =
    y2 * Math.sin(deg(2 * l0)) -
    2 * e * Math.sin(deg(m)) +
    4 * e * y2 * Math.sin(deg(m)) * Math.cos(deg(2 * l0)) -
    0.5 * y2 * y2 * Math.sin(deg(4 * l0)) -
    1.25 * e * e * Math.sin(deg(2 * m))
  return (eTime * 180 / Math.PI) * 4
}

function meanObliquity(t: number): number {
  const seconds = 21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))
  return 23 + (26 + seconds / 60) / 60
}

function deg(degrees: number): number {
  return (degrees * Math.PI) / 180
}

function mod(value: number, divisor: number): number {
  return ((value % divisor) + divisor) % divisor
}

/** 北京时间钟面（东八区，不考虑夏令时）对应的 UTC 毫秒。 */
export function beijingClockToUtcMs(clock: Clock): number {
  return Date.UTC(clock.year, clock.month - 1, clock.day, clock.hour - 8, clock.minute, clock.second)
}

/**
 * 把北京时间校正为出生地真太阳时的分钟数。
 * 经度项：每度 4 分钟，东经 120° 以东为正。
 */
export function trueSolarOffsetMinutes(utcMs: number, longitude: number): number {
  return 4 * (longitude - 120) + equationOfTimeMinutes(utcMs)
}

/** 在东八区钟面上加减分钟，跨日、跨月由 UTC 换算，不使用运行环境的本地时区。 */
export function addMinutes(clock: Clock, minutes: number): Clock {
  const utc = beijingClockToUtcMs(clock) + Math.round(minutes) * 60_000
  const beijing = new Date(utc + 8 * 3_600_000)
  return {
    year: beijing.getUTCFullYear(),
    month: beijing.getUTCMonth() + 1,
    day: beijing.getUTCDate(),
    hour: beijing.getUTCHours(),
    minute: beijing.getUTCMinutes(),
    second: beijing.getUTCSeconds(),
  }
}

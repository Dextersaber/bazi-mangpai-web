import raw from './data/places.json'

export interface Place {
  n: string
  p: string
  lng: number
  lat: number
  lv: 'city' | 'province'
}

export const PLACES = raw as Place[]

const CAPITALS = new Set([
  '合肥市', '福州市', '兰州市', '广州市', '南宁市', '贵阳市', '海口市', '石家庄市',
  '哈尔滨市', '郑州市', '武汉市', '长沙市', '呼和浩特市', '南京市', '南昌市', '长春市',
  '沈阳市', '银川市', '西宁市', '西安市', '济南市', '太原市', '成都市', '台北市',
  '拉萨市', '乌鲁木齐市', '昆明市', '杭州市',
])

export function searchPlaces(query: string, limit = 12): Place[] {
  const text = query.trim()
  if (!text) return []
  const ranked: { place: Place; score: number }[] = []
  for (const place of PLACES) {
    let score = 0
    if (place.n.startsWith(text)) score = 100
    else if (place.n.includes(text)) score = 70
    else if (place.p.startsWith(text)) score = 40
    else if (place.p.includes(text)) score = 24
    else continue
    if (place.lv === 'city') score += 3
    if (CAPITALS.has(place.n) && place.p.startsWith(text)) score += 30
    ranked.push({ place, score })
  }
  ranked.sort((a, b) => b.score - a.score || a.place.n.localeCompare(b.place.n, 'zh-CN'))
  return ranked.slice(0, limit).map((item) => item.place)
}

export function findCity(name: string): Place | undefined {
  return PLACES.find((place) => place.lv === 'city' && place.n === name)
}

import type { PrayerTimes, VakitName, VakitString, City, CurrentPrayer } from './types.js'
import CITIES from './cities.js'

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const API_BASE = 'https://api.aladhan.com/v1/timingsByCity'
const DIYANET_METHOD = 13 // Diyanet İşleri Başkanlığı (Türkiye)
const TIMEZONE = 'Europe/Istanbul'

/** Aladhan API field → bizim key mapping */
const VAKIT_MAP: Record<string, VakitName> = {
  Imsak: 'imsak',
  Fajr: 'imsak',
  Sunrise: 'gunes',
  Dhuhr: 'ogle',
  Asr: 'ikindi',
  Maghrib: 'aksam',
  Isha: 'yatsi',
}

const VAKIT_ORDER: VakitName[] = ['imsak', 'gunes', 'ogle', 'ikindi', 'aksam', 'yatsi']

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function pad(n: number): string {
  return n.toString().padStart(2, '0')
}

/** Saat string'ini (HH:MM) dakika cinsinden döndürür */
function toMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + m
}

/**
 * Vakitleri dakikaya çevirip sıralar.
 * Gece yarısını geçen vakitlere (yatsı 00:15) +1440 eklenir.
 */
function orderedMinutes(nowMinutes: number, times: VakitString): { name: VakitName; minutes: number }[] {
  return VAKIT_ORDER.map((name) => {
    let m = toMinutes(times[name])
    if (m < 360 && m < nowMinutes - 720) {
      m += 1440 // ertesi güne ait
    }
    return { name, minutes: m }
  })
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/** Tüm şehirlerin listesi */
export function cities(): City[] {
  return CITIES
}

/**
 * Belirtilen şehir ve tarih için namaz vakitlerini getirir.
 *
 * @param cityId  Şehir ID'si (örn. "istanbul", "ankara")
 * @param date    "DD-MM-YYYY" formatında tarih (opsiyonel, varsayılan: bugün)
 */
export async function getTimes(cityId: string, date?: string): Promise<PrayerTimes> {
  const city = CITIES.find((c) => c.id === cityId)
  if (!city) throw new Error(`Geçersiz şehir: ${cityId}`)

  const datePath = date ? `/${date}` : ''
  const params = new URLSearchParams({
    city: city.name,
    country: 'Turkey',
    method: String(DIYANET_METHOD),
    timezonestring: TIMEZONE,
  })

  const res = await fetch(`${API_BASE}${datePath}?${params}`)
  if (!res.ok) throw new Error(`API hatası: ${res.status}`)

  const body = await res.json()
  const data = body.data
  const timings = data.timings as Record<string, string>

  const vakit: Record<string, string> = {}
  for (const [apiKey, ourKey] of Object.entries(VAKIT_MAP)) {
    if (timings[apiKey]) vakit[ourKey] = timings[apiKey]
  }

  return {
    imsak: vakit['imsak'] ?? '',
    gunes: vakit['gunes'] ?? '',
    ogle: vakit['ogle'] ?? '',
    ikindi: vakit['ikindi'] ?? '',
    aksam: vakit['aksam'] ?? '',
    yatsi: vakit['yatsi'] ?? '',
    date: data.date.gregorian.date,
    hijriDate: data.date.hijri.date,
    timestamp: Number(data.date.timestamp),
  }
}

/** Belirtilen şehir için bugünün namaz vakitlerini getirir. */
export async function getToday(cityId: string): Promise<PrayerTimes> {
  return getTimes(cityId)
}

/**
 * Belirtilen şehir için aylık takvimi getirir.
 * Ay içindeki tüm günler için namaz vakitlerini döndürür.
 *
 * @param cityId  Şehir ID'si
 * @param month   Ay (1-12, varsayılan: şu anki ay)
 * @param year    Yıl (varsayılan: şu anki yıl)
 */
export async function getMonth(cityId: string, month?: number, year?: number): Promise<PrayerTimes[]> {
  const city = CITIES.find((c) => c.id === cityId)
  if (!city) throw new Error(`Geçersiz şehir: ${cityId}`)

  const now = new Date()
  const m = month ?? now.getMonth() + 1
  const y = year ?? now.getFullYear()
  const daysInMonth = new Date(y, m, 0).getDate()

  // Seri çağrı — paralel yapınca API rate-limit atıyor
  const results: PrayerTimes[] = []
  for (let d = 1; d <= daysInMonth; d++) {
    try {
      results.push(await getTimes(cityId, `${pad(d)}-${pad(m)}-${y}`))
    } catch {
      // Tek gün hatası → atla
    }
  }
  return results
}

/**
 * Şu an hangi namaz vaktinde olduğunu ve kalan süreyi döndürür.
 */
export function getCurrent(times: PrayerTimes): CurrentPrayer {
  const now = new Date()
  const nowMin = now.getHours() * 60 + now.getMinutes()

  // Sadece vakit string'lerini al
  const vakit: VakitString = {
    imsak: times.imsak,
    gunes: times.gunes,
    ogle: times.ogle,
    ikindi: times.ikindi,
    aksam: times.aksam,
    yatsi: times.yatsi,
  }

  const sorted = orderedMinutes(nowMin, vakit)

  // Her zaman doldurulacak (for döngüsü + fallback garantili)
  let currentName: VakitName = VAKIT_ORDER[0]
  let nextName: VakitName = VAKIT_ORDER[1]
  let nextMin = 0

  for (let i = 0; i < sorted.length; i++) {
    const cur = sorted[i]
    const nxt = sorted[i + 1]

    if (nowMin >= cur.minutes) {
      currentName = cur.name
      if (nxt) {
        nextName = nxt.name
        nextMin = nxt.minutes
      } else {
        // Son vakit — sonraki ertesi günün imsak'ı
        nextName = sorted[0].name
        nextMin = sorted[0].minutes + 1440
      }
    }
  }

  // Henüz imsak girmediyse (gece yarısı) → dünün yatsısı
  if (nowMin < sorted[0].minutes && sorted[sorted.length - 1].minutes < 1440) {
    currentName = sorted[sorted.length - 1].name
    nextName = sorted[0].name
    nextMin = sorted[0].minutes
  }

  const remaining = Math.max(0, nextMin - nowMin)

  return {
    name: currentName,
    time: times[currentName],
    remaining,
    next: { name: nextName, time: times[nextName] },
  }
}

export type { PrayerTimes, VakitName, City, CurrentPrayer }
export default { cities, getTimes, getToday, getMonth, getCurrent }

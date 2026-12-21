import type { PrayerTimes, VakitName, VakitString, City, CurrentPrayer } from './types.js'
import CITIES from './cities.js'
import { METHOD, calculate } from './calc.js'

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const VAKIT_ORDER: VakitName[] = ['imsak', 'gunes', 'ogle', 'ikindi', 'aksam', 'yatsi']

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function pad(n: number): string {
  return n.toString().padStart(2, '0')
}

const HIJRI = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {
  timeZone: 'UTC', day: '2-digit', month: '2-digit', year: 'numeric',
})
const LOCAL = new Intl.DateTimeFormat('en-u-ca-gregory-nu-latn', {
  timeZone: METHOD.timezone, hourCycle: 'h23',
  day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit',
})

function parts(fmt: Intl.DateTimeFormat, ms: number): Record<string, string> {
  return Object.fromEntries(fmt.formatToParts(ms).map((p) => [p.type, p.value]))
}

/** Türkiye'de bugünün tarihi */
function today(): { day: string; month: string; year: string } {
  const { day, month, year } = parts(LOCAL, Date.now())
  return { day, month, year }
}

/** "DD-MM-YYYY" → UTC gece yarısı (ms); geçersizse hata fırlatır */
function parseDate(date: string): number {
  const [, d, m, y] = (/^(\d{2})-(\d{2})-(\d{4})$/.exec(date) ?? []).map(Number)
  const ms = Date.UTC(y, m - 1, d)
  const parsed = new Date(ms)
  if (parsed.getUTCDate() !== d || parsed.getUTCMonth() !== m - 1) throw new Error(`Geçersiz tarih: ${date}`)
  return ms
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
 * Belirtilen şehir ve tarih için namaz vakitlerini çevrimdışı hesaplar.
 *
 * @param cityId  Şehir ID'si (örn. "istanbul", "ankara")
 * @param date    "DD-MM-YYYY" formatında tarih (opsiyonel, varsayılan: bugün)
 */
export async function getTimes(cityId: string, date?: string): Promise<PrayerTimes> {
  const city = CITIES.find((c) => c.id === cityId)
  if (!city) throw new Error(`Geçersiz şehir: ${cityId}`)

  if (!date) {
    const { day, month, year } = today()
    date = `${day}-${month}-${year}`
  }
  const ms = parseDate(date)
  // Öğlen UTC'deki yerel saat → o günün UTC farkı (2016 öncesi yaz saati dahil)
  const tzOffset = Number(parts(LOCAL, ms + 12 * 3600000).hour) - 12
  const hijri = parts(HIJRI, ms)

  return {
    ...calculate(ms, city.lat, city.lng, tzOffset),
    date,
    hijriDate: `${hijri.day}-${hijri.month}-${hijri.year}`,
    timestamp: ms / 1000 + 4 * 3600, // 04:00 UTC — önceki sürümlerle aynı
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

  const now = today()
  const m = month ?? Number(now.month)
  const y = year ?? Number(now.year)
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate()

  return Promise.all(
    Array.from({ length: daysInMonth }, (_, i) => getTimes(cityId, `${pad(i + 1)}-${pad(m)}-${y}`)),
  )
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

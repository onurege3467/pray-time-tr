import type { VakitName, VakitString } from './types.js'

/** Diyanet metodu: açılar (derece) ve temkin süreleri (dakika) */
export const METHOD = {
  timezone: 'Europe/Istanbul',
  imsakAngle: 18,
  yatsiAngle: 17,
  /** Ufuk düzeltmesi: güneş yarıçapı + kırılma */
  horizonAngle: 0.833,
  /** İkindi gölge çarpanı (asr-ı evvel) */
  asrFactor: 1,
  /** 4.98 ve 4.02: Diyanet 5 ve 4 dakikayı 0,083 ve 0,067 saat olarak yuvarlıyor */
  temkin: { imsak: 0, gunes: -7, ogle: 4.98, ikindi: 4.02, aksam: 7, yatsi: 0 } as Record<VakitName, number>,
}

const RAD = Math.PI / 180
const sin = (d: number) => Math.sin(d * RAD)
const cos = (d: number) => Math.cos(d * RAD)
const tan = (d: number) => Math.tan(d * RAD)
const mod = (a: number, n: number) => ((a % n) + n) % n

/**
 * Güneşin deklinasyonu (derece) ve zaman denklemi (dakika).
 * Yapı: Meeus, "Astronomical Algorithms" bölüm 22 ve 25. Katsayılar Diyanet'in
 * 2025-2027 vakitlerine oturtulmuştur; yuvarlamayın, sınırdaki dakikalar değişir.
 *
 * @param T  J2000'den beri Jülyen yüzyılı
 */
function sun(T: number): { decl: number; eqt: number } {
  const L = 36000.76983 * T + 0.0003032 * T * T
  const M = 357.5252006865 + 35999.05029 * T - 0.0001537 * T * T
  const node = 125.04 - 1934.136 * T
  const moon = 218.3165 + 481267.8813 * T
  const lon =
    280.4658326514 + L +
    (1.914655621 - 0.004817 * T) * sin(M) + (0.0199918082 - 0.000101 * T) * sin(2 * M) +
    0.0004235498 * sin(3 * M) + 6.622650e-06 * sin(4 * M) + 2.356700e-06 * cos(2 * M) + 7.009266e-07 * cos(3 * M)
  const eps =
    23.43933296 - 0.0130042 * T + 0.0024799099 * cos(node) +
    6.704659e-06 * sin(2 * L + 560.933) + 0.0001763225 * cos(2 * L + 560.933) +
    1.205065e-06 * cos(2 * moon) + -6.956009e-06 * cos(L + 280.4665) + -8.541589e-07 * sin(L + 280.4665)
  const ra = Math.atan2(cos(eps) * sin(lon), cos(lon)) / RAD
  return {
    decl: Math.asin(sin(eps) * sin(lon)) / RAD,
    eqt: (mod(280.4662725367 + L - ra + 180, 360) - 180) * 4,
  }
}

function format(minutes: number): string {
  const m = mod(Math.floor(minutes + 0.5), 1440)
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}

/**
 * Bir konum ve gün için vakitleri hesaplar.
 * Diyanet gibi güneş konumunu günün 00:00 UTC anı için bir kez alır.
 *
 * @param utcMidnight  Günün UTC gece yarısı (ms)
 * @param tzOffset     O günün UTC farkı (saat)
 */
export function calculate(utcMidnight: number, lat: number, lng: number, tzOffset: number): VakitString {
  const { decl, eqt } = sun((utcMidnight - Date.UTC(2000, 0, 1, 12)) / 86400000 / 36525)
  const noon = 720 + tzOffset * 60 - eqt - 4 * lng
  /** Güneşin öğleden `altitude` derece yüksekliğe kadar geçirdiği süre (dakika) */
  const arc = (altitude: number) =>
    (Math.acos((sin(altitude) - sin(lat) * sin(decl)) / (cos(lat) * cos(decl))) / RAD) * 4
  const horizon = arc(-METHOD.horizonAngle)

  const raw: Record<VakitName, number> = {
    imsak: noon - arc(-METHOD.imsakAngle),
    gunes: noon - horizon,
    ogle: noon,
    ikindi: noon + arc(Math.atan(1 / (METHOD.asrFactor + tan(Math.abs(lat - decl)))) / RAD),
    aksam: noon + horizon,
    yatsi: noon + arc(-METHOD.yatsiAngle),
  }
  return Object.fromEntries(
    Object.entries(raw).map(([k, m]) => [k, format(m + METHOD.temkin[k as VakitName])]),
  ) as VakitString
}

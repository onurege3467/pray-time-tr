/** Namaz vakit alanı isimleri */
export type VakitName = 'imsak' | 'gunes' | 'ogle' | 'ikindi' | 'aksam' | 'yatsi'

/** Bir şehir için namaz vakitleri */
export interface PrayerTimes {
  /** İmsak (imsak) */
  imsak: string
  /** Güneş (güneşin doğuşu) */
  gunes: string
  /** Öğle (zuhr) */
  ogle: string
  /** İkindi (asr) */
  ikindi: string
  /** Akşam (mağrib) */
  aksam: string
  /** Yatsı (ışa) */
  yatsi: string
  /** Miladi tarih (örn. "06-07-2026") */
  date: string
  /** Hicri tarih (örn. "21-01-1448") */
  hijriDate: string
  /** Unix timestamp */
  timestamp: number
}

/** Vakit string alanlarını seç (date/hijriDate/timestamp hariç) */
export type VakitString = Pick<PrayerTimes, VakitName>

/** Şehir bilgisi */
export interface City {
  /** Benzersiz ID (slug, örn. "istanbul") */
  id: string
  /** Görünen ad (örn. "İstanbul") */
  name: string
  /** İl merkezinin enlemi */
  lat: number
  /** İl merkezinin boylamı */
  lng: number
}

/** Şu anki vakit bilgisi */
export interface CurrentPrayer {
  /** Vakit adı */
  name: VakitName
  /** Vakit saati */
  time: string
  /** Sonraki vakte kalan süre (dakika) */
  remaining: number
  /** Sonraki vakit */
  next: { name: VakitName; time: string }
}

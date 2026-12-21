# pray-time-tr 🇹🇷

[![npm version](https://img.shields.io/npm/v/pray-time-tr)](https://www.npmjs.com/package/pray-time-tr)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D18-brightgreen)](package.json)

Türkiye için namaz vakitleri paketi. **Diyanet İşleri Başkanlığı** metodunu kullanır. Vakitler cihazda hesaplanır: internet gerekmez, sıfır bağımlılık.

## Kurulum

```sh
npm install pray-time-tr
```

## Kullanım

### Tüm şehirler

```ts
import { cities } from 'pray-time-tr'

const list = cities()
// [{ id: 'istanbul', name: 'İstanbul', lat: 41.012, lng: 28.968 }, ...] — 81 şehir
```

### Bugünün vakitleri

```ts
import { getToday } from 'pray-time-tr'

const t = await getToday('istanbul')
// {
//   imsak:    '03:33',
//   gunes:    '05:31',
//   ogle:     '13:14',
//   ikindi:   '17:13',
//   aksam:    '20:46',
//   yatsi:    '22:35',
//   date:     '06-07-2026',
//   hijriDate: '21-01-1448',
//   timestamp: 1783310400,
// }
```

### Belirli bir tarih

```ts
import { getTimes } from 'pray-time-tr'

const t = await getTimes('ankara', '25-12-2026') // DD-MM-YYYY
```

### Şu anki vakit

```ts
import { getToday, getCurrent } from 'pray-time-tr'

const today = await getToday('izmir')
const cur = getCurrent(today)
// { name: 'yatsi', time: '22:26', remaining: 248, next: { name: 'imsak', time: '03:49' } }
```

### Aylık takvim

```ts
import { getMonth } from 'pray-time-tr'

const month = await getMonth('bursa', 1, 2026) // Ocak 2026
```

## API

| Fonksiyon | Açıklama |
|-----------|----------|
| `cities()` | 81 şehri döndürür |
| `getToday(cityId)` | Bugünün vakitlerini getirir |
| `getTimes(cityId, date)` | Belirtilen tarihin vakitlerini getirir |
| `getMonth(cityId, month?, year?)` | Aylık takvim getirir |
| `getCurrent(times)` | Şu anki vaktin adını, saatini ve kalan süreyi hesaplar |

## Geliştirme

```sh
npm install       # bağımlılıkları yükle
npm run build     # TypeScript derle
npm test          # testleri çalıştır
```

## Hesaplama

Vakitler güneşin konumundan hesaplanır (`src/calc.ts`):

| | İmsak | Güneş | Öğle | İkindi | Akşam | Yatsı |
|---|---|---|---|---|---|---|
| Güneş açısı | 18° | 0,833° | – | gölge ×1 | 0,833° | 17° |
| Temkin (dk) | 0 | −7 | +4,98 | +4,02 | +7 | 0 |

- Güneş konumu, Diyanet'teki gibi günün 00:00 UTC anı için bir kez hesaplanır; sonuç en yakın dakikaya yuvarlanır.
- 81 ilin 2025–2027 arasındaki 529.980 vaktinin tamamı Diyanet arşiviyle birebir aynıdır. Diğer yıllarda yuvarlama sınırına denk gelen tek tük vakitler 1 dakika sapabilir.
- Vakitler il merkezleri içindir. İlçelerde birkaç dakika farklı olabilir.
- Hicri tarih Ümmü'l-Kura takvimine göredir; bazı aylarda Diyanet takviminden 1 gün sapabilir.

## Lisans

MIT — [Onur Ege](https://github.com/onurege3467)

# pray-time-tr 🇹🇷

[![npm version](https://img.shields.io/npm/v/pray-time-tr)](https://www.npmjs.com/package/pray-time-tr)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D18-brightgreen)](package.json)

Türkiye için namaz vakitleri paketi. **Diyanet İşleri Başkanlığı** metodunu kullanır, sıfır bağımlılık.

## Kurulum

```sh
npm install pray-time-tr
```

## Kullanım

### Tüm şehirler

```ts
import { cities } from 'pray-time-tr'

const list = cities()
// [{ id: 'istanbul', name: 'İstanbul' }, ...] — 81 şehir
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

## Veri Kaynağı

[Aladhan Prayer Times API](https://aladhan.com/prayer-times-api) — Diyanet İşleri Başkanlığı metodu (method 13).

## Lisans

MIT — [Onur Ege](https://github.com/onurege3467)

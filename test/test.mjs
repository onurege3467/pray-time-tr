import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { cities, getTimes, getToday, getMonth, getCurrent } from '../dist/esm/index.js'

const ISTANBUL = 'istanbul'
const VAKITLER = ['imsak', 'gunes', 'ogle', 'ikindi', 'aksam', 'yatsi']

// Paket internete çıkmamalı: her fetch çağrısı testi düşürür
globalThis.fetch = () => { throw new Error('Ağ çağrısı yapıldı') }

// Diyanet'in yayımladığı vakitler: 81 il × 4 gün
const DIYANET = JSON.parse(readFileSync(new URL('./diyanet.json', import.meta.url)))

const dk = (s) => s.split(':').reduce((h, m) => h * 60 + Number(m), 0)

describe('referans vakitler', () => {
  it('81 ilde Diyanet ile dakikası dakikasına aynı olmalı', async () => {
    assert.equal(Object.keys(DIYANET).length, 81)
    for (const [sehir, gunler] of Object.entries(DIYANET)) {
      for (const [tarih, beklenen] of Object.entries(gunler)) {
        const pt = await getTimes(sehir, tarih)
        assert.equal(VAKITLER.map((v) => pt[v]).join(' '), beklenen, `${sehir} ${tarih}`)
      }
    }
  })

  it('tüm şehirlerde yıl boyu sıralı ve geçerli vakit üretmeli', async () => {
    for (const { id } of cities()) {
      for (let ay = 1; ay <= 12; ay++) {
        for (const pt of await getMonth(id, ay, 2028)) {
          const m = VAKITLER.map((v) => dk(pt[v]))
          assert.ok(m.every((x, i) => Number.isFinite(x) && (i === 0 || x > m[i - 1])), `${id} ${pt.date}`)
        }
      }
    }
  })
})

describe('cities()', () => {
  it('81 şehir döndürmeli', () => {
    const list = cities()
    assert.equal(list.length, 81)
    assert.ok(list.find(c => c.id === 'istanbul'))
    assert.ok(list.find(c => c.id === 'ankara'))
  })
})

describe('getToday()', () => {
  it('İstanbul için bugünkü vakitleri getirmeli', async () => {
    const pt = await getToday(ISTANBUL)
    assert.ok(pt.imsak)
    assert.ok(pt.gunes)
    assert.ok(pt.ogle)
    assert.ok(pt.ikindi)
    assert.ok(pt.aksam)
    assert.ok(pt.yatsi)
    assert.match(pt.date, /\d{2}-\d{2}-\d{4}/)
    assert.match(pt.hijriDate, /\d{2}-\d{2}-\d{4}/)
    assert.equal(typeof pt.timestamp, 'number')
  })
})

describe('getTimes()', () => {
  it('belirtilen tarih için vakit getirmeli', async () => {
    const pt = await getTimes(ISTANBUL, '01-07-2026')
    assert.ok(pt.imsak)
    assert.ok(pt.aksam)
    assert.equal(pt.date, '01-07-2026')
  })

  it('geçersiz şehir için hata fırlatmalı', async () => {
    await assert.rejects(() => getTimes('yokyer'), /Geçersiz şehir/)
  })

  it('geçersiz tarih için hata fırlatmalı', async () => {
    for (const d of ['31-02-2026', '2026-07-01', 'abc']) {
      await assert.rejects(() => getTimes(ISTANBUL, d), /Geçersiz tarih/)
    }
  })
})

describe('getMonth()', () => {
  it('ayın tüm günlerini getirmeli', async () => {
    const ay = await getMonth(ISTANBUL, 2, 2028)
    assert.equal(ay.length, 29)
    assert.equal(ay[0].date, '01-02-2028')
    assert.equal(ay[28].date, '29-02-2028')
  })
})

describe('getCurrent()', () => {
  it('geçerli vakit bilgisi döndürmeli', async () => {
    const today = await getToday(ISTANBUL)
    const cur = getCurrent(today)
    assert.ok(['imsak', 'gunes', 'ogle', 'ikindi', 'aksam', 'yatsi'].includes(cur.name))
    assert.ok(cur.time)
    assert.equal(typeof cur.remaining, 'number')
    assert.ok(['imsak', 'gunes', 'ogle', 'ikindi', 'aksam', 'yatsi'].includes(cur.next.name))
    assert.ok(cur.next.time)
  })
})

console.log('\n=== Bugünün vakitleri ===')
const t = await getToday(ISTANBUL)
console.log(`İstanbul · ${t.date} (Hicri: ${t.hijriDate})`)
console.log(`İmsak: ${t.imsak} · Güneş: ${t.gunes} · Öğle: ${t.ogle} · İkindi: ${t.ikindi} · Akşam: ${t.aksam} · Yatsı: ${t.yatsi}`)

const cur = getCurrent(t)
console.log(`\nŞu an: ${cur.name} (${cur.time})`)
console.log(`Sonraki: ${cur.next.name} (${cur.next.time}) — ${cur.remaining} dk kaldı`)

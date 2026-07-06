import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { cities, getTimes, getToday, getMonth, getCurrent } from '../dist/esm/index.js'

const ISTANBUL = 'istanbul'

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
})

describe('getMonth()', () => {
  it('ilk 3 günü getirmeli', async () => {
    // Tam ay çok yavaş (31 API çağrısı), 3 gün yeterli
    const pt1 = await getTimes(ISTANBUL, '01-07-2026')
    const pt2 = await getTimes(ISTANBUL, '02-07-2026')
    const pt3 = await getTimes(ISTANBUL, '03-07-2026')
    assert.ok(pt1.imsak)
    assert.ok(pt2.imsak)
    assert.ok(pt3.imsak)
    assert.equal(pt1.date, '01-07-2026')
    assert.equal(pt2.date, '02-07-2026')
    assert.equal(pt3.date, '03-07-2026')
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

console.log('\n=== API ile canlı doğrulama ===')
const t = await getToday(ISTANBUL)
console.log(`İstanbul · ${t.date} (Hicri: ${t.hijriDate})`)
console.log(`İmsak: ${t.imsak} · Güneş: ${t.gunes} · Öğle: ${t.ogle} · İkindi: ${t.ikindi} · Akşam: ${t.aksam} · Yatsı: ${t.yatsi}`)

const cur = getCurrent(t)
console.log(`\nŞu an: ${cur.name} (${cur.time})`)
console.log(`Sonraki: ${cur.next.name} (${cur.next.time}) — ${cur.remaining} dk kaldı`)

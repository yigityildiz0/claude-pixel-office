// Karakterlerin anlamı: her etkinlik bir harekete, her hareket bir poza bağlı. (Pozların çizimi maskot-dunya.test.ts'te sınanır.)
import { expect } from 'claude-code/testing'
import { test } from './zaman'
import { ACT_LABEL, actView, hareketOf } from '../hooks/activities'
import { ACTS } from '../hooks/activity-data'
import { MASKOTLAR as GENEL } from '../hooks/maskot-genel'
import { POZLAR, TUVAL } from '../hooks/maskot-ortak'
import { MASKOTLAR as YEREL } from '../hooks/maskotlar'
import { type HareketAdi, TEPKI_POZU } from '../hooks/turler'
import { yuz } from '../hooks/yuz'
import type { Activity, Worker } from '../types'

const N = 1_766_000_000_000
const isci = (o: Partial<Worker> = {}): Worker => ({ id: 'w1', n: 0, name: 'Ajan', role: 'Ajan', task: '', color: '#D97757', seat: 0, activity: 'writing', bubble: '', detail: '', tools: 1, tokensOut: 0, since: N, joinedAt: N - 60_000, model: 'claude-opus-5-6', ...o })

test('v3 anlam: her etkinlik bir harekete ve Türkçe etikete bağlı; kullanıcıyı bekleyen ne kahve içer ne uyur', () => {
  expect(Object.keys(ACTS)).toHaveLength(93)
  for (const e of Object.values(ACTS)) {
    // 'dinlen' olağan duruştur; öteki her hareketin karakterde ayrı pozu vardır
    expect([e.id, e.hareket === 'dinlen' || e.hareket in TEPKI_POZU]).toEqual([e.id, true])
    if (e.role === 'ana' || e.role === 'varyant') expect([e.id, typeof ACT_LABEL[e.id]]).toEqual([e.id, 'string'])
  }
  const bak = (o: Partial<Worker>, now = N + 5000, turBitti?: number) => {
    const w = isci(o)
    return hareketOf(w, actView(w, { now, isBoss: w.id === 'boss', teamBusy: 0, criticBusy: false }), now, turBitti)
  }
  // bekleyişin nedeni kartı seçer; yardımcı ve arka plan kullanıcıya dönmez
  const neden = (kind: string) => bak({ activity: 'waiting', wait: { kind, at: N } } as Partial<Worker>).h
  expect(['izin', 'soru', 'plan', 'yardimci', 'arka-plan'].map(neden)).toEqual(['izin', 'soru', 'plan', 'bekle', 'bekle'])
  expect(bak({ activity: 'waiting' }).h).toBe('izin')
  expect(bak({ activity: 'waiting', tool: 'AskUserQuestion' }).h).toBe('soru')
  // saklı etkinlik, uzun bekleyiş, patron: hiçbiri kartı indirmez
  for (const id of ['w1', 'boss']) {
    for (const act of [undefined, { id: 'coffee-break', at: N, seen: N }, { id: 'nap-zzz', at: N, seen: N }, { id: 'type-fast', at: N, seen: N }]) {
      for (const gecen of [0, 60_000, 3_600_000]) {
        const w = isci({ id, activity: 'waiting', act })
        const v = actView(w, { now: N + gecen, isBoss: id === 'boss', teamBusy: 2, criticBusy: false })
        expect(hareketOf(w, v, N + gecen).h).toBe('izin')
        expect(['coffee-break', 'nap-zzz']).not.toContain(v.main?.id)
      }
    }
  }
  // iş türü hareketi seçer
  const cift: Array<[Activity, HareketAdi]> = [['writing', 'yaz'], ['answering', 'yaz'], ['reading', 'oku'], ['web', 'ara'], ['running', 'calistir'], ['thinking', 'dusun'], ['planning', 'dusun'], ['compacting', 'dusun'], ['done', 'bitti'], ['failed', 'hata'], ['idle', 'dinlen']]
  for (const [a, h] of cift) expect([a, bak({ activity: a }).h]).toEqual([a, h])
  // işi verir, sonra yardımcısını bekler
  expect(bak({ activity: 'delegating' }, N + 300).h).toBe('ver')
  expect(bak({ activity: 'delegating' }, N + 900).h).toBe('bekle')
  // kutlama yalnız bütün iş bitince, kısa; tek ajanın bitişinde değil
  expect(bak({ activity: 'done' }, N + 500).h).toBe('bitti')
  expect(bak({ activity: 'idle' }, N + 500, N).h).toBe('kutla')
  expect(bak({ activity: 'idle' }, N + 5000, N).h).toBe('dinlen')
  expect(bak({ activity: 'waiting' }, N + 500, N).h).toBe('izin')
  // uzun sessizlik
  expect(bak({ activity: 'idle', idleSince: N }, N + 600_000).h).toBe('uyu')
})

test('kim kimdir: on bir karakter ilk bakışta ayrılır: dış çizgisi de renkleri de başkadır; iki kopyada da', () => {
  for (const takim of [YEREL, GENEL]) {
    const dis = Object.values(takim).map(m => m.ciz('dur').p.map(c => (c ? 1 : 0)).join(''))
    expect(new Set(dis).size).toBe(Object.keys(takim).length)
    expect(new Set(Object.values(takim).map(m => JSON.stringify(m.renk))).size).toBe(Object.keys(takim).length)
  }
})

test('her karakterde hâl duruştan okunur: çalışan, düşünen, seslenen, sevinen, takılan ve uyuyan ayrı resimdir; hepsi tuvalin içinde', () => {
  for (const [ad, m] of [...Object.entries(YEREL), ...Object.entries(GENEL)]) {
    const kare = (p: (typeof POZLAR)[number]): string => m.ciz(p).p.join(',')
    expect([ad, new Set((['dur', 'yaz1', 'yaz2', 'dusun', 'el2', 'sevin', 'takil', 'uyu', 'kahve', 'oku', 'yan1', 'arka1'] as const).map(kare)).size]).toEqual([ad, 12])
    for (const p of POZLAR) expect([ad, p, m.ciz(p).w, m.ciz(p).h, m.ciz(p).p.length]).toEqual([ad, p, TUVAL, TUVAL, TUVAL * TUVAL])
  }
})

test('listedeki yüz odadaki karakterdir: hâli değişince yüzü de değişir, patron taçlıdır', () => {
  const a = yuz(isci(), 36, N)
  expect(a).toContain('width="36" height="36"')
  expect(yuz(isci({ activity: 'waiting', wait: { kind: 'izin', at: N } } as Partial<Worker>), 36, N)).not.toBe(a)
  expect(yuz(isci({ via: 'gpt' }), 36, N)).not.toBe(a)
  expect(yuz(isci({ id: 'boss' }), 36, N)).not.toBe(a)
  // aynı hâl aynı resimdir: liste boş yere yenilenmez
  expect(yuz(isci({ id: 'w2' }), 36, N + 60_000)).toBe(a)
})

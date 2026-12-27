// 4.2: odanın okunurluğu: hafta yazıları, saat, kırbaç, balonun yeri, gösteri notu.
import { expect } from 'claude-code/testing'
import { DILLER, setLang } from '../hooks/dil'
import { SURPRIZLER, surprizOf } from '../hooks/defter'
import { hamSahne, hudSvg } from '../hooks/hud'
import { MASKOTLAR as GENEL } from '../hooks/maskot-genel'
import { MASKOTLAR as YEREL } from '../hooks/maskotlar'
import { UST } from '../hooks/oda-plan'
import { ilerlet } from '../hooks/oda-yol'
import { ESYA_KIRBAC, ESYA_SOZU, KIRBAC_SOZU } from '../hooks/sozler'
import { esyaSozu } from '../hooks/tepki'
import { bolgeler, yama } from '../hooks/yama'
import type { Usage, Worker } from '../types'
import { test } from './zaman'

const N = Date.UTC(2026, 11, 22, 11, 24, 0)
const isci = (o: Partial<Worker>): Worker => ({ n: 1, id: 'x', name: 'x', role: 'x', kind: 'subagent', activity: 'writing', since: N - 60_000, joinedAt: N - 600_000, model: 'claude-opus-5-6', bubble: '', ...o }) as Worker
const ekip = (n: number): Worker[] => [isci({ id: 'boss', n: -1, name: 'Patron', role: 'Patron', activity: 'thinking' }), ...Array.from({ length: n }, (_, i) => isci({ id: `a${i}`, n: i, name: `Yazılımcı ${i + 1}` }))]
const usage = { ctxPct: 46, at: N, history: [], limits: [{ kind: 'seven_day', pct: 62, resetsAt: new Date(N + 4 * 86_400_000).toISOString() }] } as unknown as Usage
const oda = (n: number, W: number, H: number, motion = true) => {
  const g = { workers: ekip(n), usage, turn: { active: true, startedAt: N, steps: 1, turns: 1 }, now: N, motion, width: W, fill: H }
  const { gelenler, ...sahne } = hamSahne(g as never)

  return { ...g, bellek: ilerlet(undefined, sahne, gelenler, N, false) } as never as Parameters<typeof yama>[0] & { bellek: Parameters<typeof yama>[1] }
}
const sayi = (s: string): number => Number(s)
const yazilar = (svg: string) => [...svg.matchAll(/<text x="([\d.]+)" y="([\d.]+)"[^>]*>([^<]*)</g)].map(m => ({ x: sayi(m[1]!), y: sayi(m[2]!), s: m[3]! }))

test('4.2: "Şimdi" iğnenin yanından ayrılmaz; saatin altında saat yazar', () => {
  setLang('tr')
  let gorulen = 0
  for (const [W, H] of [[340, 480], [500, 520], [760, 520], [1144, 834], [1500, 900]] as const) {
    const g = oda(8, W, H)
    const L = g.bellek.plan
    const y = yazilar(hudSvg(g as never).svg)
    const c = [...L.duvar, ...(L.pano?.kalemler ?? [])].find(q => q.tur === 'cizelge')!
    // haftanın 3/7'si geçti
    const igne = (c.x + 5.5 + Math.round((3 / 7) * (c.w - 13))) * L.k
    const s = y.find(q => q.s === 'Şimdi')
    if (s) { gorulen++; expect([W, Math.abs(s.x - igne) <= 5 * L.k + 20]).toEqual([W, true]) }
    expect(y.some(q => q.s === 'Saat')).toBe(false)
    if (L.duvar.some(q => q.tur === 'saat')) expect(y.some(q => /^[0-9][0-9]:[0-9][0-9]$/.test(q.s))).toBe(true)
  }
  expect(gorulen).toBeGreaterThanOrEqual(4)
})

test('4.2 kırbaç: her eşyanın beş dilde kırbaç sözü var; eşya sürprizleri kaybolmaz; patronun en az beş sözü var', () => {
  for (const ad of Object.keys(ESYA_SOZU)) {
    expect([ad, new Set(ESYA_KIRBAC[ad]).size]).toEqual([ad, 5])
    for (const dil of DILLER) { setLang(dil); expect(esyaSozu({ hedef: `esya:${ad}#1`, tur: 'kirbac', no: 0, at: N, n: 1 })[0]!.length).toBeGreaterThan(3) }
  }
  setLang('tr')
  expect(KIRBAC_SOZU.patron.length).toBeGreaterThanOrEqual(5)
  expect(surprizOf({ hedef: 'esya:su#1', tur: 'kirbac', n: 5 })).not.toBe('istifa')
  expect(surprizOf({ hedef: 'esya:su#1', tur: 'kirbac', n: 4 })).toBe('balik')
  expect(SURPRIZLER.length).toBe(16)
})

test('4.2 kırbaç: elde de dokunulan yerler aynıdır, eşyada şaklar; irkilen, takılan gibi görünmez', () => {
  const g = oda(8, 760, 520)
  const ad = (k: boolean) => bolgeler(g.bellek, g, k).flat().map(z => z.hedef)
  expect(ad(true)).toEqual(ad(false))
  const z = bolgeler(g.bellek, g, true).flat().find(q => q.hedef.startsWith('esya:mutfak'))!
  const y = (tur: 'esya' | 'kirbac') => yama(g, g.bellek, z, { hedef: z.hedef, tur, no: 0, at: N - 100, n: 1 }, N).svg
  expect(y('kirbac')).toContain('#A8713C')
  expect(y('esya')).not.toContain('#A8713C')
  const kisi = bolgeler(g.bellek, g, true).flat().find(q => q.kisi === 'a1')!
  const vurulan = yama(g, g.bellek, kisi, { hedef: kisi.hedef, tur: 'kirbac', no: 0, at: N - 100, n: 1 }, N).svg
  expect(vurulan).toContain('-irkil"')
  expect(vurulan).not.toContain('-takil"')
  for (const M of [...Object.values(YEREL), ...Object.values(GENEL)]) expect(M.ciz('irkil').p.join('') === M.ciz('takil').p.join('')).toBe(false)
})

test('4.2 balon: duvar yazılarını ve konuşanın yüzünü örtmez', () => {
  for (const [n, W, H] of [[8, 760, 520], [12, 340, 480], [12, 1144, 834]] as const) {
    const g = oda(n, W, H)
    const L = g.bellek.plan
    for (const id of ['boss', 'a0', 'a1', 'a5']) {
      const z = bolgeler(g.bellek, g, false).flat().find(q => q.kisi === id)
      const q = id === 'boss' ? L.yerler.find(p => p.tur === 'patron') : L.yerler.find(p => p.kisi?.id === id)
      if (!z || !q) continue
      const y = yama(g, g.bellek, z, { hedef: z.hedef, tur: 'soz', no: 0, at: N - 100, n: 1 }, N)
      for (const t of y.kutular) {
        expect([n, W, id, 'duvar', t.y >= L.duvarH * L.k]).toEqual([n, W, id, 'duvar', true])
        const cx = (q.x + q.w / 2) * L.k
        const yuzde = t.x < cx + 14 * L.k && t.x + t.w > cx - 14 * L.k && t.y < q.y * L.k && t.y + t.h > (q.y - UST) * L.k
        expect([n, W, id, 'yüz', yuzde]).toEqual([n, W, id, 'yüz', false])
      }
    }
  }
})

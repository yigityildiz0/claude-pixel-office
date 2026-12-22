// 4.0: tek oda, kuş bakışı. Yerleşim, yürüyüş, kapı, masalar, duvardaki sözler ve ani değişimler burada sınanır.
import { expect } from 'claude-code/testing'
import type { Usage, Worker } from '../types'
import { pushEvWithRules, applyLoop } from '../hooks/activities'
import { DILLER, setLang } from '../hooks/dil'
import { EN_UZUN, type Hud, type HudInput, SVG_NODES, hamSahne, hudSvg, useHudTheme } from '../hooks/hud'
import { svgNodes } from '../hooks/hareket'
import { ISLER } from '../hooks/masa'
import { MASA_UST, masa } from '../hooks/oda-esya'
import { type Durum, type OdaPlan, UST } from '../hooks/oda-plan'
import { type Evre, isikOf } from '../hooks/oda-renk'
import { type OdaBellek, type OdaGelen, YURUYEN, baslangici, bitisi, ilerlet, kapiKonum, konumAt, yerKonum } from '../hooks/oda-yol'
import { test } from './zaman'

const N = Date.UTC(2026, 11, 22, 11, 24, 0)
const GUN = 86_400_000
const ADLAR = ['Yazılımcı', 'Dedektif', 'Test Mühendisi', 'Codex', 'Değerlendirici', 'Antigravity', 'Planlamacı', 'Harici']
const HALLER: Array<Partial<Worker>> = [
  { duty: 'builder', activity: 'writing', screen: { kind: 'file-write', label: 'layout.ts', at: N } },
  { duty: 'explorer', activity: 'reading', screen: { kind: 'file-read', label: 'uzun-bir-dosya-adi.tsx', at: N } },
  { duty: 'evaluator', activity: 'running', screen: { kind: 'cmd', label: 'npm test', at: N } },
  { duty: 'critic', activity: 'thinking', kind: 'external', via: 'gpt', model: 'gpt-6.1-sol' },
  { duty: 'general', activity: 'done', endedAt: N - 20_000 },
  { duty: 'general', activity: 'failed', fault: 'zaman-asimi', kind: 'external', via: 'agy', model: 'gemini-4-argon' },
  { duty: 'planner', activity: 'waiting', wait: { kind: 'izin', tool: 'Bash', at: N - 60_000 } },
  { duty: 'general', activity: 'running', kind: 'external', via: 'harici', model: 'glm-5.3' },
]
const kur = (o: Partial<Worker>): Worker => ({
  id: 'x', n: 0, name: 'Yazılımcı', role: 'general-purpose', task: '', color: '#6A9BCC', seat: 0, activity: 'writing', bubble: '', detail: '', tools: 3, tokensOut: 0,
  since: N - 120_000, joinedAt: N - 540_000, model: 'claude-opus-5-6', ...o,
})
const patron = (o: Partial<Worker> = {}): Worker => kur({ id: 'boss', n: -1, name: 'Patron', role: 'Patron', activity: 'thinking', ...o })
const ekip = (n: number, o: (i: number) => Partial<Worker> = () => ({})): Worker[] => [
  patron(),
  ...Array.from({ length: n }, (_, i) => kur({ id: `a${i}`, n: i, name: i < 8 ? (ADLAR[i] as string) : `${ADLAR[i % 8]} ${1 + (i >> 3)}`, ...HALLER[i % 8], ...o(i) })),
]
const kullanim = (kalan: number | null, gecen = 0.45, o: Partial<Usage> = {}): Usage =>
  ({
    ctxPct: 46, ctxTokens: 460_000, ctxWindow: 1_000_000, usd: 1, at: N, history: [],
    limits: kalan === null ? [] : [{ kind: 'seven_day', pct: 100 - kalan, resetsAt: new Date(N + (1 - gecen) * 7 * GUN).toISOString() }],
    ...o,
  }) as unknown as Usage
const turn = { active: true, startedAt: N, steps: 1, turns: 1, plan: { done: 3, total: 7 } }
const girdi = (workers: Worker[], W: number, H: number, o: Partial<HudInput> = {}): HudInput => ({ workers, usage: kullanim(60), turn, now: N, motion: false, width: W, fill: H, ...o })
const ciz = (workers: Worker[], W: number, H: number, o: Partial<HudInput> = {}): Hud => hudSvg(girdi(workers, W, H, o))
type Kutu = { x: number; y: number; w: number; h: number; ad: string }
const biner = (a: Kutu, b: Kutu): boolean => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h

/** Odanın eşyası, masası ve kişisi: taşan ya da binen her şey bir cümledir. */
function kusurlar(L: OdaPlan): string[] {
  const out: string[] = []
  const boy = MASA_UST + L.on + 2
  const yer: Kutu[] = [
    ...L.yerler.filter(q => q.tur !== 'banko').map(q => ({ x: q.x, y: q.y, w: q.w, h: q.tur === 'kanepe' ? 10 + L.on : boy, ad: `${q.tur} ${q.sira}` })),
    ...L.bankolar.map((q, i) => ({ ...q, h: boy, ad: `banko ${i}` })),
  ]
  const hepsi = [...yer, ...L.esyalar.map(e => ({ x: e.x, y: e.y - e.h, w: e.w, h: e.h, ad: e.ad }))]
  hepsi.forEach((a, i) => {
    if (a.x < 4 || a.x + a.w > L.w - 4 || a.y < 0 || a.y + a.h > L.h - 3) out.push(`${a.ad} taşıyor`)
    for (const b of hepsi.slice(i + 1)) if (biner(a, b)) out.push(`${a.ad} / ${b.ad} biniyor`)
  })
  // kimsenin başı bir üst sıranın masasına girmez, kimse duvara çizilmez
  for (const q of L.yerler) {
    if (!q.kisi || q.tur === 'patron') continue
    if (q.y - UST < L.duvarH - 6) out.push(`${q.kisi.id} duvarda`)
    for (const p of yer) if (p.y + p.h - 2 > q.y - 25 && p.y + p.h <= q.y && p.x < q.x + q.w && q.x < p.x + p.w) out.push(`${q.kisi.id} başı ${p.ad} üstünde`)
  }
  for (const l of [L.duvar, L.pano?.kalemler ?? []])
    l.forEach((q, i) => {
      if (q.x < 4 || q.x + q.w > L.w - 4) out.push(`duvarda ${q.tur} taşıyor`)
      const once = l[i - 1]
      if (once && once.x + once.w > q.x) out.push(`duvarda ${once.tur} / ${q.tur} biniyor`)
    })

  return out
}
const yaziKusuru = (h: Hud): string[] => {
  const out: string[] = []
  h.yazilar.forEach((a, i) => {
    if (a.x < 0 || a.x + a.w > h.width + 0.5 || a.y < 0 || a.y + a.h > h.height) out.push(`taşan: ${a.s}`)
    for (const b of h.yazilar.slice(i + 1)) if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) out.push(`binen: ${a.s} / ${b.s}`)
  })

  return out
}
/** Resmin kendisi sağlam mı: boyu sınırda, her başvuru tanımlı, hesap artığı yok. */
const resimKusuru = (h: Hud): string[] => {
  const out: string[] = []
  if (h.svg.length >= EN_UZUN) out.push(`uzunluk ${h.svg.length}`)
  if (/NaN|undefined|Infinity/.test(h.svg)) out.push('hesap artığı')
  const var_ = new Set([...h.svg.matchAll(/ id="([^"]+)"/g)].map(m => m[1]))
  for (const m of h.svg.matchAll(/(?:href="#|url\(#)([^")]+)/g)) if (!var_.has(m[1])) out.push(`tanımsız ${m[1]}`)

  return [...new Set(out)]
}
const SAYILAR = [0, 1, 2, 7, 20, 40, 60, 100, 150]
const ENLER = [280, 320, 400, 520, 640, 760, 1100, 1520, 2000]

// ——— yerleşim ————————————————————————————————————————————————————

test('K3 + K13: 0-150 ajan × 280-2000 px × üç boy: hiçbir eşya, masa ve kişi binmez, taşmaz; oda paneli doldurur, herkesin yeri vardır', { timeoutMs: 120_000 }, () => {
  const kotu: string[] = []
  let adet = 0
  for (const n of SAYILAR)
    for (const W of ENLER)
      for (const H of [360, 560, 900])
        for (const kip of ['karışık', 'hepsi bekler', 'hepsi boşta'] as const) {
          const w = ekip(n, () => (kip === 'hepsi bekler' ? { activity: 'waiting', wait: { kind: 'izin', tool: 'Bash', at: N - 60_000 }, fault: undefined, endedAt: undefined } : kip === 'hepsi boşta' ? { activity: 'idle', fault: undefined, endedAt: undefined } : {}))
          const { gelenler, ...oda } = hamSahne(girdi(w, W, H))
          const L = ilerlet(undefined, oda, gelenler, N, false).plan
          const ad = `${n} ajan ${W}×${H} ${kip}`
          adet++
          for (const k of kusurlar(L)) kotu.push(`${ad}: ${k}`)
          // panelin eni tam dolar; boyu ya dolar ya kalabalıkta uzar (panel kayar)
          if (L.W !== W || L.H < H || L.k < 1 || L.k !== Math.floor(L.k) || W - L.w * L.k >= L.k) kotu.push(`${ad}: oda ${L.w * L.k}×${L.H}, ölçek ${L.k}`)
          const oturan = new Set(L.yerler.filter(q => q.kisi && q.tur !== 'ayrilmis').map(q => q.kisi?.id))
          if (oturan.size !== n) kotu.push(`${ad}: ${oturan.size} kişi görünüyor`)
        }
  expect(kotu.slice(0, 12), `${kotu.length}`).toEqual([])
  expect(adet).toBe(SAYILAR.length * ENLER.length * 9)
})

test('K3: iki temada, 0-150 ajanla çizilen resimde yazı binmez, taşmaz; resim motorun sınırındadır', { timeoutMs: 120_000 }, () => {
  const kotu: string[] = []
  let en = 0
  for (const tema of ['dark', 'light'] as const) {
    useHudTheme(tema)
    for (const n of SAYILAR)
      for (const [W, H] of [[280, 420], [520, 560], [760, 560], [1100, 760], [2000, 900]] as const)
        for (const motion of [true, false]) {
          const h = ciz(ekip(n), W, H, { motion })
          en = Math.max(en, h.svg.length)
          for (const k of [...yaziKusuru(h), ...resimKusuru(h)]) kotu.push(`${tema} ${n} ${W}×${H} ${motion ? 'canlı' : 'durgun'}: ${k}`)
          if (n <= 40 && svgNodes(h.svg) > SVG_NODES) kotu.push(`${tema} ${n} ${W}×${H}: ${svgNodes(h.svg)} öğe`)
        }
  }
  expect(kotu.slice(0, 12), `${kotu.length}`).toEqual([])
  expect(en).toBeLessThan(EN_UZUN)
})

test('K3: en dar panelde de (236 px) oda tamdır; sekiz ajanın adı okunur', () => {
  for (const W of [236, 280, 320]) {
    const w = ekip(8)
    const h = ciz(w, W, 560)
    expect([W, yaziKusuru(h), resimKusuru(h)]).toEqual([W, [], []])
    for (const k of w) expect(h.yazilar.some(y => y.s === k.name || (y.s.endsWith('…') && k.name.startsWith(y.s.slice(0, 5)))), `${W} ${k.name}`).toBe(true)
  }
})

// ——— yürüyüş ve kapı ————————————————————————————————————————————————

const SOZLER = hamSahne(girdi(ekip(1), 760, 560)).yazi
const gelen = (id: string, n: number, durum: Durum = 'calisiyor'): OdaGelen => ({ id, n, ad: id, arac: 'kod', maskot: 'claude', durum, ...(durum === 'bos' ? { bosta: true } : {}) })
type Yer = { x: number; y: number } | 'disarida' | undefined
/** Kişinin o anda odadaki yeri: yolda, yerinde, kapının dışında ya da hiç. */
function yeri(b: OdaBellek, id: string, t: number): Yer {
  const q = b.kisi.get(id) ?? b.giden.get(id)
  if (!q) return undefined
  const c = konumAt(q.yol, t)
  if (c) return { x: c.x, y: c.y }
  if (q.yol && t < baslangici(q.yol)) return 'eski' in q && q.eski ? yerKonum(b.plan, q.eski as never) : 'disarida'
  if (!b.kisi.has(id)) return undefined

  return yerKonum(b.plan, q as never)
}
const nokta = (y: Yer): { x: number; y: number } | undefined => (typeof y === 'object' ? y : undefined)
const uzak = (a: { x: number; y: number }, b: { x: number; y: number }): number => Math.hypot(a.x - b.x, a.y - b.y)

test('K1 + K2: 1.500 rastgele olayda kimse sıçramaz; gelen kapı eşiğinde belirir, giden orada kaybolur; kimse kimsenin yerine oturmaz', { timeoutMs: 60_000 }, () => {
  let s = 7
  const r = (): number => (s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff) / 0x7fffffff
  const kotu: string[] = []
  let yuruyus = 0
  let kapida = 0
  for (const [W, H] of [[280, 560], [320, 560], [520, 600], [760, 560], [1100, 700], [1900, 900]] as const) {
    let l: OdaGelen[] = []
    let no = 0
    let once: OdaBellek | undefined
    let now = 1e6
    for (let i = 0; i < 250; i++) {
      const u = r()
      if (u < 0.34 && l.length < 60) for (let j = r() < 0.1 ? 8 : 1; j > 0; j--) l.push(gelen(`a${no}`, no++))
      else if (u < 0.55 && l.length) l.splice(Math.floor(r() * l.length), 1)
      else if (u < 0.58) l = l.slice(0, 2)
      else if (l.length) {
        const j = Math.floor(r() * l.length)
        l[j] = gelen(l[j]!.id, l[j]!.n, (['calisiyor', 'bekliyor', 'bos', 'bitti'] as const)[Math.floor(r() * 4)])
      }
      const b = ilerlet(once, { W, H, yazi: SOZLER } as never, l, now)
      const yerler = [...b.kisi.values()].map(q => q.tur + q.no)
      if (new Set(yerler).size !== yerler.length) kotu.push(`${W}: iki kişi aynı yerde`)
      for (const q of [...b.kisi.values(), ...b.giden.values()])
        for (let j = 1; j < (q.yol?.length ?? 0); j++) if (uzak({ x: q.yol![j]!.x0, y: q.yol![j]!.y0 }, { x: q.yol![j - 1]!.x1, y: q.yol![j - 1]!.y1 }) > 0.01) kotu.push(`${W}: yol kopuk`)
      for (const q of [...b.kisi.values(), ...b.giden.values()]) if (q.yol) { yuruyus++; if (bitisi(q.yol) - baslangici(q.yol) > 7000) kotu.push(`${W}: uzun yürüyüş`) }
      const ayni = [now + 50, now + 1500, now + 4000].map(t => [...b.kisi.values(), ...b.giden.values()].filter(q => konumAt(q.yol, t)).length)
      // (yolda dönen beklemez: sınır bir iki kişi aşılabilir)
      if (Math.max(...ayni) > YURUYEN + 2) kotu.push(`${W}: ${Math.max(...ayni)} kişi aynı anda yürüyor`)
      if (once)
        for (const id of new Set([...once.kisi.keys(), ...once.giden.keys(), ...b.kisi.keys(), ...b.giden.keys()])) {
          const a = yeri(once, id, now)
          const c = yeri(b, id, now)
          const [p, q] = [nokta(a), nokta(c)]
          if (p && q && b.yapi === once.yapi && uzak(p, q) > 1.6) kotu.push(`${W}: ${id} sıçradı`)
          if (p && c === undefined) { kapida++; if (uzak(p, kapiKonum(once.plan)) > 3) kotu.push(`${W}: ${id} kapının dışında kayboldu`) }
          if (!p && q) { kapida++; if (uzak(q, kapiKonum(b.plan)) > 3) kotu.push(`${W}: ${id} kapının dışında belirdi`) }
        }
      once = b
      now += r() < 0.5 ? 300 + r() * 2500 : 3000 + r() * 30_000
    }
  }
  expect(kotu.slice(0, 8), `${kotu.length}`).toEqual([])
  expect(yuruyus).toBeGreaterThan(300)
  expect(kapida).toBeGreaterThan(100)
})

test('K1: yürürken hedefi değişen kişi bulunduğu yerden döner; panelin boyu değişince oda taşınır, yürüyüş baştan başlamaz', () => {
  const oda = { W: 760, H: 560, yazi: SOZLER } as never
  const b1 = ilerlet(undefined, oda, [gelen('a', 0)], 1e6)
  const b2 = ilerlet(b1, oda, [gelen('a', 0), gelen('b', 1)], 1e6 + 1000)
  const yol = b2.kisi.get('b')?.yol
  expect(yol).toBeDefined()
  const yarida = Math.floor((baslangici(yol!) + bitisi(yol!)) / 2)
  const once = nokta(yeri(b2, 'b', yarida))!
  // yarı yolda işi biter ve çıkar: kapıya olduğu yerden yürür
  const b3 = ilerlet(b2, oda, [gelen('a', 0)], yarida)
  expect(uzak(nokta(yeri(b3, 'b', yarida))!, once)).toBeLessThan(1.6)
  expect(uzak(nokta(yeri(b3, 'b', bitisi(b3.giden.get('b')!.yol!) - 1))!, kapiKonum(b3.plan))).toBeLessThan(3)
  // boy değişti: kişi yine yoldadır ve herkes odanın içindedir
  const b4 = ilerlet(b2, { W: 520, H: 700, yazi: SOZLER } as never, [gelen('a', 0), gelen('b', 1)], yarida)
  for (const id of ['a', 'b']) {
    const q = nokta(yeri(b4, id, yarida))!
    expect(q.x > 0 && q.x < b4.plan.w && q.y > 0 && q.y < b4.plan.h).toBe(true)
  }
})

test('K13: 0 → 100 → 3 ani geçişi, aynı anda 40 giriş, tema ve boy değişimi: resim hep dolu, sağlam; kimse kaybolmaz', { timeoutMs: 60_000 }, () => {
  let b: OdaBellek | undefined
  let now = N
  const adim = (n: number, W: number, H: number, tema: 'dark' | 'light', sonra: number): Hud => {
    useHudTheme(tema)
    now += sonra
    const g = girdi(ekip(n, () => ({ joinedAt: now, activity: 'writing', wait: undefined, fault: undefined, endedAt: undefined })), W, H, { now, motion: true })
    const { gelenler, ...oda } = hamSahne(g)
    b = ilerlet(b, oda, gelenler, now)
    const h = hudSvg({ ...g, bellek: b })
    expect([n, W, tema, resimKusuru(h), yaziKusuru(h), kusurlar(h.plan)]).toEqual([n, W, tema, [], [], []])
    expect(b.kisi.size).toBe(n)
    expect(h.svg).toContain('id="claude-')

    return h
  }
  for (const [n, W, H, tema, sonra] of [
    [0, 760, 560, 'dark', 0], [100, 760, 560, 'dark', 500], [100, 760, 560, 'dark', 900], [3, 760, 560, 'dark', 300], [3, 760, 560, 'light', 200], [3, 760, 560, 'light', 70_000],
    [43, 760, 560, 'light', 100], [43, 320, 560, 'light', 100], [43, 1520, 900, 'dark', 400], [0, 1520, 900, 'dark', 100], [0, 280, 400, 'dark', 50],
  ] as const) adim(n, W, H, tema, sonra)
})

test('gelen kimsenin masasını değiştirmez; oda ancak dolunca ya da bir dakika seyrek kalınca yeniden kurulur', () => {
  const oda = { W: 760, H: 560, yazi: SOZLER } as never
  const l = Array.from({ length: 5 }, (_, i) => gelen(`a${i}`, i))
  let b = ilerlet(undefined, oda, l, 1e6)
  const masalar = (x: OdaBellek): Array<number | undefined> => l.slice(1).map(q => x.kisi.get(q.id)?.no)
  const ilk = masalar(b)
  b = ilerlet(b, oda, [...l, gelen('yeni', 9)], 1e6 + 5000)
  expect(masalar(b)).toEqual(ilk)
  b = ilerlet(b, oda, l.slice(1), 1e6 + 20_000)
  expect(masalar(b)).toEqual(ilk)
})

// ——— masalar ————————————————————————————————————————————————————

test('K4: on altı işin on altı ayrı masası var; aynı işte de kişiden kişiye çeşit, aynı kişide hep aynı masa', () => {
  const bir = (id: string, is: string): string => ciz([patron(), kur({ id, duty: 'builder', masa: { is, at: 0 } } as Partial<Worker>)], 700, 560).svg
  expect(ISLER.length).toBeGreaterThanOrEqual(16)
  expect(new Set(ISLER.map(is => bir('a', is))).size).toBe(ISLER.length)
  for (const is of ['kod', 'tasarim', 'test'] as const) expect(new Set(['a1', 'a2', 'a3', 'a4', 'a5', 'a6'].map(id => bir(id, is))).size, is).toBeGreaterThanOrEqual(2)
  expect(bir('a1', 'kod')).toBe(bir('a1', 'kod'))
})

test('oda zamanla değişir: yeni gelenin masası önce boştur, üç dakikada kişisel eşyayla dolar', () => {
  const masasi = (gecen: number): string => ciz([patron(), kur({ id: 'a', duty: 'builder', joinedAt: N - gecen, since: N - Math.min(gecen, 1000) })], 700, 560).svg
  expect(new Set([30_000, 90_000, 200_000].map(masasi)).size).toBe(3)
  expect(masasi(200_000)).toBe(masasi(540_000))
  // 4.1: uzun çalışanın yanında fincanlar birikir (10, 20, 40. dakika), sonra masa bir daha değişmez
  expect(new Set([540_000, 660_000, 1_260_000, 2_460_000].map(masasi)).size).toBe(4)
  expect(masasi(2_460_000)).toBe(masasi(36_000_000))
})

// ——— sözler ————————————————————————————————————————————————————

test('K5: beş dilde her göstergenin altında ne olduğu yazar; tek başına sayı yok', () => {
  for (const lang of DILLER) {
    setLang(lang)
    for (const [W, H] of [[280, 420], [520, 560], [1100, 760]] as const) {
      const h = ciz(ekip(4), W, H)
      const ad = `${lang} ${W}`
      for (const sayi of ['60', '46', '3/7']) expect(h.yazilar.some(y => y.s.includes(sayi) && /\p{L}{3}/u.test(y.s)), `${ad}: ${sayi}`).toBe(true)
      for (const y of h.yazilar) expect(/^[+\d\s%.,:/]+$/.test(y.s), `${ad}: ${y.s}`).toBe(false)
      // duvardaki her nesnenin altında bir söz vardır (kapı ve süs dışında)
      for (const q of [...h.plan.duvar, ...(h.plan.pano?.kalemler ?? [])]) if (!['kapi', 'tablo', 'raf'].includes(q.tur) && !(q.tur === 'pencere' && q.no > 0)) expect(q.yazi.join('').length, `${ad}: ${q.tur}`).toBeGreaterThan(0)
    }
  }
  setLang('tr')
})

test('K6: hakkın kalanı, bu hızla biteceği an ve yenilenmesi odada okunur; veri azsa ya da hiç yoksa söylenir', () => {
  const yaz = (u: Usage): string => ciz(ekip(2), 1100, 760, { usage: u }).yazilar.map(y => y.s).join(' | ')
  // hafta ortasında %38 kaldı: yetmez
  const az = yaz(kullanim(38))
  expect(az).toContain('Haftalık hak %38 kaldı')
  expect(az).toContain('Şimdi')
  expect(az).toMatch(/Bu hızla \p{L}{3} \d\d:\d\d biter/u)
  expect(az).toMatch(/\p{L}{3} \d\d:\d\d yenilenir/u)
  expect(yaz(kullanim(80))).toMatch(/Bu hızla yeter, %\d+ artar/)
  // hafta yeni başladı: tarih uydurulmaz
  const yeni = yaz(kullanim(97, 0.002))
  expect(yeni).toContain('veri az')
  expect(yeni).not.toMatch(/biter/)
  const yok = yaz(kullanim(null))
  expect(yok).toContain('ölçülmedi')
  expect(yok).not.toMatch(/yenilenir|biter/)
  // hak bitince kapıda açılış zamanı yazar
  expect(yaz(kullanim(0))).toMatch(/Hak bitti.*Açılış/)
})

test('K6: ışık gerçek saatten gelir; hak azalınca loşlaşır, bitince lambalar söner', () => {
  const saat = (h: number): Hud => ciz(ekip(2), 760, 560, { now: Date.UTC(2026, 11, 22, h - 3, 0, 0) })
  expect(['Şafak', 'Gündüz', 'Akşam', 'Gece'].map((s, i) => saat([6, 12, 18, 23][i]!).yazilar.some(y => y.s === s))).toEqual([true, true, true, true])
  expect(new Set([6, 12, 18, 23].map(h => saat(h).svg)).size).toBe(4)
  for (const evre of ['gunduz', 'aksam', 'gece', 'safak'] as Evre[])
    for (const tema of ['dark', 'light'] as const) {
      const parlak = (hak: 'normal' | 'kisik' | 'bitti'): number => { const c = Number.parseInt(isikOf(evre, tema, hak).oda.zemin.slice(1), 16); return (c >> 16) + ((c >> 8) & 255) + (c & 255) }
      expect(parlak('kisik')).toBeLessThan(parlak('normal'))
      expect(parlak('bitti')).toBeLessThan(parlak('kisik'))
      expect(isikOf(evre, tema, 'bitti').lamba).toBe(0)
    }
})

const isiklilik = (hex: string): number => {
  const c = Number.parseInt(hex.slice(1), 16)
  const [r, g, b] = [c >> 16, (c >> 8) & 255, c & 255].map(v => ((v / 255) <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)) as [number, number, number]

  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const karsitlik = (a: string, b: string): number => { const [x, y] = [isiklilik(a), isiklilik(b)].sort((p, q) => q - p) as [number, number]; return (x + 0.05) / (y + 0.05) }

test('panelin durum yazıları (bekleyen, takılan) iki temada da okunur', () => {
  for (const [yazi, zemin] of [['#F0A92E', '#1F1E1D'], ['#F0897B', '#1F1E1D'], ['#96600A', '#FAF9F5'], ['#B3372B', '#FAF9F5']] as const) expect(karsitlik(yazi, zemin)).toBeGreaterThanOrEqual(4.5)
})

test('iki temada, günün dört vaktinde ve her hak durumunda masa ve duvar yazılarının karşıtlığı en az 4,5', () => {
  const kotu: string[] = []
  for (const evre of ['gunduz', 'aksam', 'gece', 'safak'] as Evre[])
    for (const tema of ['dark', 'light'] as const)
      for (const hak of ['normal', 'kisik', 'bitti'] as const) {
        const I = isikOf(evre, tema, hak)
        for (const ton of ['ceviz', 'beyaz', 'cam', 'patron', 'takildi', 'bekliyor', 'bitti'] as const) {
          const q = masa(36, 14, ton)
          const harf = q.p[(MASA_UST + 6) * q.w + 18]!
          const zemin = I.esya[harf]!
          const yazi = ton === 'bekliyor' ? '#2E1B08' : '#FFF6E2'
          const c = karsitlik(yazi, zemin)
          if (c < 4.5) kotu.push(`${evre} ${tema} ${hak} ${ton}: ${c.toFixed(1)}`)
        }
        const d = Math.max(karsitlik('#FFF1D8', I.oda.yaziPano), karsitlik('#4A3630', I.oda.yaziPano))
        if (d < 4.5) kotu.push(`${evre} ${tema} ${hak} duvar: ${d.toFixed(1)}`)
      }
  expect(kotu).toEqual([])
})

// ——— haller ————————————————————————————————————————————————————

test('bütün iş bitince ekip kutlar, dört saniye sonra diner; hareket kapalıyken resim durur', () => {
  const w = ekip(3, () => ({ activity: 'idle', endedAt: undefined, fault: undefined }))
  const cizim = (doneAt?: number, motion = true): string => ciz([patron({ activity: 'idle' }), ...w.slice(1)], 736, 560, { motion, turn: { ...turn, active: false, doneAt } as never }).svg
  expect(cizim(N - 1000)).toContain('id="claude-sevin"')
  expect(cizim(N - 60_000)).not.toContain('id="claude-sevin"')
  expect(cizim()).not.toContain('id="claude-sevin"')
  expect(cizim(undefined, false)).not.toMatch(/animation:|@keyframes/)
})

test('K4: tanınan olay ve uzun hâller duruşta görünür: hata irkiltir, kilitte herkes uyur, seni bekleyen danışmada el kaldırır', () => {
  const tek = (o: Partial<Worker>, b: Partial<Worker> = {}): string => ciz([patron(b), kur({ id: 'a', via: 'gpt', kind: 'external', model: 'gpt-6.1-sol', ...o })], 760, 560, { motion: true }).svg
  expect(tek({})).not.toContain('id="codex-takil"')
  const olayli = tek({ act: pushEvWithRules(undefined, 'error-sparks', N) } as Partial<Worker>)
  expect(olayli).toContain('id="codex-takil"')
  // kilit Claude ajanlarını uyutur, dış çalıştırma sürer
  const kilit = { activity: 'idle', act: applyLoop(undefined, { id: 'kota-oturum', at: N, global: true }, N) } as Partial<Worker>
  expect(tek({}, kilit)).toContain('id="claude-uyu"')
  expect(tek({}, kilit)).not.toContain('id="codex-uyu"')
  const bekleyen = [patron(), kur({ id: 'a', activity: 'waiting', wait: { kind: 'izin', tool: 'Bash', at: N - 60_000 } } as Partial<Worker>)]
  const h = ciz(bekleyen, 760, 560)
  expect(h.plan.yerler.find(q => q.kisi?.id === 'a')?.tur).toBe('banko')
  expect(h.yazilar.some(y => y.s === 'Bekleyen yok')).toBe(false)
  expect(ciz([patron(), kur({ id: 'a' })], 760, 560).yazilar.some(y => y.s === 'Bekleyen yok')).toBe(true)
})

test('K9 + K10: bilinen aile kendi karakteriyle, hiç görülmemiş model robotla görünür; hepsi aynı odada', () => {
  const dis = (id: string, o: Partial<Worker>): Worker => kur({ id, n: Number(id.slice(1)), kind: 'external', ...o })
  const w = [
    patron(), kur({ id: 'a0' }), kur({ id: 'a1', model: 'claude-sonnet-5-6' }), dis('a2', { via: 'gpt', model: 'gpt-7-nova' }), dis('a3', { via: 'agy', model: 'claude-opus-5-6' }), dis('a4', { via: 'harici', model: 'glm-5.3' }),
    dis('a5', { model: 'zephyr-orbit-3-2' }), dis('a6', { model: 'deepseek-v4' }), dis('a7', { model: 'glm-7.1' }), dis('a8', { model: 'qwen4-max' }), dis('a9', { model: 'kimi-k3' }), dis('a10', { model: 'grok-6' }), dis('a11', { model: 'llama-5-70b' }),
  ]
  const { gelenler } = hamSahne(girdi(w, 1100, 760))
  expect(gelenler.map(q => q.maskot)).toEqual(['claude', 'claude', 'codex', 'yildiz', 'gezegen', 'robot', 'deepseek', 'glm', 'qwen', 'kimi', 'grok', 'llama'])
  const { svg } = ciz(w, 1100, 760)
  for (const m of ['claude', 'codex', 'yildiz', 'gezegen', 'robot', 'deepseek', 'glm', 'qwen', 'kimi', 'grok', 'llama']) expect(svg).toContain(`id="${m}-`)
})

test('K12: ofis yalnız görseldir: odada sıkıştırma denetimi yoktur', () => {
  for (const lang of DILLER) {
    setLang(lang)
    const h = ciz(ekip(8), 760, 560)
    expect(h.yazilar.map(y => y.s).join(' ')).not.toMatch(/sıkıştır|compact now|jetzt komprim|compactar|compacter/i)
  }
  setLang('tr')
})

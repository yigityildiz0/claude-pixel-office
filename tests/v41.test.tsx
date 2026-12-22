// 4.1 A ve C: işten doğan anlar, dokunma hareketleri, sürpriz defteri, özel günler ve bütün bunların her boyda,
// kalabalıkta, dilde ve ışıkta sınandığı matris.
import { type TestBody, expect, mock } from 'claude-code/testing'
import type { Dokunma, Turn, Usage, Worker } from '../types'
import { type AnAdi, AN_SURESI, anlariIsle } from '../hooks/anlar'
import { type Gun, gunOf } from '../hooks/an-ciz'
import { SURPRIZLER, defterResmi, surprizOf } from '../hooks/defter'
import { DILLER, setLang } from '../hooks/dil'
import { type OzelAn, ozelAn } from '../hooks/esya-hareket'
import { svgNodes } from '../hooks/hareket'
import { EN_UZUN, type Hud, SVG_NODES, hamSahne, hudSvg, useHudTheme } from '../hooks/hud'
import { KADRO_OZEL, OZEL_AD } from '../hooks/maskotlar'
import { DILIM_MS, olaylar } from '../hooks/olay'
import { ilerlet } from '../hooks/oda-yol'
import { ESYA_SOZU, OZEL_SOZ, TACIM, TUR_SOZU } from '../hooks/sozler'
import { type EsyaAdi, TAC_N, dokun, esyaSozu, sozOf } from '../hooks/tepki'
import { type Bolge, bolgeler, yama } from '../hooks/yama'
import { test } from './zaman'

const N = Date.UTC(2026, 11, 22, 11, 24, 0)
const kur = (o: Partial<Worker>): Worker => ({
  id: 'x', n: 0, name: 'Yazılımcı', role: 'general-purpose', task: '', color: '#6A9BCC', seat: 0, activity: 'writing', bubble: '', detail: '', tools: 3, tokensOut: 0,
  since: N - 120_000, joinedAt: N - 540_000, model: 'claude-opus-5-6', ...o,
})
const patron = (o: Partial<Worker> = {}): Worker => kur({ id: 'boss', n: -1, name: 'Patron', role: 'Patron', activity: 'thinking', ...o })
const MODEL = ['claude-opus-5-6', 'deepseek-v4', 'glm-5', 'qwen-3.5', 'kimi-k3', 'grok-5', 'llama-5']
const HALLER: Array<Partial<Worker>> = [
  { activity: 'writing' },
  { activity: 'running', kind: 'external', via: 'gpt', model: 'gpt-6.1-sol' },
  { activity: 'done', endedAt: N - 20_000 },
  { activity: 'failed', fault: 'zaman-asimi' },
  { activity: 'waiting', wait: { kind: 'izin', tool: 'Bash', at: N - 60_000 } },
  { activity: 'idle', stopped: 1, endedAt: N - 5000 },
  { activity: 'reading', kind: 'external', via: 'harici', model: 'glm-5.3' },
  { activity: 'thinking', kind: 'external', via: 'agy', model: 'gemini-4-argon' },
]
const ekip = (n: number, now = N): Worker[] => [patron(), ...Array.from({ length: n }, (_, i) => kur({ id: `a${i}`, n: i, name: `Test Mühendisi ${i + 1}`, model: MODEL[i % 7]!, joinedAt: now - (i % 6) * 700_000 - 60_000, ...HALLER[i % 8] }))]
const kullanim = (pct = 40): Usage => ({ ctxPct: 46, ctxTokens: 460_000, ctxWindow: 1_000_000, usd: 1, at: N, history: [], limits: [{ kind: 'seven_day', pct, resetsAt: new Date(N + 3 * 86_400_000).toISOString() }] }) as unknown as Usage
const turn: Turn = { active: true, startedAt: N, steps: 1, turns: 1, plan: { done: 3, total: 7 } } as Turn
const girdi = (workers: Worker[], W: number, H: number, now = N, motion = true, pct = 40) => {
  const g = { workers, usage: kullanim(pct), turn, now, motion, width: W, fill: H }
  const { gelenler, ...oda } = hamSahne(g)

  return { ...g, bellek: ilerlet(undefined, oda, gelenler, now, false) }
}
const resimKusuru = (svg: string): string[] => {
  const out: string[] = []
  if (/NaN|undefined|Infinity/.test(svg)) out.push('hesap artığı')
  const kimlik = [...svg.matchAll(/ id="([^"]+)"/g)].map(m => m[1])
  const var_ = new Set(kimlik)
  if (var_.size !== kimlik.length) out.push(`yinelenen kimlik ${kimlik.find((q, i) => kimlik.indexOf(q) !== i)}`)
  for (const m of svg.matchAll(/(?:href="#|url\(#)([^")]+)/g)) if (!var_.has(m[1])) out.push(`tanımsız ${m[1]}`)

  return [...new Set(out)]
}
const yaziKusuru = (h: Hud): string[] => {
  const out: string[] = []
  h.yazilar.forEach((a, i) => {
    if (a.x < 0 || a.x + a.w > h.width + 0.5 || a.y < 0 || a.y + a.h > h.height) out.push(`taşan: ${a.s}`)
    for (const b of h.yazilar.slice(i + 1)) if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) out.push(`binen: ${a.s} / ${b.s}`)
  })

  return out
}
const adi = (b: Pick<Bolge, 'hedef'>): EsyaAdi => b.hedef.slice(5).split('#')[0] as EsyaAdi
type G = ReturnType<typeof girdi>
const oyna = (g: G, b: Bolge, n: number, ms: number, kutla = false) => yama(g, g.bellek, b, { hedef: b.hedef, tur: b.kisi === undefined ? 'esya' : 'soz', no: n % 3 === 0 ? b.adet - 1 : n % b.adet, at: g.now - ms, n }, g.now, kutla)
const yamaKusuru = (g: G, b: Bolge, y: ReturnType<typeof yama>): string[] => {
  const out = resimKusuru(y.svg)
  const L = g.bellek.plan
  if (y.x < 0 || y.y < 0 || y.x + y.w > L.W || y.y + y.h > L.H) out.push('resimden taşıyor')
  for (const q of y.kutular) if (q.x < y.x || q.y < y.y || q.x + q.w > y.x + y.w || q.y + q.h > y.y + y.h) out.push(`"${q.s}" kırpılıyor`)
  // motorun sınırı 131.072; yama en kalabalık dar odada bile bunun üçte ikisini aşmaz
  if (y.svg.length > (EN_UZUN * 2) / 3) out.push(`uzunluk ${y.svg.length}`)
  if (svgNodes(y.svg) > SVG_NODES) out.push(`${svgNodes(y.svg)} öğe`)

  return out.map(q => `${b.hedef}: ${q}`)
}

// ——— C matrisi ————————————————————————————————————————————————————

const ENLER = [280, 340, 400, 540, 640, 760, 900, 1100, 1600, 2000]
const SAYILAR = [0, 1, 2, 4, 12, 30, 60, 100, 150]
const GUNLER: ReadonlyArray<Gun | undefined> = [undefined, 'yilbasi', 'cadilar', 'nisan1', 'pi', 'cuma', 'cocuk', 'cumhuriyet']
const ANLAR = Object.keys(AN_SURESI) as AnAdi[]

test('C: 10 en × 9 kalabalık × iki boy; dil, tema, saat, gün ve an dönüşümlü: herkesin yeri var, yazı binmez, resim ve bütün dokunma yamaları sınırın içinde', { timeoutMs: 240_000 }, () => {
  const kotu: string[] = []
  let i = 0
  let yamalar = 0
  let en = 0
  for (const W of ENLER)
    for (const n of SAYILAR)
      for (const H of [320, 860]) {
        i++
        const dil = DILLER[i % 5]!
        const tema = i % 2 ? 'dark' : 'light'
        setLang(dil)
        useHudTheme(tema)
        // günün altı vakti: gece yarısı, sabah, öğlen, akşam…
        const now = N + (i % 6) * 4 * 3_600_000
        const g = girdi(ekip(n, now), W, H, now, i % 7 !== 0, [40, 96, 100][i % 3])
        const ad = `${W}×${H} ${n} kişi ${dil} ${tema}`
        const anlar = [0, 1, 2].map(q => ({ ad: ANLAR[(i + q) % ANLAR.length]!, at: now - 400 * q, sure: 5000, kim: 'a0', sayi: 50 }))
        const h = hudSvg({ ...g, gun: GUNLER[i % GUNLER.length], anlar })
        en = Math.max(en, h.svg.length)
        for (const k of [...resimKusuru(h.svg), ...yaziKusuru(h)]) kotu.push(`${ad}: ${k}`)
        if (h.svg.length > EN_UZUN) kotu.push(`${ad}: uzunluk ${h.svg.length}`)
        if (svgNodes(h.svg) > SVG_NODES) kotu.push(`${ad}: ${svgNodes(h.svg)} öğe`)
        const yerli = new Set(g.bellek.plan.yerler.filter(q => q.kisi && q.tur !== 'ayrilmis').map(q => q.kisi!.id))
        yerli.add('boss')
        if (yerli.size !== n + 1) kotu.push(`${ad}: ${yerli.size - 1} kişinin yeri var`)
        // eşyaların hepsi; kişilerden patron, danışmadaki, ilk ve son sütun, en alt sıra
        const hepsi = bolgeler(g.bellek, g, false).flat()
        const kisi = hepsi.filter(b => b.kisi !== undefined)
        const uc = (f: (b: Bolge) => number): Bolge[] => (kisi.length ? [kisi.reduce((a, b) => (f(b) > f(a) ? b : a))] : [])
        const secilen = new Set([...hepsi.filter(b => b.kisi === undefined), ...kisi.slice(0, 2), ...uc(b => b.x), ...uc(b => -b.x), ...uc(b => b.y), ...uc(b => -b.y)])
        let q = i
        for (const b of secilen) {
          yamalar++
          for (const k of yamaKusuru(g, b, oyna(g, b, 1 + (q++ % 10), (q * 370) % 3200, q % 4 === 0))) kotu.push(`${ad}: ${k}`)
        }
      }
  setLang('tr')
  useHudTheme('dark')
  expect(kotu.slice(0, 12), `${kotu.length}`).toEqual([])
  expect(i).toBe(180)
  expect(yamalar).toBeGreaterThan(1500)
  expect(en).toBeLessThanOrEqual(EN_UZUN)
})

test('C: her eşyanın onuncu dokunuşa kadar her karesi beş dilde sığar ve sağlamdır', { timeoutMs: 120_000 }, () => {
  const kotu: string[] = []
  const gorulen = new Set<string>()
  for (const dil of DILLER) {
    setLang(dil)
    for (const [W, H, now, n] of [[340, 700, N, 3], [760, 560, N, 10], [900, 700, N, 3], [1100, 800, N + 10 * 3_600_000, 3]] as const) {
      const g = girdi(ekip(n), W, H, now)
      for (const b of bolgeler(g.bellek, g, false).flat()) {
        if (b.kisi !== undefined) continue
        gorulen.add(adi(b))
        for (let n = 1; n <= 10; n++) for (const k of yamaKusuru(g, b, oyna(g, b, n, n * 290))) kotu.push(`${dil} ${W} ${n}. dokunuş ${k}`)
      }
    }
  }
  setLang('tr')
  expect(kotu.slice(0, 12), `${kotu.length}`).toEqual([])
  for (const ad of ['mutfak', 'akvaryum', 'bahce', 'sunucu', 'oyun', 'arsiv', 'koltuk', 'toplanti', 'kapi', 'pencere', 'tahta', 'takvim', 'su', 'depo', 'kedi']) expect([ad, gorulen.has(ad)]).toEqual([ad, true])
})

// ——— A1 + A2 ————————————————————————————————————————————————————

test('A1: her eşya kendi hareketiyle karşılık verir; art arda dokununca iş büyür, hareket kapalıyken tek durgun kare kalır', () => {
  const g = girdi(ekip(3), 900, 700)
  const film = (svg: string): number => (svg.match(/animation:(?:gor|git|sal|yay)/g) ?? []).length
  const ayri = new Set<string>()
  for (const b of bolgeler(g.bellek, g, false).flat()) {
    if (b.kisi !== undefined || adi(b) === 'yolda') continue
    const bir = oyna(g, b, 1, 0).svg
    expect([b.hedef, film(bir) > 0]).toEqual([b.hedef, true])
    ayri.add(bir)
    // büyür: ilk on dokunuşta en az üç ayrı görüntü
    expect([b.hedef, new Set(Array.from({ length: 10 }, (_, i) => oyna(g, b, i + 1, 0).svg)).size >= 3]).toEqual([b.hedef, true])
    const durgun = yama({ ...g, motion: false }, g.bellek, b, { hedef: b.hedef, tur: 'esya', no: 0, at: N, n: 1 }, N).svg
    expect([b.hedef, film(durgun)]).toEqual([b.hedef, 0])
    expect(durgun).not.toMatch(/infinite(?! *1 paused)/)
  }
  expect(ayri.size).toBeGreaterThanOrEqual(12)
})

test('A1: gizli anın sözü beş dilde vardır ve görüntüyle aynı dokunuşta çıkar', () => {
  const ESYA: ReadonlyArray<readonly [EsyaAdi, number, OzelAn]> = [['mutfak', 4, 'penguen'], ['akvaryum', 5, 'denizalti'], ['bahce', 6, 'kelebek'], ['sunucu', 3, 'kapatac'], ['oyun', 7, 'rekor'], ['arsiv', 5, 'gecit'], ['depo', 3, 'fare'], ['su', 4, 'balik'], ['pencere', 4, 'gok'], ['saat', 3, 'guguk'], ['kapi', 4, 'pizza'], ['kedi', 10, 'kedi']]
  for (const [ad, n, an] of ESYA) {
    for (let i = 1; i < n; i++) expect([ad, i, ozelAn(ad, i)]).toEqual([ad, i, undefined])
    expect(ozelAn(ad, n)).toBe(an)
    expect(esyaSozu({ hedef: `esya:${ad}#10`, tur: 'esya', no: 0, at: N, n })[0]).toBe(OZEL_SOZ[an][0])
  }
  for (const b of Object.values(OZEL_SOZ)) expect(new Set(b.filter(x => x.trim())).size).toBeGreaterThanOrEqual(4)
  // bankoda kimse yokken eşya onay bekliyormuş gibi konuşmaz
  for (const b of ESYA_SOZU.bekleyen) expect(b[0]).not.toMatch(/bekliyorum/)
})

test('A2: her karakterin kendi sözü ve hareketi vardır; kadroya bağlı olanlar kadro dosyasından gelir', () => {
  for (const tur of ['claude', 'codex', 'harici', 'diger'] as const) expect(TUR_SOZU[tur]).toBe(KADRO_OZEL.soz[tur])
  expect(/Yengeç/.test(TUR_SOZU.claude.s[0])).toBe(OZEL_AD.yaratik === 'Clawd')
  const g = girdi([patron(), ...MODEL.map((model, i) => kur({ id: `m${i}`, n: i, model }))], 900, 700)
  const kisi = bolgeler(g.bellek, g, false).flat().filter(b => b.kisi !== undefined && b.kisi !== 'boss')
  expect(kisi.length).toBe(MODEL.length)
  const sozler = kisi.map(b => {
    const kendi = oyna(g, b, 3, 300)
    // öbür sözlerin hareketinden başka bir görüntüdür
    expect(kendi.svg).not.toBe(oyna(g, b, 1, 300).svg)

    return kendi.soz
  })
  expect(new Set(sozler).size).toBe(MODEL.length)
  // art arda dokunulan kişi en geç üçüncüde kendi sözünü söyler
  let s = {}
  const cikan: string[] = []
  for (let i = 0; i < 3; i++) { s = dokun(s, { hedef: 'kisi:m0', tur: 'soz', adet: kisi[0]!.adet, now: N + i * 1500 }); cikan.push(sozOf((s as { son: Dokunma }).son, kisi[0]!.ruh!, 'claude').s[0]) }
  expect(cikan).toContain(TUR_SOZU.claude.s[0])
})

test('A2: patronun tacı dördüncü dokunuşta düşer, geri takılır; yolda yürüyene dokununca balon onunla gider', () => {
  const d = (n: number): Dokunma => ({ hedef: 'kisi:boss', tur: 'soz', no: 0, at: N, n })
  expect(sozOf(d(TAC_N), 'patron', 'claude')).toBe(TACIM)
  for (const n of [1, 2, 3, 5, 6]) expect(sozOf(d(n), 'patron', 'claude')).not.toBe(TACIM)
  // yeni gelen kapıdan yürür
  const g = girdi(ekip(2), 900, 700)
  const yeni = { ...g, workers: [...g.workers, kur({ id: 'yeni', n: 9, joinedAt: N })] }
  const { gelenler, ...oda } = hamSahne(yeni)
  let bellek = ilerlet(g.bellek, oda, gelenler, N, true)
  let b: Bolge | undefined
  let now = N
  for (; now < N + 8000 && !b; now += 500) { bellek = ilerlet(bellek, oda, gelenler, now, true); b = bolgeler(bellek, { ...yeni, now }, false).flat().find(q => q.hedef === 'esya:yolda#yeni') }
  expect(b).toBeDefined()
  const y = yama({ ...yeni, now }, bellek, b!, { hedef: b!.hedef, tur: 'esya', no: 0, at: now, n: 1 }, now)
  expect(y.svg).toMatch(/animation:gor [^"]*git/)
  expect([y.x >= 0, y.y >= 0, y.x + y.w <= bellek.plan.W, y.y + y.h <= bellek.plan.H]).toEqual([true, true, true, true])
})

// ——— A3 ————————————————————————————————————————————————————————

test('A3: her an kendi olayından doğar, bir kez oynar; seni bekleyen varken, panel kapalıyken ve sohbet değişince kutlanmaz', () => {
  const s = (o: { l?: Worker[]; pct?: number; son?: number; plan?: [number, number]; ctx?: number | undefined } = {}) => ({
    workers: o.l ?? [patron(), kur({ id: 'a' })],
    usage: { ...kullanim(o.pct), ctxPct: 'ctx' in o ? o.ctx : 46, limits: [{ kind: 'seven_day', pct: o.pct ?? 40, resetsAt: new Date(o.son ?? N + 86_400_000).toISOString() }] } as unknown as Usage,
    turn: { ...turn, plan: { done: o.plan?.[0] ?? 3, total: o.plan?.[1] ?? 7 } } as Turn,
  })
  const iz = (...m: Array<{ id?: string; f?: true; s?: string; t: number }>) => ({ trail: m as never })
  const testli = (l: Partial<Worker>, o: Partial<Worker> = {}) => [patron(), kur({ id: 'a', ...l }), kur({ id: 'b', ...o })]
  const kirik = { id: 'test-tube', f: true as const, t: N - 3000 }
  const OLAY: ReadonlyArray<readonly [AnAdi, Parameters<typeof s>[0], Parameters<typeof s>[0]]> = [
    ['zil', { l: testli(iz(kirik)) }, { l: testli(iz(kirik, { id: 'test-tube', s: 'ok', t: N + 900 })) }],
    ['roket', { l: testli({}) }, { l: testli(iz({ id: 'rocket', s: 'yayin', t: N + 900 })) }],
    ['plan', { plan: [6, 7] }, { plan: [7, 7] }],
    ['koli', { pct: 80 }, { pct: 2, son: N + 8 * 86_400_000 }],
    ['su', { l: [patron({ activity: 'compacting' })] }, { l: [patron()], ctx: undefined }],
    ['kalabalik', { l: ekip(0) }, { l: [patron(), ...Array.from({ length: 11 }, (_, i) => kur({ id: 'k' + i }))] }],
  ]
  for (const [ad, once, sonra] of OLAY) {
    const b0 = anlariIsle(undefined, s(once), 1, N)
    expect([ad, b0.suren]).toEqual([ad, []])
    const b1 = anlariIsle(b0, s(sonra), 1, N + 1000)
    expect([ad, b1.suren.map(a => a.ad)]).toEqual([ad, [ad]])
    // aynı değerlerle yeniden bakınca ikinci kez doğmaz; süresi dolunca söner
    expect(anlariIsle(b1, s(sonra), 1, N + 1100).suren.length).toBe(1)
    expect(anlariIsle(b1, s(sonra), 1, N + 30_000).suren).toEqual([])
    const bekleyen = s(sonra)
    bekleyen.workers = [...bekleyen.workers, kur({ id: 'w', activity: 'waiting', wait: { kind: 'izin', tool: 'Bash', at: N } })]
    const b2 = anlariIsle(b0, bekleyen, 1, N + 1000)
    expect([ad, b2.suren]).toEqual([ad, []])
    // sonradan da kutlanmaz
    expect([ad, anlariIsle(b2, s(sonra), 1, N + 2000).suren]).toEqual([ad, []])
    expect([ad, anlariIsle(b0, s(sonra), 1, N + 10 * 60_000).suren]).toEqual([ad, []])
    expect([ad, anlariIsle(b0, s(sonra), 2, N + 1000).suren]).toEqual([ad, []])
  }
})

test('A3 + A5: her an ve her özel gün odada görünür; hareket kapalıyken an çizilmez, bilgi yazıları değişmez', () => {
  const g = girdi(ekip(4), 760, 560)
  const duz = hudSvg(g)
  const goruntu = new Set([duz.svg])
  for (const ad of ANLAR) {
    const an = { ad, at: N, sure: AN_SURESI[ad], kim: 'a0', sayi: 10 }
    const h = hudSvg({ ...g, anlar: [an] })
    goruntu.add(h.svg)
    expect(h.yazilar).toEqual(duz.yazilar)
    expect([ad, hudSvg({ ...g, motion: false, anlar: [an] }).svg === hudSvg({ ...g, motion: false }).svg]).toEqual([ad, true])
  }
  for (const gun of GUNLER) if (gun) goruntu.add(hudSvg({ ...g, gun }).svg)
  expect(goruntu.size).toBe(ANLAR.length + GUNLER.length)
})

test('A5: günler takvimden; ulusal bayram yalnız Türkçede, cuma yalnız akşam', () => {
  const t = (ay: number, gun: number, hafta = 3, h = 12) => ({ ay, gun, hafta, h })
  expect([gunOf(t(12, 31), 'en'), gunOf(t(10, 31), 'de'), gunOf(t(4, 1), 'fr'), gunOf(t(3, 14), 'es')]).toEqual(['yilbasi', 'cadilar', 'nisan1', 'pi'])
  expect([gunOf(t(4, 23), 'tr'), gunOf(t(10, 29), 'tr'), gunOf(t(4, 23), 'en'), gunOf(t(10, 29), 'de')]).toEqual(['cocuk', 'cumhuriyet', undefined, undefined])
  expect([gunOf(t(6, 5, 5, 18), 'en'), gunOf(t(6, 5, 5, 16), 'en'), gunOf(t(6, 4, 4, 18), 'en')]).toEqual(['cuma', undefined, undefined])
})

test('A4: boş odada patron oyalanır: basket, sandalyede dönme, uzun sessizlikte çalı; iş varken hiçbiri olmaz', () => {
  const gorulen = (since: number, ek: Worker[] = []) => new Set(Array.from({ length: 40 }, (_, d) => olaylar([patron({ activity: 'idle', since }), ...ek], () => true, [], N + d * DILIM_MS, { h: 14, m: 0 })).flat().map(o => o.ad as string))
  const uzun = gorulen(N - 3_600_000)
  for (const ad of ['basket', 'donus', 'cali']) expect([ad, uzun.has(ad)]).toEqual([ad, true])
  const isli = gorulen(N, [kur({ id: 'a' })])
  for (const ad of ['basket', 'donus', 'cali']) expect([ad, isli.has(ad)]).toEqual([ad, false])
})

// ——— A6 ————————————————————————————————————————————————————————

test('A6: on altı sürprizin dokunmayla bulunan on dördü kendi dokunuşunda deftere geçer; bulunmayan soru işaretidir', () => {
  const bul = new Set<string>()
  for (const ad of ['kedi', 'arsiv', 'su', 'akvaryum', 'mutfak', 'saat', 'pencere', 'oyun', 'bahce', 'kapi', 'sunucu', 'depo', 'koltuk']) for (let n = 1; n <= 12; n++) { const x = surprizOf({ hedef: `esya:${ad}#4`, tur: 'esya', n }); if (x) bul.add(x) }
  for (let n = 1; n <= 8; n++) for (const tur of ['soz', 'kirbac'] as const) { const x = surprizOf({ hedef: 'kisi:boss', tur, n }, 'patron'); if (x) bul.add(x) }
  expect(surprizOf({ hedef: 'kisi:a', tur: 'soz', n: 7 }, 'calisiyor' as never)).toBe(undefined)
  expect([...bul].sort()).toEqual(SURPRIZLER.filter(s => s !== 'ufo' && s !== 'ozelgun').sort())
  expect(SURPRIZLER.length).toBe(16)
  const bos = defterResmi({ bulunan: [] }, true).svg
  for (const s of SURPRIZLER) expect([s, defterResmi({ bulunan: [s] }, true).svg !== bos, resimKusuru(defterResmi({ bulunan: [s] }, false).svg)]).toEqual([s, true, []])
})

type On = Parameters<TestBody>[1]
const pane = (cols = 120, dark = true) => ({ plugin: 'piksel-ofis', component: 'Pane', surface: 'desktop', requestId: 'piksel-ofis', viewport: { columns: 160, rows: 60 }, props: { title: 'Ofis', isFocused: false, bodyColumns: cols, placement: 'right', scroll: { offset: 0, bodyRows: 50 }, theme: dark ? 'dark' : 'light' } })
function motor(on: On, depo: Map<string, unknown>) {
  on('command.register', () => ({ value: { command: 'ofis' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.surfaces', () => ({ value: ['desktop'] }))
  on('session.id', () => ({ value: 'c1' }))
  on('session.usage', () => ({ value: { startedAt: 0, context: { window: 1_000_000, tokens: 211_000, percent: 21 }, rateLimits: [] } }) as never)
  on('agent.list', () => ({ value: [] as never }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('env.get', () => ({ value: undefined }) as never)
  on('fs.stat', () => { throw new Error('missing') })
  on('fs.read', () => { throw new Error('missing') })
  on('fs.list', () => ({ value: [] as never }))
  on('process.run', () => ({ value: { exitCode: 0, stdout: '', stderr: '' } }) as never)
  on('store.get', (_, e) => (e.isVersioned ? { value: depo.get(e.key), version: depo.has(e.key) ? 1 : 0 } : { value: depo.get(e.key) }) as never)
  on('store.set', (_, e) => { const { key, value } = e as unknown as { key: string; value: unknown }; depo.set(key, value); return { value: { isSet: true, version: 1 } } as never })
}
type Ui = { findAll(q: never): Promise<Array<{ key?: string; props: Record<string, unknown> }>>; press(q: never): Promise<unknown>; unmount(): Promise<unknown> }
const dugme = async (ui: Ui, bas: string): Promise<string | undefined> => (await ui.findAll({ type: 'Button' } as never)).map(b => String(b.key ?? b.props.key)).find(k => k.startsWith(bas))
const yazi = async (ui: Ui): Promise<string> => JSON.stringify(await ui.findAll({ type: 'Text' } as never), (k, v) => (k === 'source' ? undefined : v))
const tepki = async (ui: Ui): Promise<string | undefined> => (await ui.findAll({ type: 'Box' } as never)).map(q => String(q.key ?? q.props.key)).find(k => k === 'tepki')

test('A6: eski kayıtla açılır, bilinmeyen adı atar; dokununca bulunan deftere ve depoya geçer, konfeti patlar, ikinci kez sayılmaz', async ($, on) => {
  const clock = mock.clock(on, { now: N - 30 * 86_400_000 })
  const depo = new Map<string, unknown>([['surprizler', ['pes', 'eski-surpriz', 7]]])
  motor(on, depo)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await clock.advance(3000)
  const ui = (await $.ui.mount(pane() as never)) as unknown as Ui
  await ui.press({ key: 'settings' } as never)
  expect(await yazi(ui)).toMatch(/Sürprizler 1\/16/)
  const su = (await dugme(ui, 'dokun-esya:su'))!
  for (let i = 0; i < 4; i++) { await ui.press({ key: su } as never); await clock.advance(400) }
  expect(await yazi(ui)).toMatch(/Sürprizler 2\/16/)
  expect(depo.get('surprizler')).toEqual(['pes', 'balik'])
  for (let i = 0; i < 3; i++) { await ui.press({ key: su } as never); await clock.advance(400) }
  expect(await yazi(ui)).toMatch(/Sürprizler 2\/16/)
  await ui.unmount()
})

test('C: dokunma sürerken kişi gider, panel daralır, tema ve dil değişir: balon ortada kalmaz, resim bozulmaz', async ($, on) => {
  const clock = mock.clock(on, { now: N })
  motor(on, new Map())
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const kos = (args: string) => ($ as unknown as { command: { run: (e: unknown) => Promise<unknown> } }).command.run({ command: 'ofis', args })
  await kos('demo 6')
  await clock.advance(25_000)
  let ui = (await $.ui.mount(pane() as never)) as unknown as Ui
  const kisi = (await dugme(ui, 'dokun-kisi:gosteri-'))!
  await ui.press({ key: kisi } as never)
  await clock.advance(200)
  expect(await tepki(ui)).toBeDefined()
  // aynı dokunuş dar panelde ve açık temada da yerinde çizilir
  await ui.unmount()
  for (const [cols, dark] of [[45, true], [45, false], [200, false]] as const) {
    ui = (await $.ui.mount(pane(cols, dark) as never)) as unknown as Ui
    await clock.advance(100)
    for (const q of await ui.findAll({ type: 'Svg' } as never)) expect(resimKusuru(String(q.props.source))).toEqual([])
    await ui.unmount()
  }
  ui = (await $.ui.mount(pane() as never)) as unknown as Ui
  await ui.press({ key: (await dugme(ui, 'dokun-kisi:gosteri-'))! } as never)
  // iki olay aynı anda: kişi giderken dokunuş sürer
  await kos('demo dur')
  await clock.advance(300)
  expect(await dugme(ui, 'dokun-kisi:gosteri-')).toBe(undefined)
  expect(await tepki(ui)).toBe(undefined)
  await clock.advance(10_000)
  expect(await tepki(ui)).toBe(undefined)
  await ui.unmount()
})

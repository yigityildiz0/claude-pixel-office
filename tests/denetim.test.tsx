// 4.0 bağımsız denetimi: saat sıçraması, kapalı kalan panel, sohbet değişimi, bozuk ad ve ölçü, eskimiş tepki.
import type { EngineInterface } from 'claude-code'
import { atom, update } from 'claude-code'
import { type TestBody, expect } from 'claude-code/testing'
import type { TepkiDurumu, Usage, Worker } from '../types'
import { type Snap, kareSayisi, paint, present, yerlesimi } from '../hooks/cizim'
import { dayFolders } from '../hooks/codex'
import { DILLER, setLang } from '../hooks/dil'
import { DURUM } from '../hooks/durum'
import { gunSaat, tarihSaat } from '../hooks/hafta'
import { type HudInput, altYazisi, hamSahne, hudSvg } from '../hooks/hud'
import { adOf, kisaSoz, modelOf, satir } from '../hooks/kisi'
import { MASCOT_INFO, dayKey, dayTime, disAd, istanbul, readTool, saatDilimi } from '../hooks/logic'
import { boundsOf } from '../hooks/maliyet'
import { MASKOTLAR as GENEL, OZEL_AD as GENEL_AD } from '../hooks/maskot-genel'
import { MASKOTLAR, OZEL_AD } from '../hooks/maskotlar'
import { UFUK_MS } from '../hooks/oda-ciz'
import { yaziEn } from '../hooks/oda-plan'
import { type Parca, baslangici, bitisi } from '../hooks/oda-yol'
import { olcuOf } from '../hooks/panel'
import { dokun, hizKalan } from '../hooks/tepki'
import { test } from './zaman'

const workersA = atom({ plugin: 'piksel-ofis', key: 'workers' } as const, DURUM.workers.ilk, DURUM.workers.sekil)
const N = Date.UTC(2026, 11, 22, 11, 24, 0)
const DK = 60_000
const SAAT = 60 * DK
const kur = (o: Partial<Worker>): Worker => ({
  id: 'x', n: 0, name: 'Yazılımcı', role: 'general-purpose', task: '', color: '#6A9BCC', seat: 0, activity: 'writing', bubble: '', detail: '', tools: 3, tokensOut: 0,
  since: N - 5 * SAAT, joinedAt: N - 9 * SAAT, model: 'claude-opus-5-6', ...o,
})
const ekip = (n: number, on = 'a', o: Partial<Worker> = {}, patron: Partial<Worker> = {}): Worker[] => [
  kur({ id: 'boss', n: -1, name: 'Patron', role: 'Patron', activity: 'thinking', ...patron }),
  ...Array.from({ length: n }, (_, i) => kur({ id: `${on}${i}`, n: i, name: `Yazılımcı ${i + 1}`, ...o })),
]
const hak = (pct: number, son: number): Usage => ({ ctxPct: 46, ctxTokens: 460_000, ctxWindow: 1_000_000, usd: 1, at: N, history: [], limits: [{ kind: 'seven_day', pct, resetsAt: new Date(son).toISOString() }] }) as unknown as Usage
const turn = { active: true, startedAt: N, steps: 1, turns: 1 }
const girdi = (workers: Worker[], o: Partial<HudInput> = {}): HudInput => ({ workers, usage: hak(40, N + 72 * SAAT), turn, now: N, motion: false, width: 760, fill: 560, ...o })

/** Panelin çizicisi, elle ilerletilen saatle. */
function panel(bas: number) {
  const durum = new Map<string, { value: unknown; version: number }>()
  const p = {
    an: bas,
    boy: { width: 760, fill: 560, theme: 'dark', motion: true } as { width: number; fill: number; theme: 'dark'; motion: boolean },
    $: undefined as unknown as EngineInterface,
    veri: (workers: Worker[]) => ({ workers, usage: { ctxPct: 20, limits: [], samples: {} }, turn, costs: {} }) as unknown as Snap,
    ac: (workers: Worker[]) => present(p.$, p.veri(workers), p.boy),
    yaz: (workers: Worker[]) => update(p.$, workersA, () => workers),
    /** Saniyede bir çizici, her yeni karede panel resmi alır. */
    gec: async (sn: number, workers: Worker[], her?: () => void) => {
      for (let i = 0; i < sn; i++) {
        p.an += 1000
        const k = kareSayisi()
        await paint(p.$)
        if (kareSayisi() !== k) await p.ac(workers)
        her?.()
      }
    },
  }
  p.$ = {
    clock: { now: async () => p.an },
    state: {
      get: async (r: { key: string }) => durum.get(r.key) ?? { value: undefined, version: 0 },
      set: async (r: { key: string }, value: unknown) => {
        durum.set(r.key, { value, version: (durum.get(r.key)?.version ?? 0) + 1 })

        return { isSet: true, version: durum.get(r.key)?.version }
      },
    },
  } as unknown as EngineInterface

  return p
}
const yuruyenler = (now: number): string[] => [...(yerlesimi()?.kisi ?? []), ...(yerlesimi()?.giden ?? [])].filter(([, y]) => bitisi(y.yol) > now && !('gezi' in y && y.gezi)).map(([id]) => id)

test('D1: yarım saat kapalı kalan panel açılınca herkes yerindedir: kimse kapıdan topluca girmez, gidenler hayalet olarak yürümez', async () => {
  const p = panel(N)
  await p.yaz(ekip(3))
  await p.ac(ekip(3))
  p.an += 30 * DK
  await p.yaz(ekip(12, 'b'))
  // açılan panel son kareyi gösterir, çizici hemen günceller
  await p.ac(ekip(3))
  await p.gec(1, ekip(12, 'b'))
  expect(yuruyenler(p.an)).toEqual([])
  expect(yerlesimi()!.giden.size).toBe(0)
  expect(yerlesimi()!.kisi.size).toBe(12)
  // yeni gelen, ondan sonra yine kapıdan girer
  const w = [...ekip(12, 'b'), kur({ id: 'yeni', n: 40, joinedAt: p.an + 9000 })]
  await p.yaz(w)
  await p.gec(12, w)
  expect(yerlesimi()!.kisi.get('yeni')?.yol).toBeDefined()
})

test('D1: çizici panelin kapandığını anladıysa yarım dakika sonra açılan panelde de herkes yerindedir', async () => {
  const p = panel(N + 2 * SAAT)
  await p.yaz(ekip(2))
  await p.ac(ekip(2))
  await p.yaz(ekip(3))
  for (let i = 0; i < 45; i++) { p.an += 1000; await paint(p.$) }
  await p.yaz(ekip(9))
  await p.ac(ekip(9))
  expect(yuruyenler(p.an)).toEqual([])
  expect(yerlesimi()!.kisi.size).toBe(9)
})

test('D2: sohbet değişince önceki sohbetin kişileri bir sonraki karede yoktur, hayaletleri de yürümez', async () => {
  const p = panel(N + 4 * SAAT)
  await p.yaz(ekip(6, 'eski'))
  await p.ac(ekip(6, 'eski'))
  await p.gec(20, ekip(6, 'eski'))
  // /clear: ofis yeni patronla baştan kurulur
  const w = ekip(2, 'yeni', { joinedAt: p.an - 1000 }, { joinedAt: p.an, since: p.an })
  await p.yaz(w)
  await p.gec(2, w)
  expect([...yerlesimi()!.kisi.keys()]).toEqual(['yeni0', 'yeni1'])
  expect(yerlesimi()!.giden.size).toBe(0)
})

test('D3: saat üç saat geri alınınca oda donmaz: yeni kişi hemen görünür, kapıda saatlerce beklemez', async () => {
  const p = panel(N + 8 * SAAT)
  await p.yaz(ekip(2))
  await p.ac(ekip(2))
  const iki = [...ekip(2), kur({ id: 'iki', n: 7, joinedAt: p.an })]
  await p.yaz(iki)
  await p.gec(5, iki)
  p.an -= 3 * SAAT
  const uc = [...iki, kur({ id: 'uc', n: 8, joinedAt: p.an })]
  await p.yaz(uc)
  const once = kareSayisi()
  await p.gec(4, uc)
  expect(kareSayisi()).toBeGreaterThan(once)
  expect(yerlesimi()!.kisi.has('uc')).toBe(true)
  for (const [id, y] of yerlesimi()!.kisi) if (!y.gezi) expect(baslangici(y.yol) - p.an, id).toBeLessThan(10_000)
  // giden de takılmadan gider
  await p.yaz(iki.slice(0, 2))
  await p.gec(20, iki.slice(0, 2))
  expect(yerlesimi()!.giden.size).toBe(0)
  // "Daha hızlı ol de" düğmesi saatlerce kilitli kalmaz
  expect(hizKalan({ hizlan: { at: p.an + 3 * SAAT, nasil: 'gitti' } } as TepkiDurumu, p.an)).toBe(0)
})

test('D4: kırk kişi birden gelirken her yürüyüş, başlamadan önce çizilmiş bir karede vardır', async () => {
  const p = panel(N + 20 * SAAT)
  await p.yaz(ekip(1))
  await p.ac(ekip(1))
  await p.gec(3, ekip(1))
  const w = [...ekip(1), ...Array.from({ length: 40 }, (_, i) => kur({ id: `g${i}`, n: 10 + i, joinedAt: p.an }))]
  await p.yaz(w)
  let kare = kareSayisi()
  let cizim = p.an
  let yollar: Array<[string, Parca[]]> = []
  const gec: string[] = []
  // boştaki çizici iki saniyede bir uyanır
  for (let i = 0; i < 40; i++) {
    p.an += 2000
    for (const [id, y] of yollar) if (baslangici(y) >= cizim + UFUK_MS && baslangici(y) < p.an) gec.push(id)
    await paint(p.$)
    if (kareSayisi() !== kare) await p.ac(w)
    if (kareSayisi() !== kare) { kare = kareSayisi(); cizim = p.an }
    yollar = [...yerlesimi()!.kisi].filter(([, y]) => y.yol && !y.gezi).map(([id, y]) => [id, y.yol!])
  }
  expect(gec).toEqual([])
})

test('D5: emoji, Japonca, Arapça ve denetim karakterli adlar resmi bozmaz, levhasından taşmaz', () => {
  const adlar = ['🧑‍🚀🚀🛰️🪐🌌🌠🔭👾🤖🛸🧪🔬', '日本語の名前がとても長い開発者です', 'مهندس البرمجيات الطويل جدا جدا', 'a<b>&"c"\'d\' </text></svg>', 'zil\u0007 boş\u0000 \u001b[31m', '', '   ']
  const w = [...ekip(0), ...adlar.map((name, i) => kur({ id: `a${i}`, n: i, name }))]
  for (const width of [280, 420, 760, 1400]) {
    const h = hudSvg(girdi(w, { width }))
    // eşi olmayan yarım harf ve denetim karakteri XML'i geçersiz kılar: resim hiç açılmaz
    expect(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/.test(h.svg), `${width} yarım harf`).toBe(false)
    expect(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\uFFFE\uFFFF]/.test(h.svg), `${width} denetim karakteri`).toBe(false)
    expect(h.svg.split('</svg>').length, `${width}`).toBe(h.svg.split('<svg').length)
  }
  // tam genişlikteki harf bir em'dir
  expect(yaziEn('日本語', 10)).toBeGreaterThanOrEqual(30)
  expect(yaziEn('🚀', 10)).toBeGreaterThanOrEqual(12)
})

test('D6: panel boyu tanımsız, sıfır ya da sayı değilken de resim çizilir', () => {
  for (const [a, b] of [[undefined, undefined], [0, 0], [NaN, NaN], [-5, 12], [30, undefined]] as Array<[number, number]>) {
    const o = olcuOf(a, b, 1)
    const h = hudSvg(girdi(ekip(3), { width: o.sahneEn, fill: o.sahneBoy }))
    expect(Number.isFinite(o.en) && Number.isFinite(h.width) && Number.isFinite(h.height), `${a}x${b}`).toBe(true)
    expect(/NaN|undefined|Infinity/.test(h.svg), `${a}x${b}`).toBe(false)
  }
  const h = hudSvg(girdi(ekip(3), { width: NaN, fill: NaN }))
  expect(Number.isFinite(h.width) && h.width > 0).toBe(true)
})

test('D7: yavaş büyütülen panel durunca oda yeni ene oturur: kenarda boş şerit kalmaz', async () => {
  const p = panel(N + 40 * SAAT)
  await p.yaz(ekip(4))
  await p.ac(ekip(4))
  await p.gec(3, ekip(4))
  p.boy = { ...p.boy, width: 792, fill: 594 }
  // sürüklerken resim titremesin diye bekler
  expect((await p.ac(ekip(4))).width).toBe(760)
  await p.gec(5, ekip(4))
  const h = await p.ac(ekip(4))
  expect([h.width, h.height >= 594]).toEqual([792, true])
  // küçülen panele hemen uyar
  p.boy = { ...p.boy, width: 700 }
  expect((await p.ac(ekip(4))).width).toBe(700)
})

test('D8: yenilenme anı geçmişte kalan dolu sayaç "Hak bitti" demez, odayı karartmaz', () => {
  setLang('tr')
  const i = girdi(ekip(3), { usage: hak(100, N - SAAT) })
  const yazi = hudSvg(i).yazilar.map(y => y.s).join(' | ')
  expect(yazi).not.toContain('bitti')
  expect(hudSvg(i).svg).toBe(hudSvg({ ...i, usage: hak(0, N - SAAT) }).svg)
  expect(altYazisi({ usage: i.usage, turn, workers: i.workers }, N)).not.toContain('%0')
  // yenilenmemişse söyler
  expect(hudSvg({ ...i, usage: hak(100, N + SAAT) }).yazilar.map(y => y.s).join(' | ')).toMatch(/bitti|Yeni hak/)
})

test('D9: adımı olmayan plan tahtaya "0/0" yazmaz', () => {
  const yazi = hudSvg(girdi(ekip(3), { turn: { ...turn, plan: { done: 0, total: 0 } } as never, width: 1400 }))
  expect(yazi.yazilar.some(y => y.s.includes('0/0'))).toBe(false)
  expect(yazi.svg).not.toContain('NaN')
})

test('D10: platformu bilinmeyen dış ajan, DeepSeek ya da GLM çalıştırıyor diye özel bir platform adı almaz', () => {
  for (const model of ['deepseek-v4', 'glm-5.3', 'qwen-4-coder']) expect(disAd({ model } as Worker), model).not.toBe(OZEL_AD.kisa)
  expect(disAd({ via: 'harici', model: 'glm-5.3' } as Worker)).toBe(OZEL_AD.kisa)
})

test('D11: gün boyu dokunulan kişilerin söz kaydı sınırlıdır', () => {
  let s: TepkiDurumu = {}
  for (let i = 0; i < 2000; i++) s = dokun(s, { hedef: `kisi:a${i}`, tur: 'soz', adet: 8, now: N + i * 1000 })
  expect(Object.keys(s.soz ?? {}).length).toBeLessThanOrEqual(200)
  expect(s.soz?.['soz:kisi:a1999']).toBeDefined()
})

// New York: yazın UTC-4, kışın UTC-5 (yaz saati 8 Mart 2026 07:00 UTC'de başlar)
const newYork = (at: number): number => (at >= Date.UTC(2026, 2, 8, 7) && at < Date.UTC(2026, 10, 1, 6) ? -240 : -300)
test('D13: pencere, saat, çizelge, gün ve hafta sınırı bilgisayarın saat dilimindedir; yaz saati geçişi dahil', () => {
  try {
    // Türkiye: bugünkü sonuç birebir
    saatDilimi(() => 180)
    expect([istanbul(N).text, dayTime(N), gunSaat(N), dayKey(N + 10 * SAAT)]).toEqual(['14:24:00', 'Sal 14:24', 'Sal 14:24', '2026-12-23'])
    const tr = boundsOf(N)
    expect([tr.day, tr.week, tr.month]).toEqual([Date.UTC(2026, 11, 21, 21), Date.UTC(2026, 11, 20, 7), Date.UTC(2026, 10, 30, 21)])
    saatDilimi(newYork)
    expect([istanbul(N).text, dayTime(N), gunSaat(N), dayKey(N + 10 * SAAT)]).toEqual(['06:24:00', 'Sal 06:24', 'Sal 06:24', '2026-12-22'])
    expect(tarihSaat(Date.UTC(2026, 6, 4, 2))).toBe('3 Tem 22:00')
    // çizilen odanın saati de öyle
    expect(hamSahne(girdi(ekip(1))).saat).toEqual({ h: 6, m: 20 })
    // geçiş günü 23 saattir: günün, haftanın ve ayın başı kendi dilimleriyle hesaplanır
    const b = boundsOf(Date.UTC(2026, 2, 8, 20))
    expect([b.day, b.week, b.month]).toEqual([Date.UTC(2026, 2, 8, 5), Date.UTC(2026, 2, 8, 14), Date.UTC(2026, 2, 1, 5)])
    expect(b.dayKey).toBe(dayKey(Date.UTC(2026, 2, 8, 20)))
    // Pazar 10:00'dan önce hafta bir önceki Pazar'dadır (o hafta kış saatinde)
    expect(boundsOf(Date.UTC(2026, 2, 8, 13)).week).toBe(Date.UTC(2026, 2, 1, 15))
    // Codex oturum klasörü de yerel günündür
    expect(dayFolders(Date.UTC(2026, 11, 22, 3))[0]).toBe('2026/12/21')
    // okunamayan dilim İstanbul sayılır
    saatDilimi(() => NaN)
    expect(istanbul(N).text).toBe('14:24:00')
    saatDilimi(() => { throw new Error('yok') })
    expect(istanbul(N).text).toBe('14:24:00')
  } finally {
    saatDilimi()
  }
  // varsayılan, bilgisayarın kendisidir
  expect(istanbul(N).h).toBe(new Date(N).getHours())
})

test('D14: yayın kadrosunda kullanıcı hiçbir yerde HARICI ya da Clawd okumaz; yerel kadroda adlar bugünküdür', () => {
  const yayin = MASKOTLAR === GENEL
  expect([OZEL_AD.kisa, OZEL_AD.uzun, OZEL_AD.yaratik]).toEqual(yayin ? ['Diğer', 'Diğer', 'tilki'] : ['Harici', 'HARICI', 'Clawd'])
  expect([GENEL_AD.kisa, GENEL_AD.uzun, GENEL_AD.yaratik]).toEqual(['Diğer', 'Diğer', 'tilki'])
  const dis = (o: Partial<Worker>): Worker => { const w = kur({ kind: 'external', via: 'harici', joinedAt: N - SAAT, ...o }); return { ...w, name: disAd(w), title: disAd(w) } }
  const w = [...ekip(1), dis({ id: 'e1', n: 1, model: 'glm-5.3' }), dis({ id: 'e2', n: 2, model: undefined }), dis({ id: 'e3', n: 3, model: 'harici' })]
  const arac = readTool('Bash', { command: 'codex exec -p harici -m glm-5.3 "x"', description: 'Ara' })
  w[0] = { ...w[0]!, activity: 'delegating', bubble: arac.bubble, detail: arac.detail, screen: arac.screen as never }
  try {
    for (const d of DILLER) {
      setLang(d)
      const h = hudSvg(girdi(w))
      const metin = [h.alt, ...h.yazilar.map(y => y.s), ...w.flatMap(q => [adOf(q), modelOf(q), satir(q, N), kisaSoz(q, N)]), ...Object.values(MASCOT_INFO).flatMap(q => [q.label, q.family, q.creature]), ...Object.values(MASKOTLAR).map(q => q.ad)].join('\n')
      if (yayin) expect(metin, d).not.toMatch(/harici|clawd/i)
      else expect(metin, d).toMatch(/HARICI[^]*Clawd/)
      if (yayin && d !== 'tr') expect([adOf(w[2]!), modelOf(w[3]!), satir(w[0]!, N), h.alt].join('\n'), d).not.toMatch(/Diğer|koşuldu/)
      if (d !== 'tr') expect(satir(w[0]!, N), d).not.toContain('koşuldu')
    }
  } finally {
    setLang('tr')
  }
})

type On = Parameters<TestBody>[1]
const DESK = { plugin: 'piksel-ofis', component: 'Pane', surface: 'desktop', requestId: 'piksel-ofis', viewport: { columns: 160, rows: 60 }, props: { title: 'Ofis', isFocused: true, bodyColumns: 120, placement: 'right', scroll: { offset: 0, bodyRows: 50 } } } as never
const motor = (on: On): void => {
  on('command.register', () => ({ value: { command: 'ofis' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.surfaces', () => ({ value: ['desktop'] }))
  on('session.usage', () => ({ value: { startedAt: 0, context: { window: 1_000_000, tokens: 211_000, percent: 21 }, rateLimits: [] } }) as never)
  on('agent.list', () => ({ value: [] as never }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
}
test('D12: mod yeniden yüklenince zamanlayıcısı kaybolan tepki balonu odada asılı kalmaz', async ($, on) => {
  // yeniden yükleme bekleyen zamanlayıcıları götürür: hiçbiri çalışmaz
  let an = N
  on('clock.now', () => ({ value: an }) as never)
  on('clock.after', () => ({ value: { cancel: () => undefined } }) as never)
  on('clock.every', () => ({ value: { cancel: () => undefined } }) as never)
  motor(on)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const ui = await $.ui.mount(DESK)
  const etiket = async (): Promise<string> => String((await ui.findAll({ type: 'Button' } as never)).find(q => String(q.key ?? q.props.key).startsWith('dokun-kisi:boss'))?.props.label)
  const anahtar = String((await ui.findAll({ type: 'Button' } as never)).map(q => String(q.key ?? q.props.key)).find(k => k.startsWith('dokun-kisi:boss')))
  await ui.press({ key: anahtar } as never)
  expect(await etiket()).toMatch(/^Patron: /)
  an += 60 * DK
  await ui.press({ key: 'settings' } as never)
  expect(await etiket()).toMatch(/^Dokun: /)
  await ui.unmount()
})

// 3.1: dokunma, kırbaç, "Daha hızlı ol de" ve küçük olaylar.
import { type TestBody, expect, mock } from 'claude-code/testing'
import type { Dokunma, TepkiDurumu, Usage, Worker } from '../types'
import { DILLER, setLang } from '../hooks/dil'
import { hamSahne, hudSvg, useHudTheme } from '../hooks/hud'
import { ozelHaller } from '../hooks/oda-canli'
import { gezdir, ilerlet, komsular } from '../hooks/oda-yol'
import { DILIM_MS, type OlayAdi, dilimOf, olaylar, sahneOf, yilbasi } from '../hooks/olay'
import { SOZ, TUR_SOZU, KIRBAC_SOZU, ESYA_SOZU } from '../hooks/sozler'
import { HIZLAN_ARA, TEPKI_MS, dokun, esyaSozu, havali, hizSozu, sozOf, sozlerOf } from '../hooks/tepki'
import { TEPKI_POZU } from '../hooks/turler'
import { bolgeler, yama } from '../hooks/yama'
import { test } from './zaman'

const N = Date.UTC(2026, 11, 22, 11, 24, 0)
const kur = (o: Partial<Worker>): Worker => ({
  id: 'x', n: 0, name: 'Yazılımcı', role: 'general-purpose', task: '', color: '#6A9BCC', seat: 0, activity: 'writing', bubble: '', detail: '', tools: 3, tokensOut: 0,
  since: N - 120_000, joinedAt: N - 540_000, model: 'claude-opus-5-6', ...o,
})
const patron = (o: Partial<Worker> = {}): Worker => kur({ id: 'boss', n: -1, name: 'Patron', role: 'Patron', activity: 'thinking', ...o })
const HALLER: Array<Partial<Worker>> = [
  { duty: 'builder' },
  { duty: 'evaluator', activity: 'running', kind: 'external', via: 'gpt', model: 'gpt-6.1-sol' },
  { duty: 'general', activity: 'done', endedAt: N - 20_000 },
  { duty: 'general', activity: 'failed', fault: 'zaman-asimi' },
  { duty: 'planner', activity: 'waiting', wait: { kind: 'izin', tool: 'Bash', at: N - 60_000 } },
  { duty: 'general', activity: 'idle', stopped: 1, endedAt: N - 5000 },
  { duty: 'explorer', activity: 'reading', kind: 'external', via: 'harici', model: 'glm-5.3' },
  { duty: 'general', activity: 'idle' },
]
const ekip = (n: number): Worker[] => [patron(), ...Array.from({ length: n }, (_, i) => kur({ id: `a${i}`, n: i, name: `Yazılımcı ${i + 1}`, ...HALLER[i % 8] }))]
const kullanim = { ctxPct: 46, ctxTokens: 460_000, ctxWindow: 1_000_000, usd: 1, at: N, history: [], limits: [{ kind: 'seven_day', pct: 40, resetsAt: new Date(N + 3 * 86_400_000).toISOString() }] } as unknown as Usage
const turn = { active: true, startedAt: N, steps: 1, turns: 1, plan: { done: 3, total: 7 } }
const girdi = (workers: Worker[], W: number, H: number, now = N, motion = true) => {
  const g = { workers, usage: kullanim, turn, now, motion, width: W, fill: H }
  const { gelenler, ...oda } = hamSahne(g)

  return { ...g, bellek: ilerlet(undefined, oda, gelenler, now, motion) }
}
/** O dilimin olayları, panelin kurduğu gibi. */
const gunluk = (g: ReturnType<typeof girdi>, now: number) => olaylar(g.workers, id => g.bellek.kisi.has(id), komsular(g.bellek, now), now, saatOf(now))

// ——— E1 ————————————————————————————————————————————————————————

test('E1: tepkiler beş dilde, en az on ayrı söz ve hareket; art arda aynısı gelmez', () => {
  const hepsi = [...Object.values(SOZ).flat(), ...Object.values(TUR_SOZU)]
  expect(new Set(hepsi.map(s => s.s[0])).size).toBeGreaterThanOrEqual(20)
  expect(new Set(hepsi.map(s => s.h)).size).toBeGreaterThanOrEqual(10)
  for (const s of [...hepsi, ...Object.values(KIRBAC_SOZU).flat()]) {
    // her sözün hareketi vardır: iki ayrı poz ya da duran bir poz
    expect([s.h, TEPKI_POZU[s.h] !== undefined]).toEqual([s.h, true])
    for (const b of [s.s, s.k]) expect(b.filter(x => x.trim().length > 0).length).toBe(5)
  }
  for (const ruh of Object.keys(SOZ) as Array<keyof typeof SOZ>)
    for (const tur of ['soz', 'kirbac'] as const) {
      const adet = sozlerOf(ruh, 'codex', tur).length
      expect(adet).toBeGreaterThanOrEqual(2)
      let s: TepkiDurumu = {}
      let onceki = ''
      for (let i = 0; i < 300; i++) {
        s = dokun(s, { hedef: 'kisi:a', tur, adet, now: N + i * 5300 })
        const soz = sozOf(s.son as Dokunma, ruh, 'codex').s[0]
        expect(soz).not.toBe(onceki)
        onceki = soz
      }
    }
})

test('E1 + A3: dokunma yerleri kesişmez, resimden taşmaz; balonun yazısı beş dilde yerine sığar', { timeoutMs: 60_000 }, () => {
  useHudTheme('dark')
  const kusur: string[] = []
  for (const dil of DILLER) {
    setLang(dil)
    for (const [W, H] of [[280, 300], [320, 560], [520, 460], [760, 700], [1100, 760], [1880, 1100]] as const)
      for (const n of [1, 4, 10, 20]) {
        const g = girdi(ekip(n), W, H)
        const satirlar = bolgeler(g.bellek, g, false)
        let alt = 0
        for (const s of satirlar) {
          let sag = 0
          for (const b of s) {
            if (b.y < alt - 0.01 || b.x < sag - 0.01 || b.x + b.w > W + 0.01 || b.y + b.h > g.bellek.plan.H + 0.01) kusur.push(`${dil} ${W}x${H} ${n}: ${b.hedef} çakışıyor ya da taşıyor`)
            sag = b.x + b.w
          }
          alt = Math.max(...s.map(b => b.y + b.h))
        }
        if (n > 10) continue
        for (const b of satirlar.flat())
          for (let no = 0; no < b.adet; no++) {
            const y = yama(g, g.bellek, b, { hedef: b.hedef, tur: b.kisi ? 'soz' : 'esya', no, at: N, n: 1 }, N + 100)
            for (const q of y.kutular) if (q.x < y.x || q.y < y.y || q.x + q.w > y.x + y.w || q.y + q.h > y.y + y.h) kusur.push(`${dil} ${W}x${H} ${b.hedef}: "${q.s}" balondan taşıyor`)
            if (y.x < 0 || y.y < 0 || y.x + y.w > W || y.y + y.h > g.bellek.plan.H) kusur.push(`${dil} ${W}x${H} ${b.hedef}: yama resimden taşıyor`)
            if (y.kutular.length === 0) kusur.push(`${b.hedef} sözsüz`)
            if (y.svg.length > 65_536) kusur.push(`${b.hedef} yaması ${y.svg.length}`)
          }
      }
  }
  setLang('tr')
  expect(kusur.slice(0, 12)).toEqual([])
})

type On = Parameters<TestBody>[1]
const DESK = { plugin: 'piksel-ofis', component: 'Pane', surface: 'desktop', requestId: 'piksel-ofis', viewport: { columns: 160, rows: 60 }, props: { title: 'Ofis', isFocused: true, bodyColumns: 120, placement: 'right', scroll: { offset: 0, bodyRows: 50 } } } as never
function motor(on: On, gonder: 'olur' | 'birak' | 'hata' = 'olur') {
  const gelen: Array<{ text: string; asUser?: boolean; wait?: boolean }> = []
  const kutu: string[] = []
  on('command.register', () => ({ value: { command: 'ofis' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.surfaces', () => ({ value: ['desktop'] }))
  on('session.usage', () => ({ value: { startedAt: 0, context: { window: 1_000_000, tokens: 211_000, percent: 21 }, rateLimits: [{ kind: 'five_hour', percentUsed: 55 }] } }) as never)
  on('agent.list', () => ({ value: [] as never }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('tool.call', () => ({ result: {} }) as never)
  on('agent.spawn', () => ({ model: 'claude-opus-5-6', agentId: 'a1' }) as never)
  on('classic.Stop', () => ({}))
  on('prompt.submit', (_, e) => {
    gelen.push(e as never)
    if (gonder === 'hata') throw new Error('olmadı')

    return (gonder === 'birak' ? { drop: 'şimdi olmaz' } : { text: e.text }) as never
  })
  on('prompt.fill', (_, e) => {
    kutu.push((e as unknown as { text: string }).text)

    return { isFilled: true } as never
  })

  return { gelen, kutu }
}
const dugmeler = async (ui: { findAll(q: never): Promise<Array<{ key?: string; props: Record<string, unknown> }>> }): Promise<string[]> => (await ui.findAll({ type: 'Button' } as never)).map(b => String(b.key ?? b.props.key ?? b.props.label))

test('E1 + E2: tıklanan kişi karşılık verir, kırbaç alınır ve bırakılır; ana resim yerinde kalır, modele tek söz gitmez', async ($, on) => {
  const clock = mock.clock(on)
  const m = motor(on)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.agent.spawn({ prompt: 'Kodu yaz', description: 'Kodu yaz', subagentType: 'general-purpose' } as never)
  await clock.advance(1200)
  const ui = await $.ui.mount(DESK)
  await clock.advance(15_000)
  const resim = async (): Promise<string> => String((await ui.findAll({ type: 'Svg' } as never)).map(s => String(s.props.source)).sort((a, b) => b.length - a.length)[0])
  const once = await resim()
  const kisi = (await dugmeler(ui as never)).find(k => k.startsWith('dokun-kisi:boss')) as string
  expect(kisi).toBeDefined()
  const yamasi = async (): Promise<Record<string, unknown> | undefined> => (await ui.find({ type: 'Button', key: kisi } as never))?.props as never
  const bosAd = String((await yamasi())?.label)
  await ui.press({ key: kisi } as never)
  expect(String((await yamasi())?.label)).toMatch(/^Patron: .+/)
  expect(await resim()).toBe(once)
  await clock.advance(TEPKI_MS.soz + 100)
  expect(String((await yamasi())?.label)).toBe(bosAd)
  // kırbaç: alınca da dokunulan her yer karşılık verir; elde olduğu odadan ve düğmeden bellidir
  const yerler = async () => (await dugmeler(ui as never)).filter(k => k.startsWith('dokun-')).sort()
  const elsiz = await yerler()
  const kareler = async () => (await ui.findAll({ type: 'Svg' } as never)).filter(q => /Kırbaç elinde/.test(String(q.props.alt))).length
  expect(await kareler()).toBe(0)
  await ui.press({ key: 'kirbac' } as never)
  expect(await yerler()).toEqual(elsiz)
  expect(await kareler()).toBe(1)
  const esya = elsiz.find(k => k.startsWith('dokun-esya'))!
  await ui.press({ key: esya } as never)
  expect(String((await ui.find({ type: 'Button', key: esya } as never))?.props.label)).not.toMatch(/^Kırbaçla: /)
  await clock.advance(TEPKI_MS.kirbac + 100)
  await ui.press({ key: kisi } as never)
  expect(String((await yamasi())?.label)).toMatch(/^Patron: .+/)
  await clock.advance(TEPKI_MS.kirbac + 100)
  await ui.press({ key: 'kirbac' } as never)
  expect((await dugmeler(ui as never)).some(k => k.startsWith('dokun-esya'))).toBe(true)
  expect(m.gelen).toEqual([])
  expect(m.kutu).toEqual([])
  await ui.unmount()
})

for (const [ad, yol] of [['iletir', 'olur'], ['motor almazsa mesaj kutusuna koyar', 'birak']] as const)
  test(`E3: "Daha hızlı ol de" sohbete bir cümle ${ad}; dakikada en çok bir kez, hız kipine dokunmaz`, async ($, on) => {
    const clock = mock.clock(on)
    const m = motor(on, yol)
    await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
    await $.agent.spawn({ prompt: 'Kodu yaz', description: 'Kodu yaz', subagentType: 'general-purpose' } as never)
    await clock.advance(1200)
    const ui = await $.ui.mount(DESK)
    await ui.press({ key: 'hizlan' } as never)
    await ui.press({ key: 'hizlan' } as never)
    await clock.advance(20_000)
    await ui.press({ key: 'hizlan' } as never)
    expect(m.gelen.map(e => e.text)).toEqual(['Daha hızlı ilerle: gereksiz adımı atla.'])
    expect(m.kutu).toEqual(yol === 'birak' ? ['Daha hızlı ilerle: gereksiz adımı atla.'] : [])
    await clock.advance(HIZLAN_ARA)
    await ui.press({ key: 'hizlan' } as never)
    expect(m.gelen.length).toBe(2)
    for (const e of m.gelen) expect(e.text).not.toMatch(/^\s*\/|fast|hız kipi/i)
    await ui.unmount()
  })

test('E3: her dilin cümlesi düz sözdür, komut değildir', () => {
  for (const d of DILLER) {
    setLang(d)
    expect(hizSozu()).not.toMatch(/^\s*\/|\bfast\b/i)
  }
  setLang('tr')
})

// ——— F ————————————————————————————————————————————————————————

const saatOf = (now: number): { h: number; m: number } => {
  const d = new Date(now + 3 * 3_600_000)

  return { h: d.getUTCHours(), m: d.getUTCMinutes() }
}
test('F: bir günde sekiz olayın hepsi görülür, aynı dilimde en çok bir; hangi karede bakılırsa bakılsın aynısıdır', () => {
  // 24 tepki ve olay hareketi, on sekiz pozdan kurulur
  expect(Object.keys(TEPKI_POZU).length).toBeGreaterThanOrEqual(24)
  const g = girdi(ekip(8), 1100, 760)
  const gorulen = new Set<OlayAdi>()
  let cok = 0
  for (let d = 0; d < 720; d++) {
    const now = dilimOf(N) * DILIM_MS + d * DILIM_MS
    const o = gunluk(g, now)
    o.forEach(e => gorulen.add(e.ad))
    for (const e of o) cok = Math.max(cok, o.filter(x => x.at < e.at + e.sure && e.at < x.at + x.sure).length)
    expect(JSON.stringify(gunluk(g, now + 100_000).map(e => e.ad))).toBe(JSON.stringify(o.map(e => e.ad)))
  }
  for (const ad of ['kahve', 'esneme', 'sohbet', 'kedi', 'yagmur', 'kus', 'ucak', 'supurge'] as const) expect([ad, gorulen.has(ad)]).toEqual([ad, true])
  expect(cok).toBeLessThanOrEqual(2)
})

test('F + E4: her olay odada görünür; hareket kapalıyken çizilmez, bilgi durur', () => {
  useHudTheme('dark')
  const g = girdi(ekip(8), 1100, 760)
  const yazi = (s: string): string[] => [...s.matchAll(/<text[^>]*>([^<]*)</g)].map(m => m[1] as string)
  const sade = hudSvg(g).svg
  const kalan = new Set<string>(['kahve', 'esneme', 'sohbet', 'kedi', 'yagmur', 'kus', 'ucak', 'supurge'])
  for (let d = 0; d < 720 && kalan.size; d++) {
    const now = dilimOf(N) * DILIM_MS + d * DILIM_MS
    for (const e of gunluk(g, now)) {
      if (!kalan.delete(e.ad)) continue
      const olay = { ...e, at: N + 500 }
      // kahveye giden kalkıp mutfağa yürür
      const o = { ...g, ...(e.ad === 'kahve' ? { bellek: gezdir(g.bellek, e.kim as string, N + 500) } : {}), olaylar: [olay], ozel: ozelHaller([olay], [], new Map(), N) }
      const acik = hudSvg(o).svg
      expect([e.ad, acik !== sade]).toEqual([e.ad, true])
      const kapali = hudSvg({ ...o, motion: false }).svg
      expect(kapali).not.toMatch(/animation:/)
      // duvar saatinin dakikaları resmin içinde ilerler: durgun resimde yalnız ilki yazılıdır
      const saatsiz = (l: string[]) => l.filter(y => !/^[0-9][0-9]:[0-9][0-9]$/.test(y))
      expect(saatsiz(yazi(kapali))).toEqual(saatsiz(yazi(acik)))
    }
  }
  expect([...kalan]).toEqual([])
})

test('F: takılan, bekleyen, biten, iptal edilen ve yeniden deneyen ayrı sahnedir', () => {
  useHudTheme('dark')
  const act = (id: string) => ({ act: { loops: [{ id, at: N - 5000, until: N + 60_000 }] } }) as unknown as Partial<Worker>
  const hal: Record<string, Partial<Worker>> = {
    takilan: { activity: 'failed', fault: 'zaman-asimi' },
    deneyen: { activity: 'running', ...act('asiri-yuk-529') },
    biten: { activity: 'done', endedAt: N - 20_000 },
    iptal: { activity: 'idle', stopped: 1, endedAt: N - 20_000 },
    bekleyen: { activity: 'waiting', wait: { kind: 'izin', tool: 'Bash', at: N - 60_000 } },
  }
  const resim = new Map<string, string>()
  for (const [ad, o] of Object.entries(hal)) {
    const w = kur({ id: 'a0', ...o })
    expect(sahneOf(w, N)).toBe(ad === 'bekleyen' ? undefined : ad)
    resim.set(ad, hudSvg({ ...girdi([patron(), w], 760, 560, N, false) }).svg)
  }
  expect(new Set(resim.values()).size).toBe(5)
})

test('F: gizli sürprizler çalışır', () => {
  let s: TepkiDurumu = {}
  const vur = (hedef: string, tur: Dokunma['tur'], adet: number, i: number): Dokunma => {
    s = dokun(s, { hedef, tur, adet, now: N + i * 300 })

    return s.son as Dokunma
  }
  const l1 = Array.from({ length: 7 }, (_, i) => sozOf(vur('kisi:boss', 'soz', 5, i), 'patron', 'claude').s[0])
  expect(l1[6]).toBe('Tamam, sen kazandın!')
  expect(l1.slice(0, 6)).not.toContain('Tamam, sen kazandın!')
  const l2 = Array.from({ length: 5 }, (_, i) => sozOf(vur('kisi:a1', 'kirbac', 2, 10 + i), 'calisiyor', 'claude').s[0])
  expect(l2[4]).toMatch(/İstifa/)
  const l3 = Array.from({ length: 3 }, (_, i) => vur('esya:kedi#4', 'esya', ESYA_SOZU.kedi.length, 20 + i))
  expect(l3.map(havali)).toEqual([false, false, true])
  expect(esyaSozu(l3[2] as Dokunma)).toEqual(['Havalı, değil mi?'])
  // gece yarısı ve yılbaşı
  const w = ekip(4)
  const gece = Date.UTC(2026, 11, 22, 21, 4, 0)
  expect(gunluk(girdi(w, 1100, 760, gece), gece).map(e => e.ad)).toContain('ufo')
  useHudTheme('dark')
  const yil = Date.UTC(2026, 11, 31, 11, 24, 0)
  expect([yilbasi(12, 31), yilbasi(12, 22)]).toEqual([true, false])
  const isikli = (now: number, kar: boolean): string => hudSvg({ ...girdi(w, 1100, 760, now), kar }).svg
  expect(isikli(yil, true).length).toBeGreaterThan(isikli(yil, false).length)
})

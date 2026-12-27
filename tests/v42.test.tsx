// 4.2: bozuk deponun onarımı, haftalık ölçümler, tarama ve bakış sıklığı.
import type { EngineInterface } from 'claude-code'
import { type TestBody, expect, mock } from 'claude-code/testing'
import type { Sample } from '../hooks/logic'
import { al, bastakiNesne, onar, yaz } from '../hooks/kalici'
import { withSample } from '../hooks/logic'
import { boundsOf, sharedScan } from '../hooks/maliyet'
import { test } from './zaman'

const N = Date.UTC(2026, 11, 22, 11, 24, 0)
const KOK = 'C:/u/.claude/plugins'
const DEPO = `${KOK}/store/piksel-ofis_yerel-modlar-6f.json`
const KOMSU = `${KOK}/store/kota-bandi_yerel-modlar-80.json`

/** Diskteki dosyalar ve motorun deposu: depo dosyası JSON değilse her çağrı hata verir. */
function disk(dosyalar: Record<string, string>, o: { kapali?: boolean } = {}) {
  const f = new Map(Object.entries(dosyalar).map(([k, v]) => [k, { metin: v, v: 1, t: N - 60_000 }]))
  const yazilan: string[] = []
  const depo = (): Record<string, unknown> => {
    if (o.kapali) throw new Error('depo yok')

    return JSON.parse(f.get(DEPO)?.metin ?? '{}') as Record<string, unknown>
  }
  const koy = (yol: string, metin: string): void => {
    yazilan.push(yol)
    f.set(yol, { metin, v: (f.get(yol)?.v ?? 0) + 1, t: N })
  }
  const $ = {
    clock: { now: async () => N },
    env: { get: async (ad: string) => (ad === 'USERPROFILE' ? 'C:/u' : undefined) },
    store: {
      get: async (k: string) => depo()[k],
      set: async (k: string, v: unknown) => koy(DEPO, JSON.stringify({ ...depo(), [k]: v })),
    },
    fs: {
      list: async (yol: string) => [...f].filter(([k]) => k.startsWith(`${yol}/`)).map(([k, q]) => ({ name: k.slice(yol.length + 1), kind: 'file', isLink: false, size: q.metin.length, mtimeMs: q.t })),
      stat: async (yol: string) => ({ version: f.get(yol)!.v, mtimeMs: f.get(yol)!.t }),
      read: async (yol: string) => f.get(yol)!.metin,
      write: async (yol: string, metin: string, s?: { ifVersion?: number }) => {
        if (s?.ifVersion !== undefined && s.ifVersion !== f.get(yol)?.v) return { isSet: false, version: f.get(yol)?.v }
        koy(yol, metin)

        return { isSet: true, version: f.get(yol)!.v }
      },
    },
  } as unknown as EngineInterface

  return { $, f, yazilan, o }
}
const LIM = { seven_day: { reset: 'r', s: [[1, 2]] } }
const SAGLAM = JSON.stringify({ 'gun:2026-12-20:a': { usd: 4 }, lim: LIM, tercih: { lang: 'de' }, 'gun:2026-12-21:"}{': 1 }, null, 2)
const ARTIK = '\n007\n  }\n}\n'

test('4.2 depo: sonunda artık kalan dosya onarılır: sağlam bölüm kurtarılır, eski gün kayıtları tek yazımda gider, bozuk hâli kenarda durur', async () => {
  const { $, f, yazilan } = disk({ [DEPO]: SAGLAM + ARTIK, [KOMSU]: '{"a":1}' + ARTIK })
  await expect($.store.get('tercih')).rejects.toThrow()
  expect(await onar($, N)).toBe('tamam')
  expect(await al($, 'tercih')).toEqual({ lang: 'de' })
  expect(JSON.parse(f.get(DEPO)!.metin)).toEqual({ lim: LIM, tercih: { lang: 'de' } })
  const bozuk = yazilan.filter(y => y.startsWith(`${KOK}/data/piksel-ofis/bozuk/`))
  expect(bozuk).toHaveLength(1)
  expect(f.get(bozuk[0]!)!.metin).toBe(SAGLAM + ARTIK)
  // öteki modun dosyası, bozuk da olsa, onundur
  expect(yazilan).not.toContain(KOMSU)
  // sağlam dosyaya ikinci bakış bir şey yazmaz
  const n = yazilan.length
  await onar($, N + 60_000)
  expect(yazilan.length).toBe(n)
})

test('4.2 depo: kurtarılacak bir şey yoksa boş dosyayla açılır; yarım yazım beklenir; araya giren yazım ezilmez', async () => {
  const bos = disk({ [DEPO]: '\0\0\0' })
  await onar(bos.$, N)
  expect(bos.f.get(DEPO)!.metin).toBe('{}')
  const taze = disk({ [DEPO]: SAGLAM + ARTIK })
  expect(await onar(taze.$, N - 59_000)).toBe('sonra')
  expect(taze.yazilan).toEqual([])
  expect(bastakiNesne('{"a":"}\\"{"}x')).toEqual({ a: '}"{' })
  expect(bastakiNesne('{"a":1')).toBeUndefined()
  expect(bastakiNesne('x{"a":1}')).toBeUndefined()
})

test('4.2 depo: hiç yazılamıyorsa seçim yedekte durur, depo düzelince oraya geçer; başkasının bulduğu sürpriz silinmez', async () => {
  const d = disk({ [DEPO]: '{"surprizler":["ufo"]}' }, { kapali: true })
  await yaz(d.$, 'tercih', { lang: 'fr' })
  await yaz(d.$, 'surprizler', ['pes'])
  expect(await al(d.$, 'tercih')).toEqual({ lang: 'fr' })
  d.o.kapali = false
  await onar(d.$, N + 60_000)
  expect(JSON.parse(d.f.get(DEPO)!.metin)).toEqual({ surprizler: ['ufo', 'pes'], tercih: { lang: 'fr' } })
  // yedek bir kez taşınır: sonraki seçimin üstüne yazmaz
  await yaz(d.$, 'tercih', { lang: 'es' })
  await onar(d.$, N + 120_000)
  expect(await al(d.$, 'tercih')).toEqual({ lang: 'es' })
})

test('4.2 ölçüm: seksen okuma bütün haftaya yayılır, son saatler sık kalır', () => {
  let l: Sample[] = []
  const BAS = N - 7 * 24 * 3_600_000
  for (let t = BAS; t <= N; t += 5 * 60_000) l = withSample(l, t, ((t - BAS) / (N - BAS)) * 60)
  expect(l.length).toBeLessThanOrEqual(80)
  expect(l[0]![0]).toBe(BAS)
  expect(l.at(-1)![0]).toBe(N)
  expect(l.filter(([t]) => t > N - 6 * 3_600_000).length).toBeGreaterThanOrEqual(8)
  const ara = l.slice(1).map((q, i) => q[0] - l[i]![0])
  expect(Math.max(...ara)).toBeLessThan(18 * 3_600_000)
})

type On = Parameters<TestBody>[1]
const PANE = { plugin: 'piksel-ofis', component: 'Pane', surface: 'desktop', requestId: 'piksel-ofis', viewport: { columns: 160, rows: 60 }, props: { title: 'Ofis', isFocused: false, bodyColumns: 120, placement: 'right', scroll: { offset: 0, bodyRows: 50 }, view: {} } } as never
type Loose = Record<'session' | 'tool', Record<string, (e: unknown) => Promise<unknown>>>
function motor(on: On, o: { panel?: () => boolean; oku?: (yol: string) => string | undefined; kosu?: (argv: readonly string[]) => string | undefined } = {}) {
  const say = { liste: 0, dosya: 0, tarama: 0 }
  const yazilan = new Map<string, string>()
  on('command.register', () => ({ value: { command: 'ofis' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  if (o.panel) on('ui.panes', () => ({ value: [{ id: 'piksel-ofis', title: 'x', isShown: o.panel!(), isFocused: false, isPlaced: true }] }))
  on('session.surfaces', () => ({ value: ['desktop'] }))
  on('session.id', () => ({ value: 'c1' }))
  on('session.usage', () => ({ value: { startedAt: 0, context: { window: 1_000_000, tokens: 1000, percent: 1 }, rateLimits: [] } }) as never)
  on('session.measure', (_, e) => e as never)
  on('agent.list', () => { say.liste++; return { value: [] as never } })
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('env.get', (_, e) => ({ value: ({ LOCALAPPDATA: 'C:/u/L', USERPROFILE: 'C:/u' } as Record<string, string>)[e.name] }))
  on('fs.stat', () => { say.dosya++; throw new Error('missing') })
  on('fs.read', (_, e) => {
    const m = yazilan.get(e.path.replace(/\\/g, '/')) ?? o.oku?.(e.path.replace(/\\/g, '/'))
    if (m === undefined) throw new Error('missing')

    return { value: m }
  })
  on('fs.write', (_, e) => { yazilan.set(e.path.replace(/\\/g, '/'), e.text); return { value: undefined } as never })
  on('fs.list', () => { say.dosya++; return { value: [] as never } })
  on('process.run', (_, e) => {
    const c = e.argv.some(a => a.includes('maliyet-tara')) ? (say.tarama++, o.kosu?.(e.argv)) : undefined
    if (c === undefined) throw new Error('yok')

    return { value: { exitCode: 0, stdout: c, stderr: '' } } as never
  })
  on('tool.call', () => ({ result: {} }) as never)

  return { say, yazilan }
}

test('4.2 ölçüm: dolu liste donmaz; haberi eski kalan sohbet listeye yazmaz, pencere yenilenince liste baştan başlar', async ($0, on) => {
  const clock = mock.clock(on, { now: N })
  const RESET = new Date(N + 3 * 864e5).toISOString()
  let held = { value: { seven_day: { reset: RESET, s: Array.from({ length: 80 }, (_, i) => [N - (81 - i) * 600_000, i * 0.5]) } } as Record<string, { reset?: string; s: number[][] }>, version: 1 }
  let yazim = 0
  on('store.get', (_, e) => (e.key !== 'lim' ? { value: undefined } : e.isVersioned ? { value: held.value, version: held.version } : { value: held.value }) as never)
  on('store.set', (_, e) => {
    if (e.key === 'lim') { yazim++; held = { value: e.value as never, version: held.version + 1 } }

    return { value: { isSet: true, version: held.version } } as never
  })
  motor(on)
  const $ = $0 as unknown as Loose
  await $.session.start!({ cwd: '/', surface: 'desktop', isInteractive: true })
  const olc = (pct: number, reset = RESET) => $.session.measure!({ context: { window: 1_000_000 }, rateLimits: [{ kind: 'seven_day', percentUsed: pct, resetsAt: reset }], changed: ['rateLimits'] })
  await clock.advance(60_000)
  await olc(42)
  expect(held.value.seven_day!.s.at(-1)![1]).toBe(42)
  expect(held.value.seven_day!.s.length).toBe(80)
  // başka sohbetlerin eski okuması, kaymış birkaç saniyelik yenilenme anı ve geçen haftanınki
  yazim = 0
  await olc(40)
  await olc(42, new Date(Date.parse(RESET) + 2000).toISOString())
  await olc(99, new Date(N - 4 * 864e5).toISOString())
  expect(yazim).toBe(0)
  await olc(1, new Date(N + 10 * 864e5).toISOString())
  expect(held.value.seven_day!.s.map(q => q[1])).toEqual([1])
})

test('4.2 bakış: panel görünmüyorken ajan listesi, dosyalar ve tema çok seyrek okunur; açılınca hemen güncellenir', async ($0, on) => {
  const clock = mock.clock(on, { now: N })
  let acik = true
  const { say } = motor(on, { panel: () => acik })
  const $ = $0 as unknown as Loose
  await $.session.start!({ cwd: '/', surface: 'desktop', isInteractive: true })
  const olc = async (dakika: number): Promise<{ liste: number; dosya: number }> => {
    const bas = { ...say }
    for (let i = 0; i < dakika * 4; i++) {
      await $.tool.call!({ tool: 'Read', tool_use_id: `k${say.liste}-${i}`, file_path: 'C:/p/a.ts' })
      await clock.advance(15_000)
    }

    return { liste: say.liste - bas.liste, dosya: say.dosya - bas.dosya }
  }
  const gorunur = await olc(5)
  expect(gorunur.liste).toBeGreaterThan(100)
  acik = false
  await clock.advance(135_000)
  const gizli = await olc(5)
  expect(gizli.liste).toBeLessThanOrEqual(11)
  expect(gizli.dosya).toBeLessThan(gorunur.dosya / 10)
  const once = say.liste
  const ui = await $0.ui.mount(PANE)
  await clock.advance(300)
  expect(say.liste).toBeGreaterThan(once)
  await ui.unmount()
})

const kova = (o: number) => ({ 'claude-opus-5-5|L': { i: 0, o, w5: 0, w1: 0, r: 0, n: 1 } })
const sonuc = (at: number, sohbet: string, ek: Record<string, unknown> = {}): string => {
  const b = boundsOf(at)

  return JSON.stringify({ v: 1, at, bas: [b.day, b.week, b.month], bugun: kova(1e6), hafta: kova(2e6), ay: kova(3e6), sohbet: kova(9e6), sohbetler: { [sohbet]: kova(5e5) }, ...ek })
}

test('4.2 maliyet: tarama yalnız Sayaçlar görünürken ve on dakikada bir çalışır', async ($0, on) => {
  const clock = mock.clock(on, { now: N })
  const { say, yazilan } = motor(on, { kosu: () => sonuc(N, 'c1') })
  const $ = $0 as unknown as Loose
  await $.session.start!({ cwd: '/', surface: 'desktop', isInteractive: true })
  const ui = await $0.ui.mount(PANE)
  for (let i = 0; i < 20; i++) await clock.advance(60_000)
  expect(say.tarama).toBe(0)
  await ui.press({ key: 'tab-sayac' })
  await clock.advance(1000)
  expect(say.tarama).toBe(1)
  expect([...yazilan.keys()].some(k => k.endsWith('/plugins/data/piksel-ofis/maliyet-sonuc.json'))).toBe(true)
  for (let i = 0; i < 40; i++) {
    await ui.press({ key: 'settings' })
    await clock.advance(30_000)
  }
  expect(say.tarama).toBeGreaterThanOrEqual(2)
  expect(say.tarama).toBeLessThanOrEqual(3)
  await ui.press({ key: 'tab-ofis' })
  const n = say.tarama
  for (let i = 0; i < 30; i++) await clock.advance(60_000)
  expect(say.tarama).toBe(n)
  await ui.unmount()
})

test('4.2 maliyet: başka sohbetin taze taraması yeniden taranmadan kullanılır', async ($0, on) => {
  const clock = mock.clock(on, { now: N })
  const { say } = motor(on, { oku: y => (y.endsWith('/maliyet-sonuc.json') ? sonuc(N - 60_000, 'c1') : undefined) })
  const $ = $0 as unknown as Loose
  await $.session.start!({ cwd: '/', surface: 'desktop', isInteractive: true })
  const ui = await $0.ui.mount(PANE)
  await ui.press({ key: 'tab-sayac' })
  await clock.advance(1000)
  expect(say.tarama).toBe(0)
  const yazi = (await ui.findAll({ type: 'Text' })).map(t => t.text ?? '').join(' | ')
  expect(yazi).toMatch(/Bu sohbet.*\$10\.00/)
  await ui.unmount()
  const b = boundsOf(N)
  expect(sharedScan(sonuc(N, 'c1'), b, 'c2', N, 600_000)).toBeUndefined()
  expect(sharedScan(sonuc(N - 700_000, 'c1'), b, 'c1', N, 600_000)).toBeUndefined()
  expect(sharedScan(sonuc(N, 'c1', { kismi: true }), b, 'c1', N, 600_000)).toBeUndefined()
  expect(sharedScan(sonuc(N, 'c1'), { ...b, week: b.week + 1 }, 'c1', N, 600_000)).toBeUndefined()
  expect(sharedScan('bozuk', b, 'c1', N, 600_000)).toBeUndefined()
})

// 4.1 B: gösteri (`/ofis demo`) ve yüzeyler. Gösteri yalnız çizimdedir; kayda, sayaca ve modele hiçbir şey geçmez.
import { type TestBody, expect, mock } from 'claude-code/testing'
import { EN_COK, GOSTERI_MS, gercekVar, gosteriEkibi, komutOf, surenGosteri } from '../hooks/gosteri'
import { durumOf } from '../hooks/kisi'
import type { Worker } from '../types'
import { test } from './zaman'

const N = Date.UTC(2026, 11, 22, 11, 24, 0)
const boss = { id: 'boss', n: -1, name: 'Patron', role: 'Patron', task: '', color: '#D97757', seat: -1, activity: 'idle', bubble: '', detail: '', tools: 0, tokensOut: 0, since: N - 5000, joinedAt: N - 900_000 } as Worker

test('B1: komutun yanına yazılan: sayı, dur, sınır ve tanınmayan söz', () => {
  expect(komutOf(undefined)).toEqual({ tur: 'ac' })
  expect(komutOf('   ')).toEqual({ tur: 'ac' })
  expect(komutOf('demo')).toEqual({ tur: 'basla', n: 12 })
  expect(komutOf(' DEMO  40 ')).toEqual({ tur: 'basla', n: 40 })
  expect(komutOf('demo 0')).toEqual({ tur: 'yardim' })
  expect(komutOf('demo 99999')).toEqual({ tur: 'basla', n: EN_COK })
  for (const s of ['demo dur', 'demo stop', 'gösteri bitir']) expect(komutOf(s)).toEqual({ tur: 'dur' })
  for (const s of ['demo -5', 'demo 3.5', 'demo kırk', 'merhaba', 'demo 4 5']) expect(komutOf(s)).toEqual({ tur: 'yardim' })
})

test('B1: gösteri ekibi istenen sayıya ulaşır, her hâli gösterir; süresi, saat ve gerçek iş onu bitirir', () => {
  for (const n of [0, 1, 12, 60, 150]) {
    const g = { n, bas: N }
    expect(gosteriEkibi(g, boss, N + 60_000).length).toBe(n + 1)
    expect(new Set(gosteriEkibi(g, boss, N + 60_000).map(w => w.id)).size).toBe(n + 1)
  }
  const gorulen = new Set<string>()
  for (let t = 0; t < GOSTERI_MS; t += 5000) for (const w of gosteriEkibi({ n: 12, bas: N }, boss, N + t)) gorulen.add(durumOf(w, N + t))
  for (const d of ['calisiyor', 'takildi', 'bekliyor', 'bitti', 'bosta']) expect([d, gorulen.has(d)]).toEqual([d, true])
  // aynı an, aynı kare
  expect(gosteriEkibi({ n: 30, bas: N }, boss, N + 42_000)).toEqual(gosteriEkibi({ n: 30, bas: N }, boss, N + 42_000))
  const g = { n: 5, bas: N }
  expect(surenGosteri(g, [boss], N + 1000)).toEqual(g)
  expect(surenGosteri(g, [boss], N + GOSTERI_MS)).toBe(undefined)
  expect(surenGosteri(g, [boss], N - 60_000)).toBe(undefined)
  const ajan = { ...boss, id: 'a1', activity: 'writing' } as Worker
  expect(surenGosteri(g, [boss, ajan], N + 1000)).toBe(undefined)
  expect(gercekVar([boss, { ...ajan, endedAt: N, activity: 'done' } as Worker], N)).toBe(false)
  expect(gercekVar([{ ...boss, activity: 'waiting', wait: { kind: 'izin', tool: 'Bash', at: N } } as Worker], N)).toBe(true)
})

type On = Parameters<TestBody>[1]
const PANE = { plugin: 'piksel-ofis', component: 'Pane', surface: 'desktop', requestId: 'piksel-ofis', viewport: { columns: 160, rows: 60 }, props: { title: 'Ofis', isFocused: false, bodyColumns: 120, placement: 'right', scroll: { offset: 0, bodyRows: 50 }, view: {} } }
/** Motorun bu sınamaya yeten hâli; modele ve komut kaydına gidenleri tutar. */
function motor(on: On) {
  const olan = { prompt: 0, komut: undefined as undefined | { description?: string; immediate?: boolean; argumentHint?: string }, acilan: 0 }
  on('command.register', (_, e) => { olan.komut = e as never; return { value: { command: 'ofis' } } })
  on('ui.open', () => { olan.acilan++; return { value: { isPlaced: true } } })
  on('session.surfaces', () => ({ value: ['desktop'] }))
  on('session.id', () => ({ value: 'c1' }))
  on('session.usage', () => ({ value: { startedAt: 0, context: { window: 1_000_000, tokens: 211_000, percent: 21 }, rateLimits: [{ kind: 'seven_day', percentUsed: 55, resetsAt: new Date(N + 3 * 864e5).toISOString() }] } }) as never)
  on('agent.list', () => ({ value: [] as never }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('env.get', () => ({ value: undefined }) as never)
  on('fs.stat', () => { throw new Error('missing') })
  on('fs.read', () => { throw new Error('missing') })
  on('fs.list', () => ({ value: [] as never }))
  on('process.run', () => ({ value: { exitCode: 0, stdout: '', stderr: '' } }) as never)
  on('prompt.submit', () => { olan.prompt++; return {} as never })
  on('tool.call', () => ({ result: {} }) as never)

  return olan
}
/** Eklentinin kaydını dışarıdan okuyan küçük eklenti. */
const OKUYUCU = {
  name: 'gosteri-okuyucu',
  register(on: (event: 'command.run', match: { command: string }, hook: ($: { state: { get: (ref: { plugin: 'piksel-ofis'; key: 'workers' }) => Promise<{ value?: unknown }> } }) => Promise<{ text: string }>) => void) {
    on('command.run', { command: 'oku-workers' }, async $ => ({ text: JSON.stringify((await $.state.get({ plugin: 'piksel-ofis', key: 'workers' })).value ?? null) }))
  },
} as never
type Kos = { command: { run: (e: unknown) => Promise<{ text?: string }> }; state: { get: (r: unknown) => Promise<{ value?: unknown }> } }
const metin = (x: unknown): string => JSON.stringify(x, (k, v) => (k === 'source' ? undefined : v))

test('B1: /ofis demo odayı doldurur, her sekmede gerçek olmadığını yazar; kayda ve modele bir şey geçmez; düğme, dur ve süre bitirir', { plugins: [OKUYUCU] } as never, async ($, on) => {
  const clock = mock.clock(on, { now: N })
  const olan = motor(on)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const kos = (args: string) => ($ as unknown as Kos).command.run({ command: 'ofis', args })
  expect(olan.komut?.description ?? '').toMatch(/içinde çalışan bir mod/)
  expect(olan.komut?.immediate).toBe(true)
  await clock.advance(3000)
  const ui = await $.ui.mount(PANE as never)
  const kisiSay = async (): Promise<number> => (await ui.findAll({ type: 'Button' })).filter(b => String(b.key ?? '').startsWith('dokun-kisi:gosteri-')).length
  const yazi = async (): Promise<string> => metin(await ui.findAll({ type: 'Text' }))
  expect(await yazi()).not.toMatch(/Gösteri, gerçek değil/)
  expect(await yazi()).toContain('Şu an çalışan yok.')
  expect((await kos('demo 9')).text ?? '').toMatch(/9 uydurma ajan.*Token harcamaz/)
  await clock.advance(20_000)
  expect(await yazi()).toMatch(/Gösteri, gerçek değil/)
  // özet "çalışıyor" derken düğmenin yanında "çalışan yok" yazmaz
  expect(await yazi()).toContain('çalışıyor')
  expect(await yazi()).not.toContain('Şu an çalışan yok.')
  expect(await yazi()).toContain('Gösteride kapalı')
  expect(await kisiSay()).toBeGreaterThanOrEqual(6)
  // çalışanların kaydında yalnız patron durur
  const okunan = JSON.parse((await ($ as unknown as Kos).command.run({ command: 'oku-workers' })).text ?? 'null') as Worker[] | { value: Worker[] }
  const kayit = Array.isArray(okunan) ? okunan : okunan.value
  expect(kayit.map(w => w.id)).toEqual(['boss'])
  // uydurma ekip çalışıyor diye sohbete söz gitmez
  await ui.press({ key: 'hizlan' } as never)
  expect(olan.prompt).toBe(0)
  await ui.press({ key: 'tab-sayac' } as never)
  expect(await yazi()).toMatch(/Gösteri, gerçek değil/)
  await ui.press({ key: 'tab-ofis' } as never)
  await ui.press({ key: 'gosteri-dur' } as never)
  await clock.advance(3000)
  expect(await yazi()).not.toMatch(/Gösteri, gerçek değil/)
  expect(await kisiSay()).toBe(0)
  expect((await kos('demo dur')).text).toBe('Süren gösteri yok.')
  await kos('demo 4')
  await clock.advance(15_000)
  expect(await yazi()).toMatch(/Gösteri, gerçek değil/)
  await clock.advance(GOSTERI_MS)
  expect(await yazi()).not.toMatch(/Gösteri, gerçek değil/)
  expect((await kos('zıpla')).text ?? '').toMatch(/Kullanım/)
  await ui.unmount()
})

test('B2: masaüstü, VS Code, mobil ve terminal: hepsinde kimin ne yaptığı okunur; dokunma düğmesi yalnız masaüstünde', async ($, on) => {
  const clock = mock.clock(on, { now: N })
  motor(on)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await ($ as unknown as Kos).command.run({ command: 'ofis', args: 'demo 3' })
  await clock.advance(16_000)
  for (const surface of ['desktop', 'vscode', 'mobile', 'terminal'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface } as never)
    const y = metin(await ui.findAll({ type: 'Text' }))
    expect([surface, /çalışıyor/.test(y), /Gösteri, gerçek değil/.test(y), /Dedektif/.test(y)]).toEqual([surface, true, true, true])
    const dugme = (await ui.findAll({ type: 'Button' })).filter(b => String(b.key ?? '').startsWith('dokun-')).length
    expect([surface, dugme > 0]).toEqual([surface, surface === 'desktop'])
    expect([surface, (await ui.findAll({ type: 'Svg' })).length > 0]).toEqual([surface, surface !== 'terminal'])
    await ui.unmount()
  }
})

// Panel ve kişinin sözleri: durum, özet, sıra, liste satırı, hakkın gidişi, ölçüler; sıkıştırma ayarı yok.
// (Odanın çizimi oda.test.tsx'te sınanır.)
import { expect, mock } from 'claude-code/testing'
import type { Usage, Worker } from '../types'
import { applyLoop } from '../hooks/activities'
import { setLang } from '../hooks/dil'
import { baglamYazisi, hakYazisi, hudSvg, ozetYazisi } from '../hooks/hud'
import { durumOf, kilitli, kisaSoz, ozetOf, satir, sirala, sureOf, uyur } from '../hooks/kisi'
import { forecast, modelLine, readTool } from '../hooks/logic'
import { cubuk, kisalt, olcuOf, sekmeOf } from '../hooks/panel'
import { yaziEn } from '../hooks/oda-plan'
import { test } from './zaman'

const N = Date.UTC(2026, 11, 22, 11, 24, 0)
const DK = 60_000
const kur = (o: Partial<Worker>): Worker => ({
  id: 'x',
  n: 0,
  name: 'Yazılımcı',
  role: 'general-purpose',
  task: '',
  color: '#6A9BCC',
  seat: 0,
  activity: 'writing',
  bubble: '',
  detail: '',
  tools: 3,
  tokensOut: 0,
  since: N - 2 * DK,
  joinedAt: N - 9 * DK,
  model: 'claude-opus-5-6',
  ...o,
})
const patron = (o: Partial<Worker> = {}): Worker =>
  kur({ id: 'boss', n: -1, name: 'Patron', role: 'Patron', seat: -1, activity: 'thinking', plan: { done: 3, total: 7 }, ...o })
const ADLAR = ['Yazılımcı', 'Dedektif', 'Test Mühendisi', 'Dış Uzman', 'Araştırmacı', 'Eleştirmen', 'Değerlendirici', 'Dış Uzman 2']
const ISLER: Array<Partial<Worker>> = [
  { duty: 'builder', activity: 'writing', screen: { kind: 'file-write', label: 'layout.ts', at: N } },
  { duty: 'explorer', activity: 'reading', screen: { kind: 'file-read', label: 'events.ts', at: N } },
  { duty: 'evaluator', activity: 'running', screen: { kind: 'cmd', label: 'npm test', at: N } },
  { duty: 'critic', activity: 'thinking', kind: 'external', via: 'gpt', model: 'gpt-6.1-sol' },
  { duty: 'explorer', activity: 'web', screen: { kind: 'site', label: 'docs', at: N } },
  { duty: 'planner', activity: 'planning' },
  { duty: 'general', activity: 'done', endedAt: N - 20_000 },
  { duty: 'general', activity: 'failed', fault: 'zaman-asimi', kind: 'external', via: 'agy', model: 'gemini-4-argon' },
]
const ekip = (n: number, o: (i: number) => Partial<Worker> = () => ({})): Worker[] => [
  patron(),
  ...Array.from({ length: n }, (_, i) =>
    kur({ id: `a${i}`, n: i, seat: i, name: i < 8 ? (ADLAR[i] as string) : `${ADLAR[i % 7]} ${2 + (i >> 3)}`, joinedAt: N - 9 * DK + i, ...ISLER[i % 8], ...o(i) }),
  ),
]
const izin = (at: number): Partial<Worker> => ({ activity: 'waiting', wait: { kind: 'izin', tool: 'Bash', at }, endedAt: undefined, fault: undefined })
const usage = {
  ctxPct: 46,
  ctxTokens: 460_000,
  ctxWindow: 1_000_000,
  limits: [{ kind: 'seven_day', pct: 62, resetsAt: new Date(N + 96 * 3_600_000).toISOString() }],
  usd: 1,
  at: N,
  history: [],
} as unknown as Usage
const turn = { active: true, startedAt: N, steps: 1, turns: 1, plan: { done: 3, total: 7 } }
const ciz = (workers: Worker[], width: number, fill: number) => hudSvg({ workers, usage, turn, now: N, motion: true, width, fill })

test('v3: durum, özet ve sıra: takılan ve bekleyen önce, patron, çalışan, boşta, biten; patron sayıya katılmaz', () => {
  setLang('tr')
  const w = ekip(8, i => (i === 5 ? izin(N - 3 * DK) : i === 4 ? { activity: 'idle' } : {}))
  expect(w.map(x => durumOf(x, N))).toEqual(['calisiyor', 'calisiyor', 'calisiyor', 'calisiyor', 'calisiyor', 'bosta', 'bekliyor', 'bitti', 'takildi'])
  expect(ozetYazisi(ozetOf(w, N))).toBe('1 seni bekliyor · 1 takıldı · 4 çalışıyor · 1 boşta · 1 bitti')
  expect(sirala(w, N).map(x => x.id)).toEqual(['a7', 'a5', 'boss', 'a0', 'a1', 'a2', 'a3', 'a4', 'a6'])
  // patron seni bekliyorsa sayılır ve masasında el kaldırır
  const pb = [patron(izin(N))]
  expect(ozetYazisi(ozetOf(pb, N))).toBe('1 seni bekliyor')
  expect(ciz(pb, 736, 560).svg).toContain('id="claude-el1"')
  setLang('en')
  expect(ozetYazisi(ozetOf(w, N))).toBe('1 needs you · 1 stuck · 4 working · 1 idle · 1 done')
  setLang('tr')
})

test('v3: kişinin sözleri: döşemede birkaç sözcük, listede tek satır iş, süre dakikayla', () => {
  setLang('tr')
  const w = kur({ screen: { kind: 'file-write', label: 'layout.ts', at: N }, task: 'Yerleşimi yenile' })
  expect(kisaSoz(w, N)).toBe('layout.ts')
  expect(satir(w, N)).toBe('Yazıyor: layout.ts · Yerleşimi yenile')
  expect(sureOf(w, N)).toBe('9dk')
  expect(sureOf(kur({ joinedAt: N - 20_000, endedAt: N }), N)).toBe('<1dk')
  const b = kur(izin(N - 3 * DK))
  expect(kisaSoz(b, N)).toBe('kapıda')
  expect(kisaSoz(b, N, true)).toBe('bekliyor')
  expect(satir(b, N)).toBe('Bash için izin istiyor')
  expect(sureOf(b, N)).toBe('3dk')
  expect(satir(kur({ activity: 'waiting', wait: { kind: 'soru', at: N } }), N)).toBe('Sorusuna yanıt bekliyor')
  expect(kisaSoz(kur({ activity: 'failed', fault: 'zaman-asimi' }), N)).toBe('takıldı')
  expect(kisaSoz(kur({ activity: 'compacting' }), N)).toBe('toparlıyor')
  expect(kisaSoz(kur({ activity: 'done' }), N)).toBe('bitti')
})

test('v3: satır bir şeyi iki kez söylemez: araç kendi adıyla, balon yalnız eklediğiyle, iki dilde', () => {
  const de = (tool: string, input: Record<string, unknown>): string => {
    const r = readTool(tool, input)

    return satir(patron({ plan: undefined, ...r, screen: { ...r.screen, at: N } }), N)
  }
  const soyle = (): string[] => [
    de('Read', { file_path: 'a/b.ts' }),
    de('Bash', { command: 'npm test', description: 'Run the tests' }),
    de('Grep', { pattern: 'foo' }),
    de('Task', { description: 'Check it' }),
    de('TodoWrite', {}),
    de('mcp__icloud__list_events', {}),
    satir(patron({ activity: 'thinking', think: 'debug', bubble: 'Hata avında: the seat map is stale' }), N),
    satir(patron({ activity: 'delegating', bubble: 'Yardımcımı bekliyorum…', wait: { kind: 'yardimci', at: N } }), N),
    satir(patron({ activity: 'thinking', bubble: 'Sırada: Komut' }), N),
  ]
  setLang('tr')
  expect(soyle()).toEqual([
    'Okuyor: b.ts',
    'Komut çalıştırıyor: npm test · Run the tests',
    'Arıyor: foo',
    'Görev dağıtıyor: Check it',
    'Planlıyor',
    'Kullanıyor: icloud',
    'Hata avında · the seat map is stale',
    'Görev dağıtıyor · Yardımcımı bekliyorum…',
    'Düşünüyor · Sırada: Komut',
  ])
  setLang('en')
  expect(soyle()).toEqual([
    'Reading: b.ts',
    'Running a command: npm test · Run the tests',
    'Searching: foo',
    'Handing out jobs: Check it',
    'Planning',
    'Using: icloud',
    'Bug hunting · the seat map is stale',
    'Handing out jobs · Waiting for my helper…',
    'Thinking · Next: Command',
  ])
  setLang('tr')
})

test('v3: kilit: Claude ajanları boşta sayılır ve uyur, dış çalıştırma işini sürdürür, bekleyen kapıda kalır', () => {
  setLang('tr')
  const kilit = applyLoop(undefined, { id: 'kota-oturum', at: N, global: true, resetAt: N + 3 * 60 * DK }, N)
  const ekipte = [
    patron({ activity: 'failed', act: kilit }),
    kur({ id: 'a' }),
    kur({ id: 'd', kind: 'external', via: 'gpt', model: 'gpt-6.1-sol' }),
    kur({ id: 'b', ...izin(N) }),
  ]
  const w = kilitli(ekipte, N)
  expect(ozetYazisi(ozetOf(w, N))).toBe('1 seni bekliyor · 1 takıldı · 1 çalışıyor · 1 boşta')
  expect(w.map(x => uyur(x, N))).toEqual([true, true, false, false])
  // kilit yokken ekip olduğu gibi kalır
  const acik = [patron(), kur({ id: 'a' })]
  expect(kilitli(acik, N)).toBe(acik)
})

test('v3: hakkın gidişi iki dilde, yenilenme süresini ikinci kez söylemeden', () => {
  const at = (gun: number): string => new Date(N + gun * 24 * 60 * DK).toISOString()
  const soz = (): string[] => [
    forecast('seven_day', 62, at(4), [], N).line,
    forecast('seven_day', 30, at(4), [], N).line,
    forecast('seven_day', 0, undefined, [], N).line,
  ]
  setLang('tr')
  expect(soz()).toEqual(['bu hızla Per 10:31 gibi biter, yenilenmeden 2g 3sa önce', 'bu hızla yeter, o ana ≈%30 kalır', 'ilk mesajla başlar'])
  expect(modelLine('claude-opus-5-6', 'high')).toBe('Opus 5.6 · yüksek')
  setLang('en')
  expect(soz()).toEqual(['at this pace it runs out around Thu 10:31, 2d 3h before renewal', 'it lasts at this pace, ≈30% left by then', 'starts with the first message'])
  expect(modelLine('claude-opus-5-6', 'high')).toBe('Opus 5.6 · high')
  setLang('tr')
})

test('v3: panelin düzeni: içerik eni 640 ve 900 px kırılma noktaları; sahnenin boyu yalnız panelin boyuna bağlı', () => {
  expect(olcuOf(40, 56, 1).duzen).toBe('dar')
  expect(olcuOf(84, 56, 1).duzen).toBe('dar')
  expect(olcuOf(85, 56, 1).duzen).toBe('orta')
  expect(olcuOf(117, 56, 1).duzen).toBe('orta')
  expect(olcuOf(118, 56, 1).duzen).toBe('genis')
  const g = olcuOf(235, 56, 1)
  expect(g.sahneEn + 42 * 8).toBe(g.en)
  // eski sekme adları
  expect(['ofis', 'ekip', 'akis', undefined].map(sekmeOf)).toEqual(['ofis', 'ofis', 'ofis', 'ofis'])
  expect(['sayac', 'baglam', 'maliyet'].map(sekmeOf)).toEqual(['sayac', 'sayac', 'sayac'])
  // çubuk: parçalar toplamı eni aşmaz
  const c = cubuk(
    200,
    [
      { oran: 0.7, renk: '#111111' },
      { oran: 0.6, renk: '#222222' },
    ],
    '#333333',
  )
  expect(c).toContain('<rect x="140" width="60"')
})

test('v3: listede sığmayan sözün ortası düşer; ne yaptığı ve işi kalır', () => {
  const soz = 'Görev dağıtıyor · Plan 3/7 · Üç işi ekibe dağıtıyorum'
  expect(kisalt(soz, 252)).toBe('Görev dağıtıyor · Üç işi ekibe dağıtıyorum')
  expect(kisalt(soz, 400)).toBe(soz)
  // iki parçalı söz bölünmez: sonu satırda '…' ile biter
  expect(kisalt('Yazıyor: layout.ts · Yerleşimi yenile', 40)).toBe('Yazıyor: layout.ts · Yerleşimi yenile')
})

test('v3: alt satır ve ölçüler: bağlam doluluğu ve en dar pencerenin kalanı, iki dilde', () => {
  setLang('tr')
  expect(baglamYazisi(usage)).toBe('Bağlam %46')
  expect(hakYazisi(usage)).toBe('Haftalık hak %38 kaldı')
  setLang('en')
  expect(baglamYazisi(usage)).toBe('Context 46%')
  expect(hakYazisi(usage)).toBe('Weekly limit 38% left')
  setLang('tr')
  expect(hakYazisi({ limits: [] } as unknown as Usage)).toBe('')
  expect(yaziEn('', 12)).toBe(0)
})

// ——— panel, motorun içinde ———

const PANE = {
  plugin: 'piksel-ofis',
  component: 'Pane',
  requestId: 'piksel-ofis',
  props: { title: 'Claude Ofis', isFocused: false, bodyColumns: 160, placement: 'dock', scroll: { offset: 0, bodyRows: 60 }, view: {} },
} as const
type Govde = Extract<Parameters<typeof test>[1], (...a: never[]) => unknown>
function motor(on: Parameters<Govde>[1]): void {
  on('command.register', () => ({ value: { command: 'ofis' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.surfaces', () => ({ value: ['desktop'] }))
  on('session.usage', () => ({
    value: { startedAt: 0, context: { window: 1_000_000, tokens: 211_000, percent: 21 }, rateLimits: [{ kind: 'seven_day', percentUsed: 55 }] },
  }))
  on('agent.list', () => ({ value: [] as never }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.id', () => ({ value: 'test-chat' }))
  on('env.get', () => ({ value: undefined }))
  on('fs.stat', () => {
    throw new Error('missing')
  })
  let n = 0
  on('agent.spawn', () => ({ model: 'claude-opus-5-6', agentId: `a${++n}` }))
  on('tool.call', () => ({ result: {} }) as never)
  on('classic.Stop', () => ({}))
}
const iseAl = ($: unknown, description: string): Promise<unknown> =>
  ($ as { agent: { spawn: (e: unknown) => Promise<unknown> } }).agent.spawn({ prompt: description, description, subagentType: 'Explore' })

test('v3 ölçüt 6: iki sekme ve Ayarlar; sıkıştırma ayarı ve düğmesi hiçbir yüzeyde yok, sıkıştırma görüntüsü var', { timeoutMs: 60_000 }, async ($, on) => {
  const clock = mock.clock(on)
  motor(on)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await clock.advance(1200)
  for (const surface of ['desktop', 'terminal'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })
    const oku = async (): Promise<string> =>
      ((await ui.findAll({ type: 'Button' })) as unknown as Array<{ text: string; props: { label?: string } }>).map(b => b.props.label ?? b.text).join(' | ')
    expect(await oku(), surface).toContain('Ofis')
    expect(await oku(), surface).toContain('Sayaçlar')
    if (!(await ui.find({ key: 'motion' }))) await ui.press({ key: 'settings' })
    for (const tab of ['tab-ofis', 'tab-sayac']) {
      await ui.press({ key: tab })
      const s = await oku()
      expect(s, `${surface} ${tab}`).toContain('Hareket: açık')
      expect(s, `${surface} ${tab}`).not.toMatch(/sıkıştır|compact/i)
      expect(await ui.find({ key: 'auto' })).toBeFalsy()
      expect(await ui.find({ key: 'compact' })).toBeFalsy()
    }
    await ui.press({ key: 'tab-ofis' })
    await ui.unmount()
  }
  // görüntü kalır: patronun bağlam sebili boşalıp dolar
  expect(ciz([patron({ activity: 'compacting' })], 736, 560).svg).toContain('class="bosal"')
  expect(ciz([patron()], 736, 560).svg).not.toContain('class="bosal"')
})

test('v3: liste kişileri anlatır: satır düğmedir ve o ajanın konuşmasını açar; dar ve geniş panelde aynı kişiler', { timeoutMs: 60_000 }, async ($, on) => {
  const clock = mock.clock(on)
  motor(on)
  const acilan: unknown[] = []
  on('ui.view', (_, e) => {
    acilan.push((e as { agentId?: string }).agentId)

    return { value: undefined } as never
  })
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await iseAl($, 'Logları tara')
  await clock.advance(1200)
  for (const [bodyColumns, en] of [
    [45, 320],
    [100, 760],
    [200, 1560 - 336],
  ] as const) {
    const ui = await $.ui.mount({ ...PANE, props: { ...PANE.props, bodyColumns }, surface: 'desktop' })
    const resimler = (await ui.findAll({ type: 'Svg' })) as unknown as Array<{ props: { width: number; source: string; alt: string; isInteractive?: boolean } }>
    const sahne = resimler.find(r => r.props.width === en)
    expect(sahne, `${bodyColumns}`).toBeTruthy()
    expect(sahne?.props.isInteractive).toBeFalsy()
    expect(sahne?.props.alt).toContain('Kâşif')
    const satirlar = (await ui.findAll({ type: 'Button' })) as unknown as Array<{ key?: string; props: { label?: string } }>
    expect(satirlar.map(b => b.props.label ?? '').filter(l => /^(Patron|Kâşif)/.test(l)).length).toBe(2)
    await ui.press({ key: 'kisi-a1' })
    await ui.unmount()
  }
  expect(acilan).toEqual(['a1', 'a1', 'a1'])
})

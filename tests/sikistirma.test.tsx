// v3: ofiste bağlam sıkıştırma ayarı, düğmesi, eşiği ve tetiklemesi yok; ofis yalnız gösterir. Motorun (ya da senin)
// sıkıştırman sahnede bir olaydır: patron masayı toplar, eski yüzde silinir, arka planda önceden hazırlanan özet görünmez.
// 2.x'in diskte kalan ayarı okunmaz, yazılmaz, silinmez. Bağlam sekmesi üst çubukla aynı paydayı kullanır.
import { expect, mock } from 'claude-code/testing'
import { test } from './zaman'

import { setLang } from '../hooks/dil'
import { hudSvg } from '../hooks/hud'

type TestBody = Extract<Parameters<typeof test>[1], (...args: never[]) => unknown>
type On = Parameters<TestBody>[1]

const PANE = {
  plugin: 'piksel-ofis',
  component: 'Pane',
  requestId: 'piksel-ofis',
  props: {
    title: 'Claude Ofis',
    isFocused: false,
    bodyColumns: 160,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 60 },
    view: {},
  },
} as const

const SHARED = 'C:/kullanici/.claude/plugins/data/claude-auto-compact'
// a compaction leaves at least one message: the summary
const SUMMARY = { role: 'user', text: 'özet', toolUses: [] }

/** A small plugin that reads one of the office's stored values (any plugin may read any plugin's state). */
const OKUYUCU = {
  name: 'sikistirma-okuyucu',
  register(
    on: (
      event: 'command.run',
      match: { command: string },
      hook: (
        $: { state: { get: (ref: { plugin: 'piksel-ofis'; key: 'usage' | 'breakdown' | 'workers' }) => Promise<{ value?: unknown }> } },
        e: { args: string },
      ) => unknown,
    ) => unknown,
  ) {
    // (a state reference is spelled out whole at the call: one command per value)
    on('command.run', { command: 'okuyucu-usage' }, async $ => {
      const held = await $.state.get({ plugin: 'piksel-ofis', key: 'usage' })

      return { text: JSON.stringify(held.value ?? null) }
    })
    on('command.run', { command: 'okuyucu-breakdown' }, async $ => {
      const held = await $.state.get({ plugin: 'piksel-ofis', key: 'breakdown' })

      return { text: JSON.stringify(held.value ?? null) }
    })
    on('command.run', { command: 'okuyucu-workers' }, async $ => {
      const held = await $.state.get({ plugin: 'piksel-ofis', key: 'workers' })

      return { text: JSON.stringify(held.value ?? null) }
    })
  },
} as never

async function stored<T>($: { command: { run: (e: never) => Promise<unknown> } }, key: 'usage' | 'breakdown' | 'workers'): Promise<T> {
  const got = ((await ($.command.run as (e: unknown) => Promise<unknown>)({ command: `okuyucu-${key}`, args: '' })) as { text?: string }).text
  const v = JSON.parse(got ?? 'null') as { shape?: string; value?: unknown } | null
  // an atom given a shape keeps { shape, value }
  return (v && typeof v === 'object' && 'shape' in v ? v.value : v) as T
}

type World = {
  /** the engine's auto compact threshold in tokens (absent: off, or an engine that does not say) */
  threshold?: number
  /** the compaction window the breakdown measures against */
  rawMax?: number
  chat: string
  /** 'ok': it compacts; 'refuse': both ways are refused */
  compact: 'ok' | 'refuse'
  /** this process's environment beyond USERPROFILE */
  env?: Record<string, string>
}

/** The engine as the office meets it, with what it wrote, toasted and compacted kept for the test. */
function kur(on: On, w: World) {
  const written: Record<string, string> = {}
  const toasts: string[] = []
  const seen = { compacts: 0, tries: 0, typed: 0, reads: [] as string[], usageReads: 0, removed: [] as string[] }
  const norm = (p: string) => p.replace(/\\/g, '/')
  on('command.register', () => ({ value: { command: 'ofis' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.surfaces', () => ({ value: ['desktop'] }))
  on('session.usage', (_, e) => {
    const args = (e ?? {}) as { breakdown?: string }
    if (args.breakdown) seen.usageReads++
    const raw = w.rawMax ?? 1_000_000
    const breakdown = args.breakdown
      ? {
          categories: [{ name: 'Messages', tokens: 200_000, color: '#fff', kind: 'used' }],
          totalTokens: 200_000,
          maxTokens: raw,
          rawMaxTokens: raw,
          autocompactSource: 'settings',
          percentage: Math.round((100 * 200_000) / raw),
          gridRows: [],
          model: 'claude-opus-5-5',
          memoryFiles: [],
          mcpTools: [],
          agents: [],
          isAutoCompactEnabled: w.threshold !== undefined,
          apiUsage: null,
          ...(w.threshold !== undefined ? { autoCompactThreshold: w.threshold } : {}),
        }
      : undefined

    return { value: { startedAt: 0, context: { window: 1_000_000, tokens: 200_000, percent: 20, ...(breakdown ? { breakdown } : {}) }, rateLimits: [] } } as never
  })
  on('agent.list', () => ({ value: [] as never }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.id', () => ({ value: w.chat }))
  on('env.get', (_, e) => ({ value: e.name === 'USERPROFILE' ? 'C:/kullanici' : w.env?.[e.name] }))
  on('fs.write', (_, e) => {
    const p = norm(e.path)
    written[p] = e.text
    return { value: undefined }
  })
  on('fs.read', (_, e) => {
    const p = norm(e.path)
    seen.reads.push(p)
    if (p in written) return { value: written[p] as string }
    throw new Error('missing')
  })
  on('ui.toast', (_, e) => {
    toasts.push(e.text)
    return { value: undefined } as never
  })
  on('session.measure', (_, e) => ({ changed: e.changed }))
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('turn.complete', () => ({ text: '' }))
  // (a hook that throws is skipped: with nothing beneath it the call is refused)
  on('session.compact', () => {
    seen.tries++
    if (w.compact === 'refuse') throw new Error('bir tur sürüyor')
    seen.compacts++
    return { messages: [SUMMARY] } as never
  })
  on('command.run', () => {
    seen.typed++
    return { text: '' } as never
  })
  on('process.run', (_, e) => {
    seen.removed.push(...e.argv.map(norm).filter(p => p.startsWith(SHARED)))
    throw new Error('node yok')
  })

  return { written, toasts, seen }
}

const measure = ($: Parameters<TestBody>[0], percent: number | undefined) =>
  $.session.measure({
    context: { window: 1_000_000, ...(percent === undefined ? {} : { tokens: percent * 10_000, percent }) },
    rateLimits: [],
    changed: ['context'],
  } as never)

/** Motorun eşiği altta, üstte ve hiç yokken; ortam değişkeniyle ve onsuz. */
const DUNYALAR: ReadonlyArray<readonly [string, Partial<World>]> = [
  ['motorun eşiği yok', {}],
  ['motor önce sıkıştırır', { threshold: 367_000 }],
  ['motorun eşiği yüksek', { threshold: 950_000 }],
  ['ortam değişkeni', { threshold: 367_000, env: { CLAUDE_AUTOCOMPACT_PCT_OVERRIDE: '75' } }],
]
for (const [ad, more] of DUNYALAR)
  test(`v3: the office never compacts, at any % and at any moment of a turn (${ad})`, async ($, on) => {
    const clock = mock.clock(on)
    const { written, toasts, seen } = kur(on, { chat: 'hic-sohbet', compact: 'ok', ...more })
    // what 2.x left on: it asks for a compaction at 40 %
    written[`${SHARED}/hic-sohbet.json`] = JSON.stringify({ isOn: true, at: 40, t: 1 })
    await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
    await clock.advance(1200)
    // between turns, again and again, past every threshold it ever had
    for (const pct of [41, 47, 76, 86, 99]) {
      await measure($, pct)
      await clock.advance(61_000)
    }
    // mid-turn, and as the turn ends
    await $.turn.start({ turnId: 't-hic', text: 'devam' } as never)
    await measure($, 96)
    await clock.advance(1500)
    await $.turn.complete({ turnId: 't-hic', answer: '', reason: 'answer', isAborted: false, durationMs: 1000 } as never)
    await clock.advance(200_000)
    expect(seen.tries).toBe(0)
    expect(seen.typed).toBe(0)
    expect(toasts.filter(t => /sıkıştır|compact/i.test(t))).toEqual([])
  })

test('v3: the settings carry no compaction button, threshold or word, in either language', async ($, on) => {
  const clock = mock.clock(on)
  kur(on, { chat: 'dugme-sohbet', compact: 'ok', threshold: 367_000 })
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await clock.advance(5000)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await ui.press({ key: 'settings' })
  const bak = async () => {
    for (const key of ['auto', 'autoDown', 'autoUp', 'compact']) expect(await ui.find({ key })).toBeUndefined()
    const labels = (await ui.findAll({ type: 'Button' })).map(b => String(b.props.label ?? ''))
    expect(labels.length).toBeGreaterThan(5)
    expect(labels.filter(l => /sıkıştır|compact/i.test(l))).toEqual([])
    expect(await ui.find({ text: /sıkıştır|auto-?compact/i })).toBeUndefined()
  }
  await bak()
  // the meters, where the context is told, have none either
  await ui.press({ key: 'tab-sayac' })
  await bak()
  await ui.press({ key: 'lang' })
  try {
    await clock.advance(2500)
    await bak()
  } finally {
    setLang('tr')
  }
  await ui.unmount()
})

test('v3: a setting 2.x left on disk is not read, written over or swept; the office keeps no file in the shared folder', async ($, on) => {
  const clock = mock.clock(on)
  const { written, seen } = kur(on, { chat: 'eski-sohbet', compact: 'ok' })
  const eski = JSON.stringify({ isOn: true, at: 40, t: 1 })
  written[`${SHARED}/eski-sohbet.json`] = eski
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await clock.advance(1200)
  await measure($, 85)
  // past the daily cleanup and the slow beats
  for (let i = 0; i < 6; i++) await clock.advance(20 * 60_000)
  // the band's limit forecast is all it reads there
  expect([...new Set(seen.reads.filter(p => p.startsWith(SHARED)))].filter(p => p !== `${SHARED}/kota-tahmin.json`)).toEqual([])
  expect(Object.keys(written).filter(p => p.startsWith(SHARED))).toEqual([`${SHARED}/eski-sohbet.json`])
  expect(written[`${SHARED}/eski-sohbet.json`]).toBe(eski)
  expect(seen.removed).toEqual([])
})

test("v3: the water cooler has no threshold line: the office draws none, whatever the engine's own is", async ($, on) => {
  const now = Date.UTC(2026, 11, 13, 9, 0, 0)
  const usage = { ctxPct: 30, ctxTokens: 300_000, ctxWindow: 1_000_000, limits: [{ kind: 'seven_day', pct: 40 }], at: now }
  const svg = hudSvg({ workers: [], feed: [], usage, turn: { active: false, steps: 0, turns: 1 }, now, motion: false, width: 1000, fill: 900 } as never).svg
  expect(svg).not.toMatch(/kesikli çizgi|sıkıştırır/)
  // and in the pane itself
  const clock = mock.clock(on)
  kur(on, { chat: 'cizgi-sohbet', compact: 'ok', threshold: 367_000 })
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await clock.advance(1200)
  await measure($, 50)
  await clock.advance(3000)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const drawn = String((await ui.find({ type: 'Svg' }))?.props.source)
  expect(drawn).toContain('<svg')
  expect(drawn).not.toMatch(/kesikli çizgi|sıkıştırır/)
  await ui.unmount()
})

test("v3: Claude's own window is read as the context is measured, at most once a minute, and never while nothing happens", { plugins: [OKUYUCU] }, async ($, on) => {
  const clock = mock.clock(on)
  const { seen } = kur(on, { chat: 'pencere-sohbet', compact: 'ok', rawMax: 597_000 })
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await clock.advance(1200)
  expect((await stored<{ ctxClaudeWindow?: number }>($, 'usage')).ctxClaudeWindow).toBe(597_000)
  expect(seen.usageReads).toBe(1)
  for (let i = 0; i < 5; i++) await measure($, 20 + i)
  expect(seen.usageReads).toBe(1)
  // (2.x read it every minute in the background for its threshold)
  await clock.advance(30 * 60_000)
  expect(seen.usageReads).toBe(1)
  await measure($, 30)
  await clock.advance(100)
  expect(seen.usageReads).toBe(2)
})

test('v3 (U-1): after a compaction by the engine the old % is not kept, and the office adds none of its own', { plugins: [OKUYUCU] }, async ($, on) => {
  const clock = mock.clock(on)
  const { seen } = kur(on, { chat: 'u1-sohbet', compact: 'ok' })
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await clock.advance(1200)
  await measure($, 85)
  await $.session.compact({ trigger: 'auto', messages: [SUMMARY] } as never)
  // the engine has no % until the next reply, and the office keeps none either
  await measure($, undefined)
  expect((await stored<{ ctxPct?: number }>($, 'usage')).ctxPct).toBeUndefined()
  await measure($, 85)
  await clock.advance(200_000)
  expect(seen.compacts).toBe(1)
})

test("U-3: the context tab measures against the model's window, as the top bar does; no compaction threshold on it", { plugins: [OKUYUCU] }, async ($, on) => {
  const clock = mock.clock(on)
  // a 400K compaction window in a 1M model: the breakdown's own % is 50, the top bar's 20
  kur(on, { chat: 'u3-sohbet', compact: 'ok', threshold: 367_000, rawMax: 400_000 })
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await clock.advance(1200)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await ui.press({ key: 'tab-sayac' })
  await clock.advance(500)
  const b = await stored<{ max: number; pct: number }>($, 'breakdown')
  expect(b.max).toBe(1_000_000)
  expect(Math.round(b.pct)).toBe(20)
  expect(Object.keys(b).filter(k => /auto|compact/i.test(k))).toEqual([])
  await ui.unmount()
})

type Boss = { id: string; activity: string; bubble?: string }
const bossOf = async ($: Parameters<TestBody>[0]): Promise<Boss | undefined> => (await stored<Boss[]>($, 'workers'))?.find(w => w.id === 'boss')

test(
  'precompute: the summary made ahead in the background is no compaction in the office: no compacting boss, no "done" bubble',
  { plugins: [OKUYUCU] },
  async ($, on) => {
    const clock = mock.clock(on)
    kur(on, { chat: 'pre-sohbet', compact: 'ok' })
    await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
    await clock.advance(1200)
    await measure($, 50)
    await $.session.compact({ trigger: 'precompute', messages: [SUMMARY] } as never)
    await clock.advance(1200)
    const boss = await bossOf($)
    expect(boss?.activity).not.toBe('compacting')
    expect(boss?.bubble).not.toBe('Masa toparlandı, devam!')
    // the context % stays (nothing was installed)
    expect((await stored<{ ctxPct?: number }>($, 'usage')).ctxPct).toBe(50)
  },
)

test('session.compact: a real compaction clears the old % at once; one that fails never leaves the boss compacting', { plugins: [OKUYUCU] }, async ($, on) => {
  const clock = mock.clock(on)
  const w: World = { chat: 'temiz-sohbet', compact: 'ok' }
  kur(on, w)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await clock.advance(1200)
  await measure($, 60)
  await $.session.compact({ trigger: 'manual', messages: [SUMMARY] } as never)
  await clock.advance(1200)
  expect((await stored<{ ctxPct?: number }>($, 'usage')).ctxPct).toBeUndefined()
  expect((await bossOf($))?.activity).toBe('idle')
  // the compaction itself fails (core throws): the boss is back at the desk all the same
  w.compact = 'refuse'
  await $.session.compact({ trigger: 'manual', messages: [SUMMARY] } as never).catch(() => undefined)
  await clock.advance(1200)
  expect((await bossOf($))?.activity).not.toBe('compacting')
})

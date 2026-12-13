// Oto-sıkıştırma: motor önce (motorun eşiği bu modunkinden küçük ya da eşitse mod geri durur), sıkıştırmadan sonra
// soğuma, bayat yüzdenin tutulmaması, başarısız denemenin kilitlememesi, /clear sonrası sohbet kimliği, ortak dosyaya
// yazılamayan ayarın geri alınmaması ve Bağlam sekmesinin üst çubukla aynı paydayı kullanması.
import { expect, mock } from 'claude-code/testing'
import { test } from './zaman'

import { setLang } from '../hooks/dil'
import { hudSvg } from '../hooks/hud'
import { ENGINE_GRACE, engineAtOf, engineHolds, pctOverrideOf } from '../hooks/shared'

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
  register(on: (event: 'command.run', match: { command: string }, hook: ($: { state: { get: (ref: { plugin: 'piksel-ofis'; key: 'usage' | 'breakdown' | 'workers' }) => Promise<{ value?: unknown }> } }, e: { args: string }) => unknown) => unknown) {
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
  /** a write to the shared folder fails */
  sharedWriteFails?: boolean
  /** this process's environment beyond USERPROFILE */
  env?: Record<string, string>
}

/** The engine as the office meets it, with what it wrote, toasted and compacted kept for the test. */
function kur(on: On, w: World) {
  const written: Record<string, string> = {}
  const toasts: string[] = []
  const seen = { compacts: 0, tries: 0 }
  const norm = (p: string) => p.replace(/\\/g, '/')
  on('command.register', () => ({ value: { command: 'ofis' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.surfaces', () => ({ value: ['desktop'] }))
  on('session.usage', (_, e) => {
    const args = (e ?? {}) as { breakdown?: string }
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
    if (w.sharedWriteFails && p.startsWith(SHARED) && p.endsWith('.json')) throw new Error('disk dolu')
    written[p] = e.text
    return { value: undefined }
  })
  on('fs.read', (_, e) => {
    const p = norm(e.path)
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
    if (w.compact === 'refuse') throw new Error('yazılamadı')
    seen.compacts++
    return { text: '' } as never
  })

  return { written, toasts, seen }
}

const measure = ($: Parameters<TestBody>[0], percent: number | undefined) =>
  $.session.measure({ context: { window: 1_000_000, ...(percent === undefined ? {} : { tokens: percent * 10_000, percent }) }, rateLimits: [], changed: ['context'] } as never)

test('motor önce: the engine compacting at or below the office\'s % holds the office back; above it, or unknown, the office runs', async ($, on) => {
  const clock = mock.clock(on)
  // 400K of a 1M window: the engine compacts at 36.7 %
  const w: World = { chat: 'motor-sohbet', compact: 'ok', threshold: 367_000 }
  const { written, toasts, seen } = kur(on, w)
  written[`${SHARED}/motor-sohbet.json`] = JSON.stringify({ isOn: true, at: 40, t: 1 })
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await clock.advance(1200)
  await measure($, 45)
  await clock.advance(1500)
  // nothing tried, nothing held: no compaction, no "oto-sıkıştırılıyor" toast
  expect(seen.tries).toBe(0)
  expect(toasts.some(t => t.includes('oto-sıkıştırılıyor'))).toBe(false)
  // equal is the engine's too
  w.threshold = 400_000
  await clock.advance(61_000)
  await measure($, 46)
  await clock.advance(1500)
  expect(seen.tries).toBe(0)
  // the engine's later (75 %): the office compacts at its 40 % as before
  w.threshold = 750_000
  await clock.advance(61_000)
  await measure($, 47)
  await clock.advance(1500)
  expect(seen.compacts).toBe(1)
})

test('motor önce: the water cooler marks the engine\'s threshold with a short Claude label, in both languages', () => {
  const now = Date.UTC(2026, 11, 13, 9, 0, 0)
  const usage = { ctxPct: 30, ctxTokens: 300_000, ctxWindow: 1_000_000, limits: [{ kind: 'seven_day', pct: 40 }], at: now }
  const turn = { active: false, steps: 0, turns: 1 }
  const draw = (autoCompact: { isOn: boolean; at: number; motor?: boolean }) => hudSvg({ workers: [], feed: [], usage, turn, now, motion: false, width: 1000, fill: 900, autoCompact } as never).svg
  expect(draw({ isOn: true, at: 36.7, motor: true })).toContain('kesikli çizgi: Claude sıkıştırır %37')
  expect(draw({ isOn: true, at: 40 })).toContain('kesikli çizgi: oto-sıkıştırma %40')
  setLang('en')
  try {
    expect(draw({ isOn: true, at: 36.7, motor: true })).toContain('dashed line: Claude compacts at 37%')
  } finally {
    setLang('tr')
  }
})

test('Y-5: a refused try holds nothing back (the next look tries again); a turn begun before the timer is never compacted mid-reply', async ($, on) => {
  const clock = mock.clock(on)
  const w: World = { chat: 'y5-sohbet', compact: 'refuse' }
  const { toasts, seen } = kur(on, w)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await clock.advance(1200)
  await measure($, 85)
  await clock.advance(1500)
  expect(seen.tries).toBe(1)
  expect(toasts.some(t => t.includes('başlatılamadı'))).toBe(true)
  // it used to stay held (isStuck) until the context dropped below the % (R20 Y-5)
  await measure($, 86)
  await clock.advance(1500)
  expect(seen.tries).toBe(2)
  // a turn starts between the trigger and the timer: the timer leaves it alone, the turn's end tries again
  w.compact = 'ok'
  await measure($, 87)
  await $.turn.start({ turnId: 't-y5', text: 'devam' } as never)
  await clock.advance(1500)
  expect(seen.tries).toBe(2)
  await $.turn.complete({ turnId: 't-y5', answer: '', reason: 'answer', isAborted: false, durationMs: 1000 } as never)
  await clock.advance(2000)
  expect(seen.compacts).toBe(1)
})

test('Y-6, U-1: after a compaction the old % is not kept, and none follows before a fresh reading and 3 minutes', { plugins: [OKUYUCU] }, async ($, on) => {
  const clock = mock.clock(on)
  const { seen } = kur(on, { chat: 'y6-sohbet', compact: 'ok' })
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await clock.advance(1200)
  await measure($, 85)
  await clock.advance(1500)
  expect(seen.compacts).toBe(1)
  // just compacted: the engine has no % until the next reply, and the office keeps none either (U-1)
  await measure($, undefined)
  expect((await stored<{ ctxPct?: number }>($, 'usage')).ctxPct).toBeUndefined()
  // the turn that ends the typed /compact: its end reads no stale % (the double compaction of R20 Y-6)
  await $.turn.start({ turnId: 't-y6', text: '/compact' } as never)
  await $.turn.complete({ turnId: 't-y6', answer: '', reason: 'answer', isAborted: false, durationMs: 1000 } as never)
  await clock.advance(2000)
  expect(seen.compacts).toBe(1)
  // measured afresh and past the % again, still inside the cooldown: none
  await measure($, 20)
  await measure($, 85)
  await clock.advance(1500)
  expect(seen.compacts).toBe(1)
  // after 3 minutes it runs again
  await clock.advance(180_000)
  await measure($, 86)
  await clock.advance(1500)
  expect(seen.compacts).toBe(2)
  // a compaction by anyone else (the engine, /compact, the band) cools it down too
  await measure($, 20)
  await clock.advance(180_000)
  await $.session.compact({ trigger: 'manual', messages: [SUMMARY] } as never)
  expect(seen.compacts).toBe(3)
  await measure($, 85)
  await clock.advance(1500)
  expect(seen.compacts).toBe(3)
})

test('Y-7: after /clear the pane\'s −5/+5 write the new chat\'s setting, not the first one\'s', async ($, on) => {
  const clock = mock.clock(on)
  const w: World = { chat: 'eski-sohbet', compact: 'ok' }
  const { written } = kur(on, w)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await clock.advance(1200)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await ui.press({ key: 'settings' })
  await ui.press({ key: 'autoDown' })
  expect(written[`${SHARED}/eski-sohbet.json`]).toContain('"at":70')
  w.chat = 'yeni-sohbet'
  await ui.press({ key: 'autoDown' })
  expect(written[`${SHARED}/yeni-sohbet.json`]).toContain('"at":65')
  expect(written[`${SHARED}/eski-sohbet.json`]).toContain('"at":70')
  await ui.unmount()
})

test('Y-8: a setting the shared file could not take is said, and the next sync never takes it back', async ($, on) => {
  const clock = mock.clock(on)
  const w: World = { chat: 'y8-sohbet', compact: 'ok' }
  const { written, toasts } = kur(on, w)
  written[`${SHARED}/y8-sohbet.json`] = JSON.stringify({ isOn: true, at: 75, t: 1 })
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await clock.advance(1200)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await ui.press({ key: 'settings' })
  w.sharedWriteFails = true
  await ui.press({ key: 'autoDown' })
  expect(toasts.some(t => t.includes('yazılamadı'))).toBe(true)
  // the 3 s sync reads the old file (75): the office keeps its 70
  await clock.advance(10_000)
  expect((await ui.find({ key: 'auto' }))?.props.label).toMatch(/%70/)
  // a newer setting from the band (a later t) is still taken
  written[`${SHARED}/y8-sohbet.json`] = JSON.stringify({ isOn: true, at: 50, t: Date.UTC(2100, 0, 1) })
  await clock.advance(10_000)
  expect((await ui.find({ key: 'auto' }))?.props.label).toMatch(/%50/)
  await ui.unmount()
})

test('U-3: the context tab measures against the model\'s window, as the top bar does, with the engine\'s threshold on it', { plugins: [OKUYUCU] }, async ($, on) => {
  const clock = mock.clock(on)
  // a 400K compaction window in a 1M model: the breakdown's own % is 50, the top bar's 20
  kur(on, { chat: 'u3-sohbet', compact: 'ok', threshold: 367_000, rawMax: 400_000 })
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await clock.advance(1200)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await ui.press({ key: 'tab-baglam' })
  await clock.advance(500)
  const b = await stored<{ max: number; pct: number; autocompact?: number }>($, 'breakdown')
  expect(b.max).toBe(1_000_000)
  expect(Math.round(b.pct)).toBe(20)
  expect(Math.abs((b.autocompact ?? 0) - 36.7)).toBeLessThan(1e-9)
  await ui.unmount()
})

type Boss = { id: string; activity: string; bubble?: string }
const bossOf = async ($: Parameters<TestBody>[0]): Promise<Boss | undefined> => (await stored<Boss[]>($, 'workers'))?.find(w => w.id === 'boss')

test('motor devralma: the engine waits ENGINE_GRACE points past its threshold, then (between turns only) the office compacts and says Claude was late', async ($, on) => {
  const clock = mock.clock(on)
  // 400K of a 1M window: the engine compacts at 36.7 %, the office's backup is 40 %
  const w: World = { chat: 'gec-sohbet', compact: 'ok', threshold: 367_000 }
  const { written, toasts, seen } = kur(on, w)
  written[`${SHARED}/gec-sohbet.json`] = JSON.stringify({ isOn: true, at: 40, t: 1 })
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await clock.advance(1200)
  // within the grace (36.7 + 10): still the engine's
  await measure($, 45)
  await clock.advance(1500)
  expect(seen.tries).toBe(0)
  // past it but mid-turn: never mid-reply
  await $.turn.start({ turnId: 't-gec', text: 'devam' } as never)
  await measure($, 50)
  await clock.advance(1500)
  expect(seen.tries).toBe(0)
  // the turn ends: the office takes over once, and says so
  await $.turn.complete({ turnId: 't-gec', answer: '', reason: 'answer', isAborted: false, durationMs: 1000 } as never)
  await clock.advance(2000)
  expect(seen.compacts).toBe(1)
  expect(toasts.some(t => t.includes('Claude %37') && t.includes('ofis sıkıştırıyor'))).toBe(true)
  // the settle time holds a second one back
  await measure($, 51)
  await clock.advance(1500)
  expect(seen.compacts).toBe(1)
})

test('motor eşiği: the environment override lowers the engine\'s real threshold; auto compact off leaves none; the grace is ten points', () => {
  expect(pctOverrideOf(undefined)).toBeUndefined()
  expect(pctOverrideOf('')).toBeUndefined()
  expect(pctOverrideOf('abc')).toBeUndefined()
  expect(pctOverrideOf('0')).toBeUndefined()
  expect(pctOverrideOf('101')).toBeUndefined()
  expect(pctOverrideOf(' 75 ')).toBe(75)
  // 400K window, 367K threshold: alone 36.7 %; with 75 % the engine fires at 0.75 × (400K − 20K) = 285K (28.5 %)
  expect(Math.abs((engineAtOf({ autoCompactThreshold: 367_000, isAutoCompactEnabled: true }, 1_000_000) ?? NaN) - 36.7)).toBeLessThan(1e-9)
  expect(Math.abs((engineAtOf({ autoCompactThreshold: 367_000, isAutoCompactEnabled: true }, 1_000_000, 75) ?? NaN) - 28.5)).toBeLessThan(1e-9)
  // an override above the threshold changes nothing (the lower one wins)
  expect(Math.abs((engineAtOf({ autoCompactThreshold: 367_000, isAutoCompactEnabled: true }, 1_000_000, 100) ?? NaN) - 36.7)).toBeLessThan(1e-9)
  // off: no engine threshold, whatever the breakdown still says
  expect(engineAtOf({ autoCompactThreshold: 367_000, isAutoCompactEnabled: false }, 1_000_000)).toBeUndefined()
  expect(engineAtOf(undefined, 1_000_000)).toBeUndefined()
  expect(ENGINE_GRACE).toBe(10)
  expect(engineHolds(36.7, 40, 46)).toBe(true)
  expect(engineHolds(36.7, 40, 46.7)).toBe(false)
  expect(engineHolds(50, 40, 45)).toBe(false)
  expect(engineHolds(undefined, 40, 45)).toBe(false)
})

test('motor eşiği: with CLAUDE_AUTOCOMPACT_PCT_OVERRIDE set, the office knows Claude compacts first at 28.5 % and waits at its 30 %', async ($, on) => {
  const clock = mock.clock(on)
  const w: World = { chat: 'pct-sohbet', compact: 'ok', threshold: 367_000, env: { CLAUDE_AUTOCOMPACT_PCT_OVERRIDE: '75' } }
  const { written, seen } = kur(on, w)
  written[`${SHARED}/pct-sohbet.json`] = JSON.stringify({ isOn: true, at: 30, t: 1 })
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await clock.advance(1200)
  await measure($, 32)
  await clock.advance(1500)
  // read without the override the engine would be at 36.7 % (above the office's 30): the office would compact now
  expect(seen.tries).toBe(0)
  // past 28.5 + 10: the office takes over
  await measure($, 39)
  await clock.advance(1500)
  expect(seen.compacts).toBe(1)
})

test('motor önce: the pane says Claude\'s threshold first and the office\'s as backup, its −5/+5 dimmed, in both languages', async ($, on) => {
  const clock = mock.clock(on)
  const w: World = { chat: 'etiket-sohbet', compact: 'ok', threshold: 367_000 }
  const { written } = kur(on, w)
  written[`${SHARED}/etiket-sohbet.json`] = JSON.stringify({ isOn: true, at: 50, t: 1 })
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await clock.advance(5000)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await ui.press({ key: 'settings' })
  expect((await ui.find({ key: 'auto' }))?.props.label).toBe('Oto-sıkıştırma: Claude %37 · yedek %50')
  expect((await ui.find({ key: 'autoDown' }))?.props.dimColor).toBe(true)
  expect((await ui.find({ key: 'autoUp' }))?.props.dimColor).toBe(true)
  await ui.press({ key: 'lang' })
  try {
    await clock.advance(3500)
    expect((await ui.find({ key: 'auto' }))?.props.label).toBe('Auto-compact: Claude 37% · backup 50%')
  } finally {
    setLang('tr')
  }
  await ui.unmount()
})

test('precompute: the summary made ahead in the background is no compaction in the office: no compacting boss, no "done" bubble, no cooldown', { plugins: [OKUYUCU] }, async ($, on) => {
  const clock = mock.clock(on)
  const { seen } = kur(on, { chat: 'pre-sohbet', compact: 'ok' })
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
  // and no cooldown: past the % the office still compacts
  const before = seen.compacts
  await measure($, 85)
  await clock.advance(1500)
  expect(seen.compacts).toBe(before + 1)
})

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

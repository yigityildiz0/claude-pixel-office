// v3 algılama: açık çağrı defteri (onay, paralel çağrı), yardımcı bekleyen ajan, yeni sohbet, sıkıştırma görüntüsü,
// biten ajanın yeniden çalışması, işin bittiği an ve motorun yükseltmeyebileceği olaylarda da doğru duruma düşme.
import { expect, mock } from 'claude-code/testing'
import { test } from './zaman'

import { activeLoop } from '../hooks/activities'
import { setLang } from '../hooks/dil'
import { cumle, kisaIs, readTool, type Sample } from '../hooks/logic'
import type { Turn, Worker } from '../types'

type Body = Extract<Parameters<typeof test>[1], (...args: never[]) => unknown>
type On = Parameters<Body>[1]
type Any = Record<string, (e: unknown) => Promise<unknown>>
/** Motorun yüzü, testte gevşek türle: olay adı → çağrı. */
type Loose = { tool: Any; agent: Any; turn: Any; session: Any; classic: Any; command: Any }

/** Ofisin sakladığı değerleri okuyan küçük eklenti. */
const OKUYUCU = {
  name: 'algilama-okuyucu',
  register(on: (event: 'command.run', match: { command: string }, hook: ($: { state: { get: (ref: { plugin: 'piksel-ofis'; key: 'workers' | 'turn' }) => Promise<{ value?: unknown }> } }) => Promise<{ text: string }>) => void) {
    on('command.run', { command: 'oku-workers' }, async $ => {
      const held = await $.state.get({ plugin: 'piksel-ofis', key: 'workers' })

      return { text: JSON.stringify(held.value ?? null) }
    })
    on('command.run', { command: 'oku-turn' }, async $ => {
      const held = await $.state.get({ plugin: 'piksel-ofis', key: 'turn' })

      return { text: JSON.stringify(held.value ?? null) }
    })
  },
} as never
/**
 * İzin aşaması: `tut` denen çağrı, `ver` denene dek çalışmaya başlamaz (motor `tool.run`u ondan sonra yükseltir);
 * `kes` çağrıyı hiç çalıştırmadan yanıtlar. Eklenti ayrı bir dünyada çalışır, testten komutla yönetilir.
 */
const KAPI = {
  name: 'algilama-kapi',
  register(on: (event: string, match: unknown, hook: ($: unknown, e: { args: string; tool_use_id: string }, next: (e: unknown) => Promise<unknown>) => Promise<unknown>) => void) {
    const held = new Map<string, Promise<boolean>>()
    const open = new Map<string, (runs: boolean) => void>()
    on('command.run', { command: 'tut' }, async (_, e) => {
      held.set(e.args, new Promise(r => open.set(e.args, r)))

      return { text: '' }
    })
    on('command.run', { command: 'ver' }, async (_, e) => {
      open.get(e.args)?.(true)

      return { text: '' }
    })
    on('command.run', { command: 'kes' }, async (_, e) => {
      open.get(e.args)?.(false)

      return { text: '' }
    })
    on('tool.call', {}, async (_, e, next) => ((await (held.get(e.tool_use_id) ?? true)) ? next(e) : { result: { stdout: '' } }))
  },
} as never
const OPT = { plugins: [OKUYUCU, KAPI] }
const SUMMARY = [{ role: 'user', text: 'özet', toolUses: [] }]

type World = { chat: string; listed: Array<Record<string, unknown>>; gates: Map<string, () => void>; hold: Set<string>; compact?: () => Promise<unknown>; load?: unknown }

function kur(on: On) {
  const w: World = { chat: 'c1', listed: [], gates: new Map(), hold: new Set(['u1', 'u2', 'q0', 'q1', 'p1']) }
  const clock = mock.clock(on)
  on('command.register', () => ({ value: { command: 'ofis' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.surfaces', () => ({ value: ['desktop'] }))
  on('session.usage', () => ({ value: { startedAt: 0, context: { window: 1_000_000, tokens: 1000, percent: 1 }, rateLimits: [] } }))
  on('agent.list', () => ({ value: w.listed as never }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.id', () => ({ value: w.chat }))
  // (düzenek `{ id }` yanıtını yalnız motordan kabul eder: kimlik değişir, çağrı reddedilir; belgede de olan bir durum)
  on('session.load', (_, e, next) => {
    if (w.load) return w.load as never
    w.chat = e.id ?? 'c2'

    return next(e)
  })
  on('session.state', (_, e) => ({ status: e.status }))
  on('session.compact', () => (w.compact ? w.compact() : Promise.resolve({ messages: SUMMARY })) as never)
  on('env.get', (_, e) => ({ value: e.name === 'USERPROFILE' ? 'C:/kullanici' : undefined }))
  on('fs.write', () => ({ value: undefined }))
  // `hold`daki çağrı, kapısı açılana dek sürer
  on('tool.call', async (_, e) => {
    const id = e.tool_use_id
    if (w.hold.has(id)) await new Promise<void>(r => w.gates.set(id, r))

    return { result: { stdout: '' } } as never
  })
  on('agent.spawn', () => ({ model: 'claude-opus-5-6', agentId: 'a1' }))
  on('agent.report', (_, e) => ({ text: e.text }))
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('turn.complete', () => ({ text: '' }))
  on('classic.PermissionRequest', () => ({}))
  on('classic.Notification', () => ({}))
  on('classic.SubagentStop', () => ({}))
  on('classic.Stop', () => ({}))

  return { w, clock }
}

async function oku<T>($: Loose, key: 'workers' | 'turn'): Promise<T> {
  const got = ((await ($.command.run as (e: unknown) => Promise<{ text?: string }>)({ command: `oku-${key}`, args: '' })).text ?? 'null') as string
  const v = JSON.parse(got) as { shape?: string; value?: T }

  return v && typeof v === 'object' && 'shape' in v ? (v.value as T) : (v as T)
}
const masa = async ($: Loose, id: string): Promise<Worker | undefined> => (await oku<Worker[]>($, 'workers')).find(w => w.id === id)
const loops = (w: Worker | undefined): string[] => (w?.act?.loops ?? []).map(l => l.id)
const kapi = ($: Loose, ne: 'tut' | 'ver' | 'kes', id: string) => $.command.run?.({ command: ne, args: id })
/** Yeni sohbet: düzenek geçişten sonra hata verir, ofis yine de kimliğe bakar. */
const yukle = ($: Loose, e: Record<string, unknown>) => $.session.load?.(e)?.catch(() => undefined)
const basla = ($: unknown) => (($ as Loose).session.start as (e: unknown) => Promise<unknown>)({ cwd: '/', surface: 'desktop', isInteractive: true })
const ajan = ($: Loose, more: Record<string, unknown> = {}) => $.agent.spawn?.({ prompt: 'x', description: 'Logları tara', subagentType: 'Explore', ...more })
const dur = ($: Loose) => $.classic.SubagentStop?.({ stop_hook_active: false, agent_id: 'a1', agent_transcript_path: '', agent_type: 'Explore', last_assistant_message: 'bitti' })

test('v3 #2: a short call ending beside a long one leaves the desk at the long one', OPT, async ($0, on) => {
  const { w, clock } = kur(on)
  const $ = $0 as unknown as Loose
  await basla($)
  const bash = $.tool.call?.({ tool: 'Bash', tool_use_id: 'u1', command: 'npm test' })
  await clock.advance(1000)
  const read = $.tool.call?.({ tool: 'Read', tool_use_id: 'u2', file_path: 'C:/p/a.ts' })
  await clock.advance(1200)
  expect(await masa($, 'boss')).toMatchObject({ activity: 'reading', open: 2 })
  w.gates.get('u2')?.()
  await read
  await clock.advance(1200)
  const boss = await masa($, 'boss')
  expect(boss).toMatchObject({ activity: 'running', tool: 'Bash' })
  expect(boss?.open).toBeUndefined()
  w.gates.get('u1')?.()
  await bash
  await clock.advance(1200)
  expect((await masa($, 'boss'))?.activity).toBe('thinking')
})

test('v3 #1: an approval ends when the call runs, not when the next one comes; the run time counts from there', OPT, async ($0, on) => {
  const { w, clock } = kur(on)
  const $ = $0 as unknown as Loose
  await basla($)
  await kapi($, 'tut', 'u1')
  const bash = $.tool.call?.({ tool: 'Bash', tool_use_id: 'u1', command: 'npm run build' })
  await clock.advance(200)
  await $.classic.PermissionRequest?.({ tool_name: 'Bash', tool_input: {} })
  await clock.advance(1200)
  let boss = await masa($, 'boss')
  expect(boss).toMatchObject({ activity: 'waiting', bubble: 'Onayını bekliyorum: Bash', wait: { kind: 'izin', tool: 'Bash' } })
  expect(loops(boss)).toEqual(['izin-bekle'])
  await clock.advance(60_000)
  const ranAt = clock.now()
  await kapi($, 'ver', 'u1')
  await clock.advance(1200)
  boss = await masa($, 'boss')
  expect(boss).toMatchObject({ activity: 'running', tool: 'Bash', runAt: ranAt, since: ranAt })
  expect(boss?.act?.ev?.id).toBe('izin-onay')
  expect(boss?.wait).toBeUndefined()
  expect(loops(boss)).toEqual([])
  w.gates.get('u1')?.()
  await bash
  await clock.advance(1200)
  boss = await masa($, 'boss')
  expect(boss?.activity).toBe('thinking')
  expect(loops(boss)).toEqual([])
  expect(boss?.runAt).toBeUndefined()
})

test('v3 #1: with no tool.run at all, the wait still ends with its call, or when the session says nobody waits', OPT, async ($0, on) => {
  const { clock } = kur(on)
  const $ = $0 as unknown as Loose
  await basla($)
  await kapi($, 'tut', 'u1')
  await kapi($, 'tut', 'u2')
  const one = $.tool.call?.({ tool: 'Bash', tool_use_id: 'u1', command: 'a' })
  await clock.advance(200)
  await $.classic.PermissionRequest?.({ tool_name: 'Bash', tool_input: {} })
  await clock.advance(1200)
  await kapi($, 'kes', 'u1')
  await one
  await clock.advance(1200)
  expect(await masa($, 'boss')).toMatchObject({ activity: 'thinking' })
  expect(loops(await masa($, 'boss'))).toEqual([])
  // no PermissionRequest either: the session's own state says it, both ways
  const two = $.tool.call?.({ tool: 'Bash', tool_use_id: 'u2', command: 'b' })
  await $.session.state?.({ status: 'waiting', waitingFor: 'permission prompt' })
  await clock.advance(1200)
  expect(await masa($, 'boss')).toMatchObject({ activity: 'waiting', wait: { kind: 'izin', tool: 'Bash' } })
  expect((await oku<Turn>($, 'turn')).status).toBe('waiting')
  await $.session.state?.({ status: 'busy' })
  await clock.advance(1200)
  expect(await masa($, 'boss')).toMatchObject({ activity: 'running' })
  await kapi($, 'kes', 'u2')
  await two
})

test('v3 #2: another call of the same desk never ends the approval one of them waits for', OPT, async ($0, on) => {
  const { w, clock } = kur(on)
  const $ = $0 as unknown as Loose
  await basla($)
  await kapi($, 'tut', 'u1')
  const bash = $.tool.call?.({ tool: 'Bash', tool_use_id: 'u1', command: 'npm run build' })
  await clock.advance(200)
  await $.classic.PermissionRequest?.({ tool_name: 'Bash', tool_input: {} })
  await clock.advance(1200)
  await $.tool.call?.({ tool: 'Read', tool_use_id: 'r2', file_path: 'C:/p/a.ts' })
  await clock.advance(1200)
  const boss = await masa($, 'boss')
  expect(boss).toMatchObject({ activity: 'waiting', wait: { kind: 'izin' }, tools: 2 })
  expect(loops(boss)).toEqual(['izin-bekle'])
  await kapi($, 'ver', 'u1')
  await clock.advance(1200)
  expect(await masa($, 'boss')).toMatchObject({ activity: 'running', tool: 'Bash' })
  w.gates.get('u1')?.()
  await bash
})

test('v3: a question waits as a question from its call to its answer, whichever events come', OPT, async ($0, on) => {
  const { w, clock } = kur(on)
  const $ = $0 as unknown as Loose
  await basla($)
  for (const [i, asked] of [false, true].entries()) {
    if (asked) await kapi($, 'tut', `q${i}`)
    const ask = $.tool.call?.({ tool: 'AskUserQuestion', tool_use_id: `q${i}`, questions: [] })
    await clock.advance(200)
    if (asked) await $.classic.PermissionRequest?.({ tool_name: 'AskUserQuestion', tool_input: {} })
    // (its run begins before the answer)
    if (asked) await kapi($, 'ver', `q${i}`)
    await clock.advance(1200)
    const boss = await masa($, 'boss')
    expect(boss).toMatchObject({ activity: 'waiting', bubble: 'Cevabını bekliyorum', wait: { kind: 'soru' } })
    expect(loops(boss)).toEqual(['soru-bekle'])
    w.gates.get(`q${i}`)?.()
    await ask
    await clock.advance(1200)
    expect((await masa($, 'boss'))?.activity).toBe('thinking')
    expect(loops(await masa($, 'boss'))).toEqual([])
  }
  // a plan's approval is its own kind
  await kapi($, 'tut', 'p1')
  const plan = $.tool.call?.({ tool: 'ExitPlanMode', tool_use_id: 'p1', plan: 'x' })
  await clock.advance(1200)
  expect(await masa($, 'boss')).toMatchObject({ activity: 'waiting', wait: { kind: 'plan' } })
  await kapi($, 'ver', 'p1')
  await clock.advance(1200)
  expect((await masa($, 'boss'))?.wait).toBeUndefined()
  w.gates.get('p1')?.()
  await plan
})

test('v3 #3: an agent the engine holds on its own work waits for that work, never for you, and goes on after it', OPT, async ($0, on) => {
  const { w, clock } = kur(on)
  const $ = $0 as unknown as Loose
  await basla($)
  await ajan($)
  w.listed = [{ id: 'a1', type: 'Explore', description: 'Logları tara', status: 'waiting' }]
  await clock.advance(8000)
  const held = await masa($, 'a1')
  expect(held).toMatchObject({ activity: 'delegating', wait: { kind: 'arka-plan' } })
  expect(held?.bubble).not.toContain('nay')
  expect(loops(held)).toEqual([])
  w.listed = [{ id: 'a1', type: 'Explore', description: 'Logları tara', status: 'running' }]
  await clock.advance(8000)
  const back = await masa($, 'a1')
  expect(back?.activity).toBe('thinking')
  expect(back?.wait).toBeUndefined()
})

test('v3 #4: another conversation in the same process starts with an empty office; a rewind or a refused load keeps it', OPT, async ($0, on) => {
  const { w, clock } = kur(on)
  const $ = $0 as unknown as Loose
  await basla($)
  await $.turn.start?.({ turnId: 't1', text: 'eski istek' })
  await ajan($)
  await clock.advance(1200)
  // a rewind: the same id
  await yukle($, { id: 'c1', messages: SUMMARY })
  await clock.advance(1200)
  expect(await masa($, 'a1')).toBeDefined()
  // refused: nothing changed
  w.load = { skip: 'olmaz' }
  await yukle($, { messages: [] })
  await clock.advance(1200)
  expect(await masa($, 'a1')).toBeDefined()
  // /clear
  w.load = undefined
  await yukle($, { messages: [] })
  await clock.advance(1200)
  expect((await oku<Worker[]>($, 'workers')).map(x => x.id)).toEqual(['boss'])
  expect(await oku<Turn>($, 'turn')).toMatchObject({ active: false, turns: 0 })
  // an agent that is still at work sits down again
  w.listed = [{ id: 'a1', type: 'Explore', description: 'Logları tara', status: 'running' }]
  await clock.advance(8000)
  expect(await masa($, 'a1')).toMatchObject({ task: 'Logları tara', duty: 'explorer' })
})

test('v3 #5: a compaction mid-turn leaves the boss at work; one that fails leaves no desk compacting', OPT, async ($0, on) => {
  const { w, clock } = kur(on)
  const $ = $0 as unknown as Loose
  await basla($)
  await $.turn.start?.({ turnId: 't1', text: 'uzun iş' })
  await clock.advance(1200)
  let end = () => {}
  w.compact = () => new Promise(r => { end = () => r({ messages: SUMMARY }) })
  const run = $.session.compact?.({ trigger: 'auto', messages: SUMMARY })
  await clock.advance(1200)
  expect(await masa($, 'boss')).toMatchObject({ activity: 'compacting' })
  end()
  await run
  await clock.advance(1200)
  expect(await masa($, 'boss')).toMatchObject({ activity: 'thinking', bubble: 'Masa toparlandı, devam!' })
  // an agent's own compaction, refused
  await ajan($)
  w.compact = () => Promise.resolve({ skip: 'olmaz' })
  await $.session.compact?.({ trigger: 'auto', messages: SUMMARY, agentId: 'a1' })
  await clock.advance(1200)
  const a = await masa($, 'a1')
  expect(a?.activity).toBe('thinking')
  expect(a?.bubble).not.toContain('toparlandı')
  expect(loops(a)).toEqual([])
  expect((await masa($, 'boss'))?.activity).not.toBe('compacting')
})

test('v3 #6: an idle prompt is no question, before or after the turn; a form still is', OPT, async ($0, on) => {
  const { clock } = kur(on)
  const $ = $0 as unknown as Loose
  await basla($)
  await $.turn.start?.({ turnId: 't1', text: 'iş' })
  await $.classic.Notification?.({ notification_type: 'idle_prompt', message: 'x' })
  await clock.advance(1200)
  expect((await masa($, 'boss'))?.activity).toBe('thinking')
  await $.turn.complete?.({ turnId: 't1', reason: 'answer', isAborted: false, durationMs: 1000 })
  await $.classic.Notification?.({ notification_type: 'idle_prompt', message: 'x' })
  await clock.advance(1200)
  const boss = await masa($, 'boss')
  expect(boss?.activity).toBe('idle')
  expect(activeLoop(boss?.act, clock.now())).toBeUndefined()
  await $.classic.Notification?.({ notification_type: 'elicitation_dialog', message: 'x' })
  await clock.advance(1200)
  expect(await masa($, 'boss')).toMatchObject({ activity: 'waiting', wait: { kind: 'soru' } })
})

test('v3 #7: an agent that goes on after its stop event is at work again, and does not walk out', OPT, async ($0, on) => {
  const { clock } = kur(on)
  const $ = $0 as unknown as Loose
  await basla($)
  await ajan($)
  await clock.advance(1200)
  await dur($)
  await clock.advance(1200)
  expect(await masa($, 'a1')).toMatchObject({ activity: 'done' })
  await $.turn.start?.({ turnId: 't2', text: 'devam et', agentId: 'a1' })
  await clock.advance(20_000)
  const a = await masa($, 'a1')
  expect(a?.activity).toBe('thinking')
  expect(a?.endedAt).toBeUndefined()
})

test('v3 #8: the report says how a run ended, whether it comes after the stop event or alone', OPT, async ($0, on) => {
  const { clock } = kur(on)
  const $ = $0 as unknown as Loose
  await basla($)
  await ajan($)
  await clock.advance(1200)
  await dur($)
  await clock.advance(1200)
  await $.agent.report?.({ agentId: 'a1', subagentType: 'Explore', status: 'failed', text: '' })
  await clock.advance(1200)
  expect(await masa($, 'a1')).toMatchObject({ activity: 'failed' })
  await clock.advance(30_000)
  await ajan($)
  await clock.advance(1200)
  await $.agent.report?.({ agentId: 'a1', subagentType: 'Explore', status: 'stopped', text: '' })
  await clock.advance(1200)
  expect(await masa($, 'a1')).toMatchObject({ activity: 'idle', stopped: 1 })
})

test('v3 #9: a workflow agent that answered leaves although no stop event, report or list ever names it', OPT, async ($0, on) => {
  const { clock } = kur(on)
  const $ = $0 as unknown as Loose
  await basla($)
  await ajan($, { workflow: { runId: 'wf1', agentIndex: 0 } })
  await clock.advance(1200)
  await $.turn.complete?.({ turnId: 't1', agentId: 'a1', reason: 'answer', isAborted: false, durationMs: 1000 })
  await clock.advance(4000)
  expect((await masa($, 'a1'))?.endedAt).toBeUndefined()
  await clock.advance(12_000)
  expect((await masa($, 'a1'))?.endedAt).toBeDefined()
  await clock.advance(30_000)
  expect(await masa($, 'a1')).toBeUndefined()
})

test('v3: the job is over once, when the turn was answered and the whole team is done; a new request clears it', OPT, async ($0, on) => {
  const { clock } = kur(on)
  const $ = $0 as unknown as Loose
  await basla($)
  await $.turn.start?.({ turnId: 't1', text: 'iş' })
  await ajan($)
  await clock.advance(1200)
  await $.turn.complete?.({ turnId: 't1', reason: 'answer', isAborted: false, durationMs: 1000 })
  await clock.advance(6000)
  expect((await oku<Turn>($, 'turn')).doneAt).toBeUndefined()
  await dur($)
  await clock.advance(6000)
  const at = (await oku<Turn>($, 'turn')).doneAt
  expect(at).toBeDefined()
  await clock.advance(20_000)
  expect((await oku<Turn>($, 'turn')).doneAt).toBe(at)
  await $.turn.start?.({ turnId: 't2', text: 'yeni iş' })
  await clock.advance(1200)
  expect((await oku<Turn>($, 'turn')).doneAt).toBeUndefined()
  // an interrupted turn is no finished job
  await $.turn.complete?.({ turnId: 't2', reason: 'aborted', isAborted: true, durationMs: 1000 })
  await clock.advance(10_000)
  expect((await oku<Turn>($, 'turn')).doneAt).toBeUndefined()
})

test('v3: every desk has a duty from its first sight, and writing does not change it', OPT, async ($0, on) => {
  const { w, clock } = kur(on)
  const $ = $0 as unknown as Loose
  await basla($)
  await ajan($)
  await clock.advance(1200)
  expect((await masa($, 'boss'))?.duty).toBe('general')
  expect((await masa($, 'a1'))?.duty).toBe('explorer')
  await $.tool.call?.({ tool: 'Edit', tool_use_id: 'e1', file_path: 'C:/p/a.ts', old_string: 'a', new_string: 'b', agentId: 'a1' })
  await clock.advance(1200)
  expect(await masa($, 'a1')).toMatchObject({ duty: 'explorer', writes: 1 })
  // one the office first meets at its own call: the engine's list says what it is for
  w.listed = [{ id: 'b7', type: 'Plan', description: 'Yol haritası', status: 'running' }]
  await $.tool.call?.({ tool: 'Read', tool_use_id: 'r1', file_path: 'C:/p/b.ts', agentId: 'b7' })
  await clock.advance(1200)
  expect((await masa($, 'b7'))?.duty).toBe('planner')
})

test('v3 #13: a write that fails once loses nothing: the end it carried still lands, in its order', OPT, async ($0, on) => {
  const { clock } = kur(on)
  let refuse = 0
  let refused = 0
  on('state.set', { plugin: 'piksel-ofis', key: 'workers' } as never, ((_: unknown, e: unknown, next: (e: unknown) => unknown) => {
    if (refuse > 0) {
      refuse--
      refused++

      return { deny: 'disk dolu' }
    }

    return next(e)
  }) as never)
  const $ = $0 as unknown as Loose
  await basla($)
  await ajan($)
  await clock.advance(1200)
  refuse = 1
  await dur($)
  await clock.advance(2500)
  expect(refused).toBe(1)
  expect(await masa($, 'a1')).toMatchObject({ activity: 'done' })
  await clock.advance(30_000)
  expect(await masa($, 'a1')).toBeUndefined()
})

test('v3 #17: two chats that write the limits\' readings at once keep both readings', OPT, async ($0, on) => {
  const { clock } = kur(on)
  on('session.measure', (_, e) => ({ changed: e.changed }))
  const T = 1_000_000
  let held: { value?: Record<string, { reset?: string; s: Sample[] }>; version: number } = { version: 0 }
  let other = true
  on('store.get', (_, e) => {
    if (e.key !== 'lim') return { value: undefined } as never

    return (e.isVersioned ? { value: held.value, version: held.version } : { value: held.value }) as never
  })
  on('store.set', (_, e) => {
    if (e.key !== 'lim') return { value: undefined } as never
    // the other chat's reading lands between this one's look and its write
    if (other) {
      other = false
      held = { value: { seven_day: { reset: 'r1', s: [[T - 600_000, 40]] } }, version: held.version + 1 }
    }
    if (e.ifVersion !== undefined && e.ifVersion !== held.version) return { value: { isSet: false, version: held.version } } as never
    held = { value: e.value as never, version: held.version + 1 }

    return { value: { isSet: true, version: held.version } } as never
  })
  const $ = $0 as unknown as Loose
  await clock.advance(T)
  await basla($)
  await $.session.measure?.({ context: { window: 1_000_000 }, rateLimits: [{ kind: 'seven_day', percentUsed: 42, resetsAt: 'r1' }], changed: ['rateLimits'] })
  expect(held.value?.seven_day?.s.map(x => x[1])).toEqual([40, 42])
})

test('v3 #16: a pane nobody draws for a while costs far fewer scans of the logs than one in view', OPT, async ($0, on) => {
  const { clock } = kur(on)
  let scans = 0
  on('process.run', (_, e) => {
    if (e.argv.some(a => a.includes('maliyet-tara'))) scans++
    throw new Error('node yok')
  })
  const $ = $0 as unknown as Loose
  await basla($)
  await clock.advance(10_000)
  // (the chat is in use all along: the idle stretch is not what slows it)
  const kullan = async (minutes: number, draw?: () => Promise<unknown>) => {
    const before = scans
    for (let i = 0; i < minutes * 2; i++) {
      await $.tool.call?.({ tool: 'Read', tool_use_id: `k${scans}-${i}-${minutes}`, file_path: 'C:/p/a.ts' })
      await draw?.()
      await clock.advance(30_000)
    }

    return scans - before
  }
  const hidden = await kullan(36)
  expect(hidden).toBeLessThanOrEqual(4)
  const ui = ($0 as unknown as { ui: { mount: (p: unknown) => Promise<{ press: (k: { key: string }) => Promise<unknown>; unmount: () => Promise<unknown> }> } }).ui
  const pane = await ui.mount({ plugin: 'piksel-ofis', component: 'Pane', requestId: 'piksel-ofis', surface: 'desktop', props: { title: 'Claude Ofis', isFocused: false, bodyColumns: 160, placement: 'dock', scroll: { offset: 0, bodyRows: 60 }, view: {} } })
  // back in view: a scan at once, then about every five minutes
  const seen = await kullan(36, () => pane.press({ key: 'settings' }))
  expect(seen).toBeGreaterThanOrEqual(6)
  await pane.unmount()
})

test('v3 #20: the engine\'s own task tools are told by what they do, in both languages', () => {
  const at = (tool: string) => readTool(tool, {})
  expect(at('Workflow')).toMatchObject({ activity: 'delegating', bubble: 'İş akışını başlatıyorum' })
  expect(at('TaskStop')).toMatchObject({ activity: 'running', bubble: 'Görevi durduruyorum' })
  expect(at('TaskOutput')).toMatchObject({ activity: 'reading', bubble: 'Görevin çıktısına bakıyorum' })
  expect(at('SubagentHandback')).toMatchObject({ activity: 'messaging', bubble: 'Raporumu teslim ediyorum' })
  setLang('en')
  try {
    for (const tool of ['Workflow', 'TaskStop', 'TaskOutput', 'SubagentHandback']) {
      const r = at(tool)
      for (const text of [r.bubble, r.detail, r.label, r.screen.label]) expect(cumle({ id: 'boss', task: '', bubble: text } as Worker)).not.toMatch(/[çğıöşüİ]|rapor|gorev/i)
    }
  } finally {
    setLang('tr')
  }
})

test('v3: a desk in few words: its work in 14 characters, its request or job in 48', () => {
  const at = (label: string, more: Partial<Worker> = {}) => kisaIs({ activity: 'reading', screen: { kind: 'file-read', label, at: 0 }, ...more } as Worker)
  expect(at('layout.ts')).toBe('layout.ts')
  expect(at('cok-uzun-bir-dosya-adi.ts')).toHaveLength(14)
  expect(at('cok-uzun-bir-dosya-adi.ts')).toMatch(/….ts$/)
  expect(at('layout.ts', { activity: 'idle' })).toBe('')
  const say = (more: Partial<Worker>) => cumle({ id: 'a1', task: 'Logları tara', bubble: 'Okuyorum: a.ts', ...more } as Worker)
  expect(say({})).toBe('Logları tara')
  expect(say({ bubble: 'Onay bekliyorum: Bash', wait: { kind: 'izin', at: 0 } })).toBe('Onay bekliyorum: Bash')
  expect(say({ id: 'boss', bubble: 'x'.repeat(90) }).length).toBeLessThanOrEqual(48)
})

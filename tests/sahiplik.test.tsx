// Whose run is it: another chat's outside run (codex, agy, HARICI) is no desk in this chat's office.
import { expect } from 'claude-code/testing'
import { test } from './zaman'

import type { CvAgent } from '../hooks/cetvel'
import { CLAIMED_MAX, HOST_ARGV, OWN_AFTER_MS, OWN_MAX, OWN_TTL_MS, carryClaim, isForeign, isForeignBranch, isMine, isOwnFile, loadOthers, ownFileName, parseOwn, pruneOwn, readHostPid, rootOf, ROOT_STEPS, viaOfCall, type ClaimMemo, type Own, type OwnCache } from '../hooks/sahiplik'
import { agentsOfProcesses, readProcessRows } from '../hooks/surec'

const T = Date.UTC(2026, 11, 13, 9, 0, 0)

const run = (over: Partial<CvAgent> = {}): CvAgent => ({ id: 'cx-0000000000000001', platform: 'codex', depth: 0, name: '', status: 'calisiyor', lastAt: T, startedAt: T, tools: 0, toolErrors: 0, ...over })

test('ownership: a run another chat started is foreign; this chat\'s own call, a tie, an unmatched platform and a standalone run are not', () => {
  const other: Own[] = [{ v: 'gpt', t: T - 2000 }]
  // another chat's call matches, this chat has none
  expect(isForeign(run(), [], other)).toBe(true)
  // this chat's call is nearer: ours
  expect(isForeign(run(), [{ v: 'gpt', t: T - 500 }], other)).toBe(false)
  // equally near: ours (its own desk takes it)
  expect(isForeign(run(), [{ v: 'gpt', t: T - 2000 }], other)).toBe(false)
  // no chat's call matches: the machine's, every office shows it
  expect(isForeign(run(), [], [])).toBe(false)
  // another platform, or a start far from the call, is no match
  expect(isForeign(run({ platform: 'antigravity' }), [], other)).toBe(false)
  expect(isForeign(run({ startedAt: T + OWN_AFTER_MS + 1000 }), [], other)).toBe(false)
  expect(isForeign(run({ startedAt: T - 60_000, lastAt: T - 60_000 }), [], [{ v: 'gpt', t: T }])).toBe(false)
  // a subagent is judged through its parent: only top runs are matched
  expect(isForeign(run({ depth: 1 }), [], other)).toBe(false)
  // codex on the HARICI profile is Codex to Cetvel
  expect(isForeign(run(), [], [{ v: 'harici', t: T - 1000 }])).toBe(true)
  expect(isForeign(run({ platform: 'antigravity' }), [], [{ v: 'agy', t: T - 1000 }])).toBe(true)
})

test('ownership: two chats start codex in the same minute: each run goes to the chat whose call is nearer', () => {
  const a: Own[] = [{ v: 'gpt', t: T }]
  const b: Own[] = [{ v: 'gpt', t: T + 30_000 }]
  const runA = run({ startedAt: T + 1000, lastAt: T + 1000 })
  const runB = run({ id: 'cx-0000000000000002', startedAt: T + 31_000, lastAt: T + 31_000 })
  // chat B: A's run is foreign, its own is not
  expect(isForeign(runA, b, a)).toBe(true)
  expect(isForeign(runB, b, a)).toBe(false)
  // chat A: the other way round
  expect(isForeign(runA, a, b)).toBe(false)
  expect(isForeign(runB, a, b)).toBe(true)
})

test('ownership: a run with no start time is placed by its last event', () => {
  expect(isForeign(run({ startedAt: undefined, lastAt: T + 3000 }), [], [{ v: 'gpt', t: T }])).toBe(true)
})

test('claim: a rollout that starts with a claimed process is claimed, and stays so after the process is gone', () => {
  const memo: ClaimMemo = new Map()
  const proc = run({ id: 'cx-aaaaaaaaaaaaaaaa', startedAt: T - 3000, lastAt: T, claimed: true, model: 'gpt-6.2-sol' })
  const rollout = run({ id: 'cx-bbbbbbbbbbbbbbbb', startedAt: T - 1000, lastAt: T, model: 'gpt-6.2-sol' })
  const hand = run({ id: 'cx-cccccccccccccccc', startedAt: T - 1000, lastAt: T, model: 'gpt-6.2-luna' })
  const far = run({ id: 'cx-dddddddddddddddd', startedAt: T - 120_000, lastAt: T })
  let out = carryClaim([rollout, hand, far], [proc], memo, T)
  expect(out.map(a => a.claimed === true)).toEqual([true, false, false])
  // the process ended: the memory keeps the rollout claimed
  out = carryClaim([rollout, hand, far], [], memo, T + 60_000)
  expect(out.map(a => a.claimed === true)).toEqual([true, false, false])
  // another platform is no match
  expect(carryClaim([run({ id: 'ag-eeeeeeeeeeeeeeee', platform: 'antigravity', startedAt: T - 2000 })], [proc], new Map(), T)[0]?.claimed).toBeUndefined()
  // an agent that is already claimed stays, and is remembered
  const m2: ClaimMemo = new Map()
  expect(carryClaim([proc], [], m2, T)[0]?.claimed).toBe(true)
  expect(m2.has(proc.id)).toBe(true)
})

test('host: the process that launched a run is carried to its rollout and decides whose it is; this chat\'s own is no foreign run', () => {
  const memo: ClaimMemo = new Map()
  const proc = run({ id: 'cx-aaaaaaaaaaaaaaaa', startedAt: T - 3000, claimed: true, host: 4242, model: 'gpt-6.2-sol' })
  const rollout = run({ id: 'cx-bbbbbbbbbbbbbbbb', startedAt: T - 1000, model: 'gpt-6.2-sol' })
  const [carried] = carryClaim([rollout], [proc], memo, T)
  expect(carried?.host).toBe(4242)
  // and it stays after the process is gone
  expect(carryClaim([rollout], [], memo, T + 90_000)[0]?.host).toBe(4242)
  // another chat's host: foreign, whatever the book says; this chat's host: ours (a swarm sits down with no shell call)
  expect(isForeign(carried as CvAgent, [], [], 99)).toBe(true)
  expect(isForeign(carried as CvAgent, [], [], 4242)).toBe(false)
  expect(isMine(carried as CvAgent, 4242)).toBe(true)
  expect(isMine(carried as CvAgent, 99)).toBe(false)
  // no host known for this chat, or for the run: the host decides nothing
  expect(isForeign(carried as CvAgent, [], [], undefined)).toBe(false)
  expect(isForeign(run(), [], [], 99)).toBe(false)
  expect(isMine(run(), 99)).toBe(false)
  expect(isMine(carried as CvAgent, undefined)).toBe(false)
  // the same host but another chat's call matches better: the book still hides it (one host, many chats)
  expect(isForeign(carried as CvAgent, [], [{ v: 'gpt', t: T - 1000 }], 4242)).toBe(true)
})

test('host: the probe answers a process id or nothing; the process look reads each run\'s host', () => {
  expect(readHostPid('4242\r\n')).toBe(4242)
  expect(readHostPid('')).toBeUndefined()
  expect(readHostPid('0')).toBeUndefined()
  expect(readHostPid('error: no such')).toBeUndefined()
  expect(HOST_ARGV[0]).toBe('powershell.exe')
  expect(HOST_ARGV.at(-1)).toContain('claude')
  const rows = readProcessRows(JSON.stringify([
    { p: 10, pp: 5, n: 'codex.exe', t: new Date(T).toISOString(), c: 'codex.exe exec -m gpt-6.2-sol x', a: ['cmd.exe', 'claude.exe'], h: 4242 },
    { p: 11, pp: 5, n: 'codex.exe', t: new Date(T).toISOString(), c: 'codex.exe exec -m gpt-6.2-luna x', a: ['powershell.exe'], h: 0 },
    { p: 12, pp: 5, n: 'codex.exe', t: new Date(T).toISOString(), c: 'codex.exe exec -m gpt-6.2-terra x', a: ['cmd.exe', 'claude.exe'] },
  ]))
  expect(rows.map(r => r.host)).toEqual([4242, 0, 0])
  const agents = agentsOfProcesses(rows, T)
  expect(agents.map(a => [a.claimed === true, a.host])).toEqual([[true, 4242], [false, undefined], [true, undefined]])
})

test('claim: the memory is bounded', () => {
  const memo: ClaimMemo = new Map()
  const many = Array.from({ length: CLAIMED_MAX + 80 }, (_, i) => run({ id: `cx-${String(i).padStart(16, '0')}`, claimed: true }))
  carryClaim(many, [], memo, T)
  expect(memo.size).toBeLessThanOrEqual(CLAIMED_MAX)
})

test('book: records parse safely, expire, and are capped', () => {
  expect(parseOwn('not json')).toEqual([])
  expect(parseOwn('{"recs":[{"v":"gpt","t":5},{"v":"x","t":1},{"v":"agy"},null,7,{"v":"harici","t":"9"}]}')).toEqual([{ v: 'gpt', t: 5 }])
  const recs: Own[] = [{ v: 'gpt', t: T - OWN_TTL_MS - 1 }, { v: 'gpt', t: T - 1000 }, { v: 'agy', t: T + OWN_AFTER_MS + 1 }]
  expect(pruneOwn(recs, T)).toEqual([{ v: 'gpt', t: T - 1000 }])
  const many = Array.from({ length: OWN_MAX + 30 }, (_, i): Own => ({ v: 'gpt', t: T - 1000 + i }))
  expect(pruneOwn(many, T + OWN_MAX + 40)).toHaveLength(OWN_MAX)
  expect(viaOfCall({ cli: 'codex' })).toBe('gpt')
  expect(viaOfCall({ cli: 'codex', profile: 'harici' })).toBe('harici')
  expect(viaOfCall({ cli: 'agy' })).toBe('agy')
  expect(viaOfCall({ cli: 'gemini' })).toBeUndefined()
  expect(isOwnFile(ownFileName('abc-123'))).toBe(true)
  expect(isOwnFile('surec.json')).toBe(false)
  expect(ownFileName('a/b\\c')).toBe('sahiplik.a_b_c.json')
})

test('book: the other chats\' fresh files are read (this chat\'s own and stale ones are not), and a file is read again only when it changed', async () => {
  const files: Record<string, { text: string; mtimeMs: number }> = {
    [ownFileName('me')]: { text: JSON.stringify({ recs: [{ v: 'gpt', t: T - 1000 }] }), mtimeMs: T - 500 },
    [ownFileName('other')]: { text: JSON.stringify({ recs: [{ v: 'agy', t: T - 2000 }] }), mtimeMs: T - 1000 },
    [ownFileName('old')]: { text: JSON.stringify({ recs: [{ v: 'gpt', t: T - 3000 }] }), mtimeMs: T - OWN_TTL_MS - 5000 },
    'surec.json': { text: '{}', mtimeMs: T },
  }
  let reads = 0
  const $ = {
    fs: {
      list: async () => Object.entries(files).map(([name, f]) => ({ name, kind: 'file', mtimeMs: f.mtimeMs, size: f.text.length })),
      read: async (p: string) => {
        reads++

        return files[p.split('/').pop() as string]?.text ?? ''
      },
    },
  } as never
  const cache: OwnCache = new Map()
  expect(await loadOthers($, '/d', 'me', T, cache)).toEqual([{ v: 'agy', t: T - 2000 }])
  expect(reads).toBe(1)
  // unchanged: no second read
  await loadOthers($, '/d', 'me', T + 1000, cache)
  expect(reads).toBe(1)
  // changed: read again
  files[ownFileName('other')] = { text: JSON.stringify({ recs: [{ v: 'gpt', t: T + 500 }] }), mtimeMs: T + 1500 }
  expect(await loadOthers($, '/d', 'me', T + 2000, cache)).toEqual([{ v: 'gpt', t: T + 500 }])
  expect(reads).toBe(2)
  // a listing that fails is no records and no crash
  const broken = { fs: { list: async () => Promise.reject(new Error('x')), read: async () => '' } } as never
  expect(await loadOthers(broken, '/d', 'me', T, new Map())).toEqual([])
})

test('branch: a subagent is judged through its top run: another chat\'s root makes its whole branch foreign; an unlisted parent or a top run never is', () => {
  const root = run({ id: 'cx-000000000000000a' })
  const child = run({ id: 'cx-000000000000000b', depth: 1, parent: root.id })
  const grandchild = run({ id: 'cx-000000000000000c', depth: 2, parent: child.id })
  const orphan = run({ id: 'cx-000000000000000d', depth: 1, parent: 'cx-00000000000000ff' })
  const byId = new Map([root, child, grandchild, orphan].map(a => [a.id, a] as const))
  expect(rootOf(grandchild, byId)?.id).toBe(root.id)
  expect(rootOf(root, byId)?.id).toBe(root.id)
  expect(rootOf(orphan, byId)).toBeUndefined()
  // the root is another chat's (its call matches that chat's book): every level under it is too
  const others: Own[] = [{ v: 'gpt', t: T - 2000 }]
  const judge = (r: CvAgent) => isForeign(r, [], others)
  expect(isForeign(child, [], others)).toBe(false)
  expect(isForeignBranch(child, byId, judge)).toBe(true)
  expect(isForeignBranch(grandchild, byId, judge)).toBe(true)
  // a top run is judged by itself, an orphan by nothing
  expect(isForeignBranch(root, byId, judge)).toBe(false)
  expect(isForeignBranch(orphan, byId, judge)).toBe(false)
  // this chat's own root: its branch is ours
  expect(isForeignBranch(child, byId, r => isForeign(r, [{ v: 'gpt', t: T - 500 }], others))).toBe(false)
  // a loop in the parents (a broken file) ends, judged by nothing
  const a1 = run({ id: 'cx-0000000000000011', depth: 1, parent: 'cx-0000000000000012' })
  const a2 = run({ id: 'cx-0000000000000012', depth: 1, parent: 'cx-0000000000000011' })
  expect(rootOf(a1, new Map([a1, a2].map(a => [a.id, a] as const)))).toBeUndefined()
  expect(ROOT_STEPS).toBe(8)
})

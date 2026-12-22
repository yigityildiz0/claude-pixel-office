// Whose run is it? Outside runs (codex, agy, HARICI) are read machine-wide: Kadran's list, Codex's rollouts, the
// Antigravity conversation files, the process list. A run one Claude chat started belongs to THAT chat's office; the
// others must not seat it (it showed as a desk in every open chat). Two kinds of proof, both here and both pure:
//   1. `carryClaim`: a rollout / conversation / Kadran agent that starts with a process a Claude host launched is that
//      process's run, and stays claimed after the process is gone (a small bounded memory).
//   2. the ownership book: each chat writes the time and platform of its own shell calls that start such runs
//      (`sahiplik.<chat>.json`, never a command, prompt or path). A run that matches another chat's call better than
//      this chat's own calls is that chat's. It also covers a run too short for the process look and the case of two
//      chats starting codex in the same minute.
// A run no chat's call matches (the user's own terminal, the Codex app) is nobody's: every office shows it, as before.
import type { EngineInterface } from 'claude-code'

import type { CvAgent } from './cetvel'
import { splitEffort } from './logic'

/** The platform's mascot key: what a shell call and a Cetvel agent agree on. */
export type OwnVia = 'gpt' | 'agy' | 'harici'
/** One shell call of a chat that started an outside run: its platform and when. */
export type Own = { v: OwnVia; t: number }

/** A record is kept this long (a run older than this has long been a desk or never will be). */
export const OWN_TTL_MS = 20 * 60_000
/** At most this many records per chat. */
export const OWN_MAX = 120
/** A run starts after the call that made it; clocks and file times can differ by a few seconds the other way. */
export const OWN_BEFORE_MS = 8_000
/** ... and at most this long after (a queued run, a slow start). */
export const OWN_AFTER_MS = 120_000
/** A rollout's start and its process's start are the same moment within this. */
export const CLAIM_SLACK_MS = 15_000
/** The memory of claimed run ids keeps this many. */
export const CLAIMED_MAX = 300
/** The other chats' files are read again after this long at most. */
export const OWN_READ_MS = 2_000
/** At most this many other chats' files are read. */
const OTHER_FILES_MAX = 16

/** The platform a shell call starts, as the mascot key (`undefined`: no Cetvel platform, e.g. the Gemini CLI). */
export const viaOfCall = (e: { cli: string; profile?: string }): OwnVia | undefined =>
  e.cli === 'agy' ? 'agy' : e.cli === 'harici' || e.profile === 'harici' ? 'harici' : e.cli === 'codex' ? 'gpt' : undefined

/** Whether a record's platform is the one this Cetvel agent runs on (codex on the HARICI profile is Codex to Cetvel). */
const fits = (a: Pick<CvAgent, 'platform'>, v: OwnVia): boolean =>
  a.platform === 'codex' ? v === 'gpt' || v === 'harici' : a.platform === 'antigravity' ? v === 'agy' : a.platform === 'harici' ? v === 'harici' : false

/** How far this run's start is from a record's call: Infinity when it is not that call's run. */
export function gapOf(a: Pick<CvAgent, 'platform' | 'startedAt' | 'lastAt' | 'depth'>, rec: Own): number {
  if (a.depth !== 0 || !fits(a, rec.v)) return Infinity
  const d = (a.startedAt ?? a.lastAt) - rec.t

  return d >= -OWN_BEFORE_MS && d <= OWN_AFTER_MS ? Math.abs(d) : Infinity
}

/** The nearest record's gap, Infinity when none matches. */
export const nearest = (a: Pick<CvAgent, 'platform' | 'startedAt' | 'lastAt' | 'depth'>, recs: readonly Own[]): number => recs.reduce((m, r) => Math.min(m, gapOf(a, r)), Infinity)

/**
 * The Claude Code host of THIS chat: the process id of the nearest `claude` ancestor of a PowerShell this mod starts
 * (the process look reads the same for each run, `h`). A run whose host is another process was launched by another chat.
 */
export const HOST_SCRIPT = [
  "$ErrorActionPreference='SilentlyContinue'",
  '$all=@{}; Get-CimInstance Win32_Process -Property ProcessId,ParentProcessId,Name | ForEach-Object { $all[[int]$_.ProcessId]=$_ }',
  "$h=0; $q=$all[[int]$PID]; for($i=0;$i -lt 12;$i++){ if(-not $q){break}; if($q.Name -match '^claude(\\.exe)?$'){$h=[int]$q.ProcessId;break}; $q=$all[[int]$q.ParentProcessId] }",
  '$h',
].join('\n')

export const HOST_ARGV: readonly string[] = ['powershell.exe', '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', HOST_SCRIPT]

/** The host's process id from the probe's answer; undefined when it found none (then only the book decides). */
export function readHostPid(text: string): number | undefined {
  const n = Number(String(text).trim().split(/\s+/).pop())

  return Number.isInteger(n) && n > 0 ? n : undefined
}

/**
 * Whether another chat started this run. Two proofs: its host process is another process than this chat's, or the
 * book holds a call of another chat that matches it strictly better than any call of this chat does (a tie is this
 * chat's: its own desk takes it). Neither: nobody's (the user's own terminal), not foreign.
 */
export function isForeign(a: Pick<CvAgent, 'platform' | 'startedAt' | 'lastAt' | 'depth' | 'host'>, mine: readonly Own[], others: readonly Own[], myHost?: number): boolean {
  if (a.host !== undefined && myHost !== undefined && a.host !== myHost) return true
  const far = nearest(a, others)

  return far !== Infinity && far < nearest(a, mine)
}

/** A run this chat's host launched (its swarm, a script's codex): this chat's, with no shell desk of its own to find. */
export const isMine = (a: Pick<CvAgent, 'host'>, myHost?: number): boolean => a.host !== undefined && myHost !== undefined && a.host === myHost

/** How far up a parent chain is followed (Kadran caps the depth at 8 too). */
export const ROOT_STEPS = 8

/**
 * The top run a subagent hangs from, followed up its parents in `byId` (at most ROOT_STEPS steps): itself for a top
 * run, undefined when a parent is not listed (nothing to judge it by).
 */
export function rootOf<T extends Pick<CvAgent, 'id' | 'parent' | 'depth'>>(a: T, byId: ReadonlyMap<string, T>): T | undefined {
  let cur = a
  for (let i = 0; i <= ROOT_STEPS; i++) {
    if (cur.depth === 0 || !cur.parent) return cur
    const up = byId.get(cur.parent)
    if (!up || up.id === cur.id) return undefined
    cur = up
  }

  return undefined
}

/**
 * Whether a subagent is another chat's: its top run is, by `isOthers` (the rule the top run itself is seated by).
 * A subagent has no host, claim or call of its own, so it is judged through its root; a top run, or one whose root
 * is not listed, is never foreign here.
 */
export function isForeignBranch<T extends Pick<CvAgent, 'id' | 'parent' | 'depth'>>(a: T, byId: ReadonlyMap<string, T>, isOthers: (root: T) => boolean): boolean {
  const root = rootOf(a, byId)

  return root !== undefined && root.id !== a.id && isOthers(root)
}

const same = (x: CvAgent, y: CvAgent): boolean => {
  if (x.platform !== y.platform || x.depth !== 0 || y.depth !== 0) return false
  if (x.model && y.model && splitEffort(x.model).model !== splitEffort(y.model).model) return false
  const [p, q] = [x.startedAt ?? x.lastAt, y.startedAt ?? y.lastAt]

  return Math.abs(p - q) <= CLAIM_SLACK_MS
}

/** What is remembered of a claimed run: when it was last seen, and its host. */
export type ClaimMemo = Map<string, { at: number; host?: number }>

/**
 * `list` with the claim of its processes carried over: a run that begins with a claimed process (one a Claude host
 * launched) is claimed too, with that host, and stays so (`memo`) once the process has ended. The same run seen
 * through a rollout, a conversation file or Kadran is one run; only the process knows its parents.
 */
export function carryClaim(list: readonly CvAgent[], procs: readonly CvAgent[], memo: ClaimMemo, now: number): CvAgent[] {
  const claimed = procs.filter(p => p.claimed)
  const out = list.map(k => {
    if (k.claimed) {
      memo.set(k.id, { at: now, ...(k.host === undefined ? {} : { host: k.host }) })

      return k
    }
    const seen = memo.get(k.id)
    const twin = seen ? undefined : claimed.find(p => same(p, k))
    const host = seen?.host ?? twin?.host
    if (seen || twin) {
      memo.set(k.id, { at: now, ...(host === undefined ? {} : { host }) })

      return { ...k, claimed: true, ...(host === undefined ? {} : { host }) }
    }

    return k
  })
  if (memo.size > CLAIMED_MAX) for (const id of memo.keys()) if (memo.size > CLAIMED_MAX - 50) memo.delete(id)

  return out
}

/** The records of a file's text, nothing but the platform and the time of each (anything else is dropped). */
export function parseOwn(text: string): Own[] {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return []
  }
  const list = raw && typeof raw === 'object' && Array.isArray((raw as { recs?: unknown }).recs) ? ((raw as { recs: unknown[] }).recs) : []
  const out: Own[] = []
  for (const x of list.slice(0, OWN_MAX * 2)) {
    if (!x || typeof x !== 'object') continue
    const r = x as { v?: unknown; t?: unknown }
    if ((r.v === 'gpt' || r.v === 'agy' || r.v === 'harici') && typeof r.t === 'number' && Number.isFinite(r.t)) out.push({ v: r.v, t: r.t })
  }

  return out
}

/** The records still worth keeping at `now`, the newest `OWN_MAX`. */
export const pruneOwn = (list: readonly Own[], now: number): Own[] => list.filter(r => now - r.t <= OWN_TTL_MS && r.t - now <= OWN_AFTER_MS).slice(-OWN_MAX)

const safe = (chat: string): string => chat.replace(/[^\w.-]/g, '_').slice(0, 80)
/** The file one chat keeps its records in, beside the process look's own (flat: no folder to make). */
export const ownFileName = (chat: string): string => `sahiplik.${safe(chat)}.json`
export const isOwnFile = (name: string): boolean => /^sahiplik\.[\w.-]+\.json$/.test(name)

/** Writes this chat's records (the file is this chat's alone: two writers never edit one file). */
export async function saveOwn($: EngineInterface, dir: string, chat: string, recs: readonly Own[]): Promise<void> {
  await $.fs.write(`${dir}/${ownFileName(chat)}`, JSON.stringify({ recs })).catch(() => undefined)
}

export type OwnCache = Map<string, { m: number; recs: Own[] }>

/**
 * The other chats' records: the fresh files of the folder but this chat's own, each read again only when its time
 * changed. A file not written for a while is a chat that has started nothing since (its records have expired).
 */
export async function loadOthers($: EngineInterface, dir: string, chat: string, now: number, cache: OwnCache): Promise<Own[]> {
  const entries = ((await $.fs.list(dir).catch(() => [])) as Array<{ name: string; kind: string; mtimeMs: number }>)
    .filter(e => e.kind === 'file' && isOwnFile(e.name) && e.name !== ownFileName(chat) && now - e.mtimeMs <= OWN_TTL_MS)
    .sort((x, y) => y.mtimeMs - x.mtimeMs)
    .slice(0, OTHER_FILES_MAX)
  const out: Own[] = []
  const live = new Set<string>()
  for (const e of entries) {
    live.add(e.name)
    let c = cache.get(e.name)
    if (!c || c.m !== e.mtimeMs) {
      c = { m: e.mtimeMs, recs: parseOwn(String((await $.fs.read(`${dir}/${e.name}`).catch(() => '')) ?? '')) }
      cache.set(e.name, c)
    }
    out.push(...pruneOwn(c.recs, now))
  }
  for (const k of cache.keys()) if (!live.has(k)) cache.delete(k)

  return out
}

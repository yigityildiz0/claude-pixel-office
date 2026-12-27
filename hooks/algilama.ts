import { MASA_MS, masaIlerlet } from './masa'
import { DURUM, PANE, setNews } from './durum'
import { durumOf, kilitOf } from './kisi'
import { paint } from './cizim'
import { defteriYukle } from './defter'
import { EN_COK, GOSTERI_MS, gercekVar, komutOf } from './gosteri'
import { onar } from './kalici'
import { loadTercih } from './tercih'
import { combine } from './maliyet'
import { PROFILE_DEFAULT } from './logic'
import { atom, read, update } from 'claude-code'
import type { AgentInfo, EngineInterface, On, Register } from 'claude-code'
import type { ActLoop, ActState, Breakdown, Costs, FaultCode, Turn, Usage, Worker } from '../types'
import {
  ACTS,
  activeLoop,
  applyLoop,
  applyPick,
  classifyError,
  clearLoops,
  endAct,
  globalLoopOf,
  hireAct,
  pickActivity,
  pruneAct,
  pushEvWithRules,
  pushMark,
  TOOL_ERR_EVS,
  withEv,
  type ErrorSignalInput,
  type ErrorClassification,
  type ToolFacts,
} from './activities'
import { CV_FAULT, CV_LOOK, CV_VIA, cvKey, isFinished, isSeatable, readSnapshot, type CvAgent, type CvSnapshot } from './cetvel'
import { CX_LIST_MS, CX_WORK_MS, codexAgent, dayFolders, mergeAgents, readRollout, rolloutId, type CodexSession } from './codex'
import {
  agentsOfConversations,
  agentsOfProcesses,
  claimOf,
  dropDuplicated,
  newTrack,
  PROCESS_ARGV,
  readProcessRows,
  readSharedProcs,
  sharedEvery,
  lookAgainIn,
  TASKLIST_LOOKS,
  trackProcesses,
  watchedSig,
  withClaim,
  type ProcRow,
} from './surec'
import {
  HOST_ARGV,
  OWN_READ_MS,
  carryClaim,
  isForeign,
  isForeignBranch,
  isMine,
  loadOthers,
  ownFileName,
  parseOwn,
  pruneOwn,
  readHostPid,
  saveOwn,
  viaOfCall,
  type ClaimMemo,
  type Own,
  type OwnCache,
} from './sahiplik'
import { ARRIVAL_WINDOW_MS, ARRIVE_MS, LEAVE_MS } from './bekleyis'
import {
  EXT_DEFAULT_MODEL,
  MASCOT_INFO,
  QUIPS,
  TEAM_COLORS,
  THINK_LABEL,
  baseName,
  clip,
  dutyFor,
  mascotFor,
  mascotOf,
  modelLabel,
  normEffort,
  numberedName,
  planOf,
  readCodexConfig,
  readExternal,
  resolveAddress,
  settleTitle,
  splitEffort,
  titleFor,
  fmtDuration,
  limitLabel,
  pick,
  readTool,
  resetIn,
  roleFor,
  thinkKind,
  thoughtGist,
  withSample,
  themeOfReg,
  bandPaceOf,
  setBandPace,
} from './logic'
import type { Sample } from './logic'
import { HOUR, MIN, capMap, capSet, makeGate, stretch, sweepIfDue, type SweepRule } from './kaynak'
import {
  answerAll,
  anyAsk,
  askFor,
  askSomewhere,
  asksOf,
  callRuns,
  clearCalls,
  closeCall,
  dropAsk,
  dropAsks,
  dropLoose,
  dropMirror,
  forgetDesk,
  newestCall,
  openCall,
  openCount,
  takeApproved,
  waitView,
  workView,
} from './cagri'
import { FORECAST_FILE, claudePctOf, readSharedFile } from './shared'
import { L, tx, sec } from './dil'
import { boundsOf, parseKadranCost, parseScan, sharedScan, type KadranCost } from './maliyet'

const breakdownA = atom({ plugin: 'piksel-ofis', key: 'breakdown' } as const, DURUM.breakdown.ilk, DURUM.breakdown.sekil)
const costsA = atom({ plugin: 'piksel-ofis', key: 'costs' } as const, DURUM.costs.ilk, DURUM.costs.sekil)
const gosteriA = atom({ plugin: 'piksel-ofis', key: 'gosteri' } as const, DURUM.gosteri.ilk, DURUM.gosteri.sekil)
const prefsA = atom({ plugin: 'piksel-ofis', key: 'prefs' } as const, DURUM.prefs.ilk, DURUM.prefs.sekil)
const themeA = atom({ plugin: 'piksel-ofis', key: 'theme' } as const, DURUM.theme.ilk, DURUM.theme.sekil)
const turnA = atom({ plugin: 'piksel-ofis', key: 'turn' } as const, DURUM.turn.ilk, DURUM.turn.sekil)
const usageA = atom({ plugin: 'piksel-ofis', key: 'usage' } as const, DURUM.usage.ilk, DURUM.usage.sekil)
const workersA = atom({ plugin: 'piksel-ofis', key: 'workers' } as const, DURUM.workers.ilk, DURUM.workers.sekil)

const TITLE = 'Claude Ofis'
// a burst of events lands as one redraw: fewer redraws, a steadier picture
const FLUSH_MS = 900
const LINGER_MS = 7000
const THINK_PUSH_MS = 1600
export const BOSS = { name: 'Patron', color: '#D97757' }

// —— hata/aksilik takibi (yalnız bellekte tutulur; atomlara ham hata/komut/yol yazılmaz) ——
const repeatTrack = new Map<string, { sig: string; count: number }>()
const toolErrRing = new Map<string, number[]>()
/** #34: çalışan başına ardışık başarısız araç sonucu (her tool_use_id bir kez sayılır; ilk başarılı sonuç sıfırlar) */
const failStreak = new Map<string, number>()
const seenToolFail = new Map<string, { at: number; kind: 'benign' | 'iptal' | 'denied' | 'err'; clsId?: string; stormCounted?: boolean }>()

function resetErrs(id: string): void {
  toolErrRing.delete(id)
  failStreak.delete(id)
}

/** Bir başarısızlığı seriye ekler ve yeni seri boyunu döndürür. */
function bumpStreak(id: string): number {
  const n = (failStreak.get(id) ?? 0) + 1
  failStreak.set(id, n)
  return n
}

/**
 * #41 sayımına girmeyen bekleme/yoklama çağrıları: aynı arka plan görevini beklemek, uyumak ya da durum
 * sormak ilerlemesizlik değildir (katalog: "T" zayıf sinyal; yanlış-pozitif koruması).
 */
const POLL_TOOLS: ReadonlySet<string> = new Set(['TaskOutput', 'BashOutput', 'Monitor', 'ScheduleWakeup', 'TaskList', 'TaskGet', 'ListAgents', 'Sleep', 'Wait'])
function isPollCall(tool: string, input: Record<string, unknown>): boolean {
  if (POLL_TOOLS.has(tool)) return true
  if (tool !== 'Bash' && tool !== 'PowerShell') return false
  const cmd = typeof input.command === 'string' ? input.command.trim() : ''

  return /^(sleep|Start-Sleep|timeout(\.exe)?\s+\/t|wait)\b/i.test(cmd) || /\bgh (pr checks|pr status|run (list|view|watch))\b|\bgit (status|log)\b/i.test(cmd)
}

function stableHashText(v: unknown, depth = 0): string {
  if (depth > 3) return '~'
  if (v === null || v === undefined) return ''
  if (typeof v !== 'object') return String(v).slice(0, 120)
  if (Array.isArray(v))
    return `[${v
      .slice(0, 12)
      .map(x => stableHashText(x, depth + 1))
      .join(',')}]`
  const rec = v as Record<string, unknown>
  const skip = depth === 0 ? new Set(['tool', 'tool_use_id', 'agentId']) : undefined
  return `{${Object.keys(rec)
    .filter(k => !skip?.has(k))
    .sort()
    .slice(0, 16)
    .map(k => `${k}:${stableHashText(rec[k], depth + 1)}`)
    .join(',')}}`
}

const agentOf = (e: object): string | undefined =>
  'agent_id' in e && typeof (e as { agent_id?: unknown }).agent_id === 'string' ? (e as { agent_id: string }).agent_id : undefined

function sigHash(tool: string, input: Record<string, unknown>): string {
  const s = `${tool}\0${stableHashText(input)}`
  let h1 = 0x811c9dc5
  let h2 = 0x9e3779b9
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i)
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0
    h2 = Math.imul(h2 ^ (c + i), 0x85ebca6b) >>> 0
  }
  return h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0')
}

function recordErrStamp(id: string, now: number): boolean {
  const next = (toolErrRing.get(id) ?? []).filter(t => now - t <= 15_000)
  next.push(now)
  toolErrRing.set(id, next)
  return next.filter(t => now - t <= 10_000).length >= 5
}

function markToolFail(toolUseId: string, now: number, info: { kind: 'benign' | 'iptal' | 'denied' | 'err'; clsId?: string; stormCounted?: boolean }): void {
  if (!toolUseId) return
  seenToolFail.set(toolUseId, { at: now, ...info })
  if (seenToolFail.size > 200) {
    for (const [k, v] of seenToolFail) if (now - v.at > 60_000 || seenToolFail.size > 150) seenToolFail.delete(k)
  }
}

function usageMeta(u: Usage | undefined): { fivePct?: number; weekPct?: number; resetsAt?: number } {
  if (!u) return {}
  const five = u.limits.find(l => l.kind === 'five_hour')
  const week = u.limits.find(l => l.kind === 'seven_day')
  const r = five?.resetsAt ? Date.parse(five.resetsAt) : NaN
  return { fivePct: five?.pct, weekPct: week?.pct, resetsAt: Number.isFinite(r) ? r : undefined }
}

function parseResetMs(iso: string | undefined): number | undefined {
  if (!iso) return undefined
  const ms = Date.parse(iso)
  return Number.isFinite(ms) ? ms : undefined
}

/**
 * Sınıflandırılmış hatayı uygular. `streak`: bu çalışanın ardışık başarısız sonuç sayısı (≥ 3 → #34);
 * `quiet`: 1.0 kuralı 6 (kırık test kendi şişesini gösterir, kıvılcım çıkmaz), seri yine sayılır.
 */
function applyErrorCls(
  cur: ActState | undefined,
  cls: ErrorClassification,
  streak: number,
  now: number,
  globalLoop: ActLoop | undefined,
  storm: boolean,
  bypassCooldown = false,
  quiet = false,
): ActState {
  if (cls.id === 'kota-devam') {
    const cleared = clearLoops(cur, ['kota-oturum', 'kota-haftalik', 'kredi-bitti'], now, false).state
    const clean = { ...cleared, ev: cleared.ev?.id === 'toparlandi' ? undefined : cleared.ev, evQ: cleared.evQ?.filter(e => e.id !== 'toparlandi') }
    return pushEvWithRules(clean, cls.id, now, { globalLoop, exempt: true })
  }
  if (cls.id === 'iptal') {
    const c1 = clearLoops(cur, 'api', now, false).state
    const c2 = clearLoops(c1, 'tool', now, false).state
    return pushEvWithRules(c2, 'iptal', now, { globalLoop, exempt: true, bypassCooldown: true })
  }
  if (cls.kind === 'loop') {
    return applyLoop(
      cur,
      {
        id: cls.id,
        at: now,
        ...(cls.global ? { global: true } : {}),
        ...(cls.mode ? { mode: cls.mode } : {}),
        ...(cls.resetAt !== undefined ? { resetAt: cls.resetAt } : {}),
      },
      now,
    )
  }
  // #34: derleme (#36) ve komut zaman aşımı (#40) da araç hatasıdır; seriye onlar da yükselir
  if (TOOL_ERR_EVS.has(cls.id) && (storm || streak >= 3)) {
    return applyLoop(cur, { id: 'hata-serisi', at: now, until: now + 60_000 }, now)
  }
  if (quiet && cls.id === 'error-sparks') return cur ?? { at: now, seen: now }
  return pushEvWithRules(cur, cls.id, now, { globalLoop, storm, bypassCooldown, exempt: cls.id === 'kota-devam-yok' })
}

/** Yalnız motorun yapısal alanları; error/text/stdout içinden kod avlanmaz. */
function toolErrorMeta(raw: unknown): Pick<ErrorSignalInput, 'toolCode' | 'exitCode' | 'hookBlocked'> {
  if (!raw || typeof raw !== 'object') return {}
  const r = raw as Record<string, unknown>
  const nested = r.result && typeof r.result === 'object' ? (r.result as Record<string, unknown>) : {}
  const error = r.error && typeof r.error === 'object' ? (r.error as Record<string, unknown>) : {}
  const code = r.error_code ?? error.code ?? nested.error_code ?? nested.code
  const exit = r.exit_code ?? r.exitCode ?? nested.exit_code ?? nested.exitCode
  return {
    ...(typeof code === 'string' ? { toolCode: code } : {}),
    ...(typeof exit === 'number' && Number.isInteger(exit) ? { exitCode: exit } : {}),
    ...(r.hook_blocked === true || nested.hook_blocked === true ? { hookBlocked: true } : {}),
  }
}

// an outside worker the shell left running in the background is let go after this
const EXT_TTL_MS = 30 * 60_000
// the task of an agent seated by its first tool call (it started before the office knew it)
const PRESEATED = 'Önceden başlamış görev'

type $ = EngineInterface
type WorkerChange = (list: Worker[], now: number) => Worker[]
// Changes wait here and land together, so a burst of events is one redraw.
let pendingWorkers: WorkerChange[] = []
// what a change keeps outside the team, once the team it made is stored
let pendingAfter: Array<() => void> = []
let flushTimer: { cancel: () => void } | null = null
type ChunkBuf = { text: string; pushedAt: number; kind?: string; textSeen: boolean; calls?: Map<number, { name: string; json: string; shown: boolean }> }
const thinking = new Map<string, ChunkBuf>()
const warned = new Set<string>()
// each loop's model and effort as last patched, so an unchanged step writes nothing
const seenModel = new Map<string, string>()

// —— what each loop runs on, from wherever it is learned ——
// A worker's model and effort are learned at its hire (agent.spawn), from its own steps (turn.step),
// from the Agent call's result (resolvedModel), from the Workflow script that started it, or from an
// outside CLI's command line and config. Each is kept with its source: a later, surer one replaces it.
type Learned = { model?: string; effort?: string; from: string; at: number }
const MODEL_RANK: Readonly<Record<string, number>> = { guess: 0, workflow: 1, config: 2, cli: 3, spawn: 3, result: 4, cetvel: 4, step: 5 }
// learned before the worker was seated (a step before its hire landed): applied when it sits down
const learned = new Map<string, Learned>()
// a Workflow call's agent() options, by its tool_use_id (agent.spawn's for its agents), and the latest
type WfHint = { model?: string; effort?: string; at: number }
const wfHints = new Map<string, WfHint>()
let lastWf: WfHint | undefined
const WF_HINT_MS = 90 * 60_000
// the codex config's own model and effort ('' the default file, else a profile's file)
const codexCfg = new Map<string, { model?: string; effort?: string }>()
// workers that left the office: a late event of theirs (a last step, a list that still says running)
// does not seat them again; only a resume (agent.spawn) or a fresh tool call brings one back
const gone = new Map<string, number>()
const GONE_MS = 15 * 60_000
// the outside workers one shell call seated (an HARICI swarm seats one desk per model)
const extGroups = new Map<string, string[]>()

// —— stops, runs and stalls ——
// A stopped worker (TaskStop, an interrupted turn, a killed task) is not a failure: it rests a moment
// at its desk, then walks out. An agent no list knows, with no call open and no word for this long,
// has stalled (a workflow agent the engine never ends, a stalled retry): it is let go the same way.
const STOP_LINGER_MS = 5000
const AGENT_TTL_MS = 15 * 60_000
// an agent's turn ended with an answer (by its id, when): its end, if no other event says it
const answeredAt = new Map<string, number>()
/** the boss's turn is running */
let turnActive = false
let sessionStatus: Turn['status']
const ANSWERED_MS = 8000
// a Workflow call's background task → its run (TaskStop and the background list name the task)
const wfRuns = new Map<string, string>()
// background tasks seen live in a Stop/SubagentStop list: one gone from it has ended
const liveTasks = new Set<string>()
// #44: the last sign of life of each loop (a call, its result, a model step, a thought): a subagent quiet past
// HUNG_MS (or one call past HUNG_CALL_MS) has its parent look for it
const signAt = new Map<string, number>()
// every streamed chunk of a loop's model step bumps its pulse; the tick turns a new pulse into a sign at its own time
const pulse = new Map<string, number>()
const pulseSeen = new Map<string, number>()
const HUNG_MS = 3 * 60_000
const HUNG_CALL_MS = 10 * 60_000
/** A shell call's own time limit (its `timeout`, else the tool's two minutes). */
// the shell tool's own default and ceiling (BASH_DEFAULT_TIMEOUT_MS / BASH_MAX_TIMEOUT_MS change them), read once
let shellDefaultMs = 120_000
let shellMaxMs = 600_000
let shellEnvRead = false
async function readShellEnv($: $): Promise<void> {
  if (shellEnvRead) return
  shellEnvRead = true
  const num = (raw: string | undefined) => {
    const v = Number(raw)
    return raw && Number.isFinite(v) && v > 0 ? v : undefined
  }
  shellMaxMs = num(await $.env.get('BASH_MAX_TIMEOUT_MS').catch(() => undefined)) ?? shellMaxMs
  shellDefaultMs = Math.min(num(await $.env.get('BASH_DEFAULT_TIMEOUT_MS').catch(() => undefined)) ?? shellDefaultMs, Math.max(shellMaxMs, shellDefaultMs))
}
const shellLimit = (input: Record<string, unknown>): number =>
  typeof input.timeout === 'number' && input.timeout > 0 ? Math.min(input.timeout, shellMaxMs) : shellDefaultMs
/**
 * #40: the call ran to its own limit. A cut-off call runs at least its limit (the tool's timer ends it), so the
 * margin is only clock slack: at most 500 ms and never more than 5% of a small limit (timeout 2000 → 1900 ms,
 * not 500 ms). A limit under a second is too short to tell a cut-off from a fast failure.
 */
const ranToLimit = (tookMs: number, input: Record<string, unknown>): boolean => {
  const limit = shellLimit(input)
  return limit >= 1000 && input.run_in_background !== true && tookMs >= limit - Math.min(500, limit * 0.05)
}
// #40: when each open shell call began (by tool_use_id): PostToolUseFailure falls back to it when the hook gives no duration
const callStart = new Map<string, number>()
// the latest workflow run: an agent seated by its first call while it runs (a stalled retry) belongs to it
let lastRun: { runId: string; taskId: string; at: number } | undefined

/** A background task's status as an end: undefined while it runs. */
function taskEnd(status: string | undefined): 'done' | 'failed' | 'stopped' | undefined {
  const s = (status ?? '').toLowerCase()
  if (/kill|stop|cancel|abort|interrupt/.test(s)) return 'stopped'
  if (/fail|error/.test(s)) return 'failed'
  if (/complet|done|success|finish/.test(s)) return 'done'

  return undefined
}

/** A Workflow script's agent() options: the one model and the one effort it names, if it names one of each. */
function workflowHint(script: string, now: number): WfHint {
  const distinct = (re: RegExp) => [...new Set([...script.matchAll(re)].map(m => m[1] as string))]
  // a workflow's agents are Claude loops: a 'model:' naming anything else is text (a prompt's example).
  // Claude's by its provider prefix or a CLI alias (model.ts): no list of model names.
  const isClaude = (m: string) => /opus|sonnet|haiku|claude/i.test(m)
  const models = distinct(/\bmodel\s*:\s*['"`]([\w.\-[\]]{2,60})['"`]/g).filter(isClaude)
  const efforts = distinct(/\beffort\s*:\s*['"`]?(\w{2,12})['"`]?/g)
    .map(e => normEffort(e))
    .filter((e): e is string => e !== undefined)
  const hint: WfHint = { at: now }
  if (models.length === 1) hint.model = models[0]
  if (new Set(efforts).size === 1) hint.effort = efforts[0]

  return hint
}

/** The latest Workflow call's hint, while it may still be running. */
const recentWf = (now: number): WfHint | undefined => (lastWf && now - lastWf.at < WF_HINT_MS ? lastWf : undefined)

/** A worker as it is once a model (and effort) is learned: from a surer source only; null when nothing changes. */
function withModel(w: Worker, l: Learned): Worker | null {
  const rank = MODEL_RANK[l.from] ?? 0
  const had = MODEL_RANK[w.modelFrom ?? 'guess'] ?? 0
  const split = l.model ? splitEffort(l.model) : undefined
  const model = split?.model || undefined
  const effort = normEffort(l.effort) ?? split?.effort
  const next: Worker = { ...w }
  let changed = false
  if (model && model !== w.model && (rank >= had || !w.model)) {
    next.model = model
    next.modelFrom = l.from
    delete next.guess
    changed = true
  }
  if (effort && effort !== w.effort && (rank >= had || !w.effort)) {
    next.effort = effort
    changed = true
  }

  return changed ? next : null
}

/** Learns what a loop runs on: patched at once when it is seated, kept for its seat otherwise. */
function learnModel($: $, id: string, l: Omit<Learned, 'at'>): void {
  if (!l.model && !l.effort) return
  const was = learned.get(id)
  const rank = MODEL_RANK[l.from] ?? 0
  if (!was || rank >= (MODEL_RANK[was.from] ?? 0)) learned.set(id, { model: l.model ?? was?.model, effort: l.effort ?? was?.effort, from: l.from, at: Date.now() })
  if (learned.size > 300) for (const [k, v] of learned) if (Date.now() - v.at > GONE_MS) learned.delete(k)
  changeWorkers($, list => {
    const at = list.findIndex(w => w.id === id)
    if (at < 0) return list
    const next = withModel(list[at] as Worker, { ...l, at: 0 })
    if (!next) return list
    const out = list.slice()
    out[at] = next

    return out
  })
}

/** The guess for a worker whose model is not known yet: its parent's model (the boss's, else its guess). */
function guessOf(list: readonly Worker[], parentId: string | undefined): string | undefined {
  const p = list.find(w => w.id === (parentId ?? 'boss'))

  return p?.model || p?.guess
}

/** Reads the codex config files a run may use (no process is ever started): the default and a profile's. */
async function loadCodexCfg($: $, profile = ''): Promise<void> {
  if (codexCfg.has(profile)) return
  codexCfg.set(profile, {})
  try {
    const home = (await $.env.get('USERPROFILE')) ?? (await $.env.get('HOME'))
    if (!home) return
    const file = profile === '' ? 'config.toml' : `${profile}.config.toml`
    const text = String(await $.fs.read(`${home}/.codex/${file}`))
    codexCfg.set(profile, readCodexConfig(text))
  } catch {
    // no file: the defaults stand
  }
}

/** Whether a worker runs workers of its own in the office, agents or outside CLIs (its title is then 'Yedek Patron'). */
const isParent = (list: readonly Worker[], id: string): boolean =>
  id !== 'boss' && list.some(x => x.parentId === id && x.id !== id && x.endedAt === undefined && x.activity !== 'leaving')

// the title of a worker nothing tells about yet: the first telling work replaces it at once
const NO_TITLE = 'Asistan'

/** A worker's title brought up to date with what it does, held steady (twice in a row), and its numbered name. */
function retitle(w: Worker, list: readonly Worker[], force = false): Worker {
  if (w.id === 'boss') return w
  const cand = titleFor({ ...w, type: w.agentType }, isParent(list, w.id))
  // nothing telling (thinking, a hand-off): the title stays as it is
  if (cand === NO_TITLE && w.title && !force) return w
  const s = force || w.title === NO_TITLE ? { title: cand } : settleTitle(w.title, w.titleNext, cand)
  const out: Worker = { ...w, title: s.title }
  if (s.next) out.titleNext = s.next
  else delete out.titleNext
  if (s.title !== w.title || !w.title) out.name = numberedName(s.title, list, w.id)

  return out
}

// —— the chat, and Claude's own window ——
let chat: string | undefined

async function chatOf($: $): Promise<string> {
  // read every time: a /clear goes on under a new id in the same process
  try {
    chat = await $.session.id()
  } catch {
    chat ??= 'chat'
  }

  return chat
}

/** The window Claude's own context bar divides by, kept where the gauge reads it (it can differ from the model's). */
async function setClaudeWindow($: $, raw: number | undefined): Promise<void> {
  const win = typeof raw === 'number' && Number.isFinite(raw) && raw > 0 ? raw : undefined
  await update($, usageA, u => (u.ctxClaudeWindow === win ? u : { ...u, ctxClaudeWindow: win }))
}

let claudeWindowAt: number | undefined
const CLAUDE_WINDOW_MS = 60_000
/** Reads it at most once a minute, as the context is measured: a local estimate, no tokens. */
async function readClaudeWindow($: $): Promise<void> {
  const now = await $.clock.now()
  if (claudeWindowAt !== undefined && now - claudeWindowAt < CLAUDE_WINDOW_MS) return
  claudeWindowAt = now
  const usage = await $.session.usage({ breakdown: 'summary' })
  await setClaudeWindow($, usage.context.breakdown?.rawMaxTokens)
}

// —— the app's theme, read from its own settings file (no process is ever started) ——
let themeFile: { path: string; mtimeMs: number; mode?: string } | undefined
let themePath: string | null | undefined
// the system's own light/dark (asked of the registry, seldom: only while the app follows the system)
let sysTheme: { at: number; mode: 'light' | 'dark' } | undefined
const SYS_THEME_MS = 60_000
// the answer is every chat's: one of them asks Windows, the others read it from a small file (a process start holds the chat)
const SYS_THEME_SHARE_MS = 10 * 60_000
let sysThemeAsk: Promise<'light' | 'dark'> | undefined

/** The desktop app's config.json: %APPDATA%\Claude, else the packaged app's %LOCALAPPDATA%\Claude-Data\<id>, else macOS. */
async function themeFileOf($: $): Promise<string | null> {
  if (themePath !== undefined && themePath !== null) return themePath
  const slash = (x: string) => x.replace(/\\/g, '/').replace(/\/$/, '')
  const found: string[] = []
  const appData = await $.env.get('APPDATA').catch(() => undefined)
  if (appData) found.push(`${slash(appData)}/Claude/config.json`)
  const local = await $.env.get('LOCALAPPDATA').catch(() => undefined)
  if (local) {
    const root = `${slash(local)}/Claude-Data`
    for (const e of (await $.fs.list(root).catch(() => [])) ?? []) if (e.kind === 'dir') found.push(`${root}/${e.name}/config.json`)
  }
  const home = await $.env.get('HOME').catch(() => undefined)
  if (home) found.push(`${slash(home)}/Library/Application Support/Claude/config.json`)
  // the newest one written is the app in use
  let best: { path: string; mtimeMs: number } | undefined
  for (const path of found) {
    const st = await $.fs.stat(path).catch(() => undefined)
    if (st && st.kind === 'file' && (!best || st.mtimeMs > best.mtimeMs)) best = { path, mtimeMs: st.mtimeMs }
  }
  themePath = best?.path ?? null

  return themePath
}

/** Windows' "apps use light theme" (one `reg query` in ten minutes for all the chats together); dark when it cannot be read. */
function systemTheme($: $, now: number): Promise<'light' | 'dark'> {
  if (sysTheme && now - sysTheme.at < SYS_THEME_MS) return Promise.resolve(sysTheme.mode)
  // (asked twice at a start: one answer serves both)
  sysThemeAsk ??= askSystemTheme($, now).finally(() => {
    sysThemeAsk = undefined
  })

  return sysThemeAsk
}

async function askSystemTheme($: $, now: number): Promise<'light' | 'dark'> {
  let mode: 'light' | 'dark' = sysTheme?.mode ?? 'dark'
  const dir = await claudeDir($).catch(() => undefined)
  const file = dir ? `${dir}/plugins/data/piksel-ofis/tema.json` : undefined
  if (file) {
    try {
      const v = JSON.parse(String(await $.fs.read(file))) as { at?: unknown; mode?: unknown } | null
      if (typeof v?.at === 'number' && Math.abs(now - v.at) < SYS_THEME_SHARE_MS && (v.mode === 'light' || v.mode === 'dark')) {
        sysTheme = { at: now, mode: v.mode }

        return v.mode
      }
    } catch {
      // no file yet, or half written: asked below
    }
  }
  try {
    const r = await $.process.run(['reg', 'query', 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Themes\\Personalize', '/v', 'AppsUseLightTheme'], {
      timeoutMs: 5000,
    })
    if (r.exitCode === 0) mode = themeOfReg(r.stdout) ?? mode
    if (file) await $.fs.write(file, JSON.stringify({ at: now, mode })).catch(() => undefined)
  } catch {
    // not Windows, or no reg: what it was
  }
  sysTheme = { at: now, mode }

  return mode
}

/** kota-bandi's forecast of the limits, when it runs (see logic.ts `bandRate`): the office's pace follows it. */
async function syncBandPace($: $): Promise<void> {
  const text = await readSharedFile($, FORECAST_FILE).catch(() => undefined)
  setBandPace(text ? bandPaceOf(text) : undefined)
}

async function syncTheme($: $): Promise<void> {
  try {
    const path = await themeFileOf($)
    if (!path) return
    const st = await $.fs.stat(path).catch(() => undefined)
    if (!st) {
      // the app moved its file: looked for afresh next time
      themePath = undefined
      return
    }
    if (themeFile?.path !== path || themeFile.mtimeMs !== st.mtimeMs) {
      themeFile = { path, mtimeMs: st.mtimeMs, mode: (JSON.parse(String(await $.fs.read(path))) as { userThemeMode?: string }).userThemeMode }
    }
    const next = themeFile.mode === 'light' ? 'light' : themeFile.mode === 'dark' ? 'dark' : await systemTheme($, await $.clock.now())
    if (next !== (await read($, themeA))) await update($, themeA, () => next)
  } catch {
    // unknown: dark
  }
}

// —— the limits' pace, shared across chats ——
// The limits are the account's: every chat adds its readings to one list per limit
// (`lim`), so the pace counts what all of them spend.
const LIM_KEY = 'lim'
type LimStore = Record<string, { reset?: string; s: Sample[] }>

// —— the cost panel: scripts/maliyet-tara.mjs (incremental, a child process, never the main loop) and Kadran's maliyet.json ——
// a scan reads every chat's log (seconds of a core, ~190 MB): only while the Meters tab is in view, this seldom, and
// one chat's answer serves the others through a small file
const COST_EVERY_MS = 10 * MIN
const COST_FILE = 'maliyet-sonuc.json'
// the scan limits itself (its own time budget, a heap ceiling); the outer limit is only for one that hangs
const COST_SCAN_BUDGET_MS = 150_000
const COST_SCAN_MS = 240_000
let costBusy = false
let costAt = 0

/** Claude Code's configuration folder (where the chats' logs are): CLAUDE_CONFIG_DIR, else ~/.claude. */
async function claudeDir($: $): Promise<string | undefined> {
  const given = await $.env.get('CLAUDE_CONFIG_DIR').catch(() => undefined)
  const home = (await $.env.get('USERPROFILE').catch(() => undefined)) ?? (await $.env.get('HOME').catch(() => undefined))
  const dir = given ?? (home ? `${home}/.claude` : undefined)

  return dir?.replace(/\\/g, '/').replace(/\/$/, '')
}

/** Kadran's maliyet.json (beside its ajanlar.json, else in its data folder); read only. */
async function readKadranCost($: $): Promise<KadranCost | undefined> {
  const dirs: string[] = []
  if (cvFile) dirs.push(cvFile.slice(0, cvFile.lastIndexOf('/')))
  const base = await $.env.get('LOCALAPPDATA').catch(() => undefined)
  const given = await $.env.get('KADRAN_DIZINI').catch(() => undefined)
  if (given) dirs.push(given.replace(/\\/g, '/'))
  if (base) dirs.push(`${base.replace(/\\/g, '/').replace(/\/$/, '')}/Kadran`, `${base.replace(/\\/g, '/').replace(/\/$/, '')}/Cetvel`)
  for (const d of dirs) {
    const text = await $.fs.read(`${d}/maliyet.json`).catch(() => undefined)
    if (typeof text === 'string') {
      const k = parseKadranCost(text)
      if (k) return k
    }
  }

  return undefined
}

/**
 * Refreshes the cost panel: Kadran's file first (today and the month), then the scanner (the week, this chat, and
 * today and the month when Kadran has none). One scan at a time, seldom; a missing node or a failed scan leaves
 * what Kadran gave and says so ("failed").
 */
export async function syncCosts($: $, force = false): Promise<void> {
  if (costBusy) return
  const now = await $.clock.now()
  // the clock may have been set back: a look from the future does not hold the next one off
  if (!force && costAt > 0 && now >= costAt && now - costAt < COST_EVERY_MS) return
  costBusy = true
  costAt = now
  try {
    const kadran = await readKadranCost($)
    const dir = await claudeDir($)
    const sid = await chatOf($)
    const usage = await read($, usageA)
    const weekResetsAt = usage.limits.find(l => l.kind === 'seven_day')?.resetsAt
    const b = boundsOf(now, weekResetsAt)
    const file = dir && `${dir}/plugins/data/piksel-ofis/${COST_FILE}`
    let scan: ReturnType<typeof parseScan>
    let failed = false
    // another chat's scan of a moment ago, over the same day, week and month, that knows this chat too
    if (file && !force) scan = sharedScan(String(await $.fs.read(file).catch(() => '')), b, sid, now, COST_EVERY_MS)
    if (scan) costAt = Math.min(now, scan.at)
    else if (dir) {
      await update($, costsA, c => ({ ...c, scanning: true }))
      try {
        const r = await $.process.run(
          [
            'node',
            '--max-old-space-size=768',
            `${$.plugin.root.replace(/\\/g, '/')}/scripts/maliyet-tara.mjs`,
            '--max-ms',
            String(COST_SCAN_BUDGET_MS),
            '--root',
            `${dir}/projects`,
            '--cache',
            `${dir}/plugins/data/piksel-ofis/maliyet-onbellek.json`,
            '--day',
            String(b.day),
            '--week',
            String(b.week),
            '--month',
            String(b.month),
            '--session',
            sid,
          ],
          { timeoutMs: COST_SCAN_MS },
        )
        scan = r.exitCode === 0 ? parseScan(r.stdout) : undefined
        failed = scan === undefined
        if (scan && file) await $.fs.write(file, r.stdout).catch(() => undefined)
      } catch {
        failed = true
      }
    } else failed = true
    const costs: Costs = {
      ...combine({ scan, kadran, engineUsd: usage.usd, now: await $.clock.now(), ...(weekResetsAt ? { weekResetsAt } : {}) }),
      ...(failed ? { failed: true } : {}),
    }
    await update($, costsA, () => costs)
  } catch {
    await update($, costsA, c => ({ ...c, scanning: false, failed: true })).catch(() => undefined)
  } finally {
    costBusy = false
  }
}

/** 1: the reading is of a later window than the kept one, 0: of the same (within 10 minutes), -1: of an earlier one. */
function resetDrift(kept: string | undefined, next: string | undefined): -1 | 0 | 1 {
  if (kept === next) return 0
  const [a, b] = [Date.parse(kept ?? ''), Date.parse(next ?? '')]
  if (!Number.isFinite(b)) return Number.isFinite(a) ? -1 : 1
  if (!Number.isFinite(a)) return 1

  return Math.abs(b - a) <= 10 * MIN ? 0 : b > a ? 1 : -1
}

/** Adds this reading of each limit to the shared list; returns every limit's list. */
async function syncSamples($: $, limits: ReadonlyArray<{ kind: string; pct: number; resetsAt?: string }>, now: number): Promise<Record<string, Sample[]>> {
  let all: LimStore = {}
  // (every open chat writes this list: a write that another chat's overtook is worked out again on what that one left)
  for (let tries = 0; tries < 4; tries++) {
    let version: number | undefined
    try {
      const held = await $.store.get(LIM_KEY, { isVersioned: true })
      all = { ...((held.value as LimStore | undefined) ?? {}) }
      version = held.version
    } catch {
      all = {}
    }
    let changed = false
    for (const l of limits) {
      const had = all[l.kind]
      const ileri = had ? resetDrift(had.reset, l.resetsAt) : 1
      // a chat that has not heard yet (the last window's reset, or less than already read in this one) adds nothing:
      // chats would write each other's figures back and forth
      if (ileri < 0 || (had && ileri === 0 && l.pct < (had.s.at(-1)?.[1] ?? 0))) continue
      const before = ileri > 0 ? [] : (had as LimStore[string]).s
      const s = withSample(before, now, l.pct)
      // (by its last reading: a full list keeps its length)
      if (ileri > 0 || s.at(-1)?.[0] !== before.at(-1)?.[0]) {
        all[l.kind] = { reset: l.resetsAt, s }
        changed = true
      }
    }
    // (a store that could not be read is not written over)
    if (!changed || version === undefined) break
    const done = await $.store.set(LIM_KEY, all, { ifVersion: version }).catch(() => undefined)
    if (done === undefined || done.isSet) break
  }

  return Object.fromEntries(Object.entries(all).map(([k, v]) => [k, v.s]))
}

/** The context % trail the sparkline draws: a new point only when it moved. */
function withHistory(list: readonly number[] | undefined, pct: number): number[] {
  const all = list ?? []
  const last = all[all.length - 1]

  return last !== undefined && Math.abs(last - pct) < 0.5 ? all.slice() : [...all, Math.round(pct * 10) / 10].slice(-60)
}

/** An outside worker's name in the feed: its model, else its platform (an agy run names no model). */
function extName(w: Pick<Worker, 'model' | 'via'>): string {
  if (!w.model && w.via === 'agy') return 'Antigravity'

  return modelLabel(w.model, w.via)
}

const strOf = (v: unknown): string | undefined => (typeof v === 'string' && v ? v : undefined)

/** A call's facts for its activity: what it reads, runs or says, used there and then and never kept. */
function toolFacts(tool: string, input: Record<string, unknown>, external: boolean): ToolFacts {
  const isShell = tool === 'Bash' || tool === 'PowerShell'
  const f: ToolFacts = { tool, phase: 'call' }
  const file = strOf(input.file_path) ?? strOf(input.notebook_path) ?? strOf(input.path)
  if (file) f.file = file
  if (isShell) {
    const cmd = strOf(input.command)
    if (cmd) f.cmd = cmd
    if (input.run_in_background === true) f.bg = true
  }
  const skill = strOf(input.skill)
  if (skill) f.skill = skill
  const text =
    tool === 'Grep'
      ? strOf(input.pattern)
      : [input.description, input.summary, input.prompt, input.message]
          .filter((v): v is string => typeof v === 'string')
          .join(' ')
          .slice(0, 2000)
  if (text) f.text = text
  const type = strOf(input.subagent_type)
  if (type) f.agentType = type
  if (Array.isArray(input.findings)) f.findings = input.findings.length
  if (external) f.external = true

  return f
}

function workerId(agentId: string | undefined): string {
  return agentId ?? 'boss'
}

function schedule($: $): void {
  // anything that changes the office is a sign of life: the background goes back to its own pace (see `gate`)
  void $.clock
    .now()
    .then(at => touch($, at))
    .catch(() => undefined)
  if (flushTimer) return
  flushTimer = $.clock.after(FLUSH_MS, () => {
    flushTimer = null
    void flush($)
  })
}

// writes go one after another: two at once could land out of order (an end before the start it ends)
let flushing: Promise<void> = Promise.resolve()
let lostWrites = 0

function flush($: $): Promise<void> {
  flushing = flushing.then(() => flushOnce($)).catch(() => undefined)

  return flushing
}

/** Masa o anki işi izler, titremeden (masa.ts). */
function masali(w: Worker, now: number): Worker {
  if (w.id === 'boss') return w
  const masa = masaIlerlet(w, now)

  return masa === w.masa ? w : { ...w, masa }
}

async function flushOnce($: $): Promise<void> {
  let changes = pendingWorkers
  let afters = pendingAfter
  pendingWorkers = []
  pendingAfter = []
  try {
    const now = await $.clock.now()
    if (changes.length > 0) {
      let isNews = false
      let gercek = false
      await update($, workersA, list => {
        const out = changes.reduce((acc, fn) => {
          try {
            return fn(acc, now)
          } catch (err) {
            // one change that cannot be made does not take the others with it
            note($, 'masa değişikliği', err)

            return acc
          }
        }, list)
        const settled = handBack(list, out, now).map(w => masali(settleDesk(w, now), now))
        isNews = newsMark(list, now) !== newsMark(settled, now)
        gercek = gercekVar(settled, now)

        return settled
      })
      if (isNews) setNews(now)
      // gerçek iş geldi: gösteri burada biter; panel kapalıyken gelip giden iş de onu geri getirmez
      if (gercek && (await read($, gosteriA))) await update($, gosteriA, () => null)
      changes = []
      for (const fn of afters) fn()
      afters = []
    }
    lostWrites = 0
  } catch (err) {
    // what was not written is tried once more, ahead of what came since; a second failure lets it go, said in the log
    lostWrites++
    if (lostWrites === 1) {
      pendingWorkers = [...changes, ...pendingWorkers]
      pendingAfter = [...afters, ...pendingAfter]
      schedule($)
    } else {
      lostWrites = 0
      note($, 'yazim', err)
    }
  }
  if (answered) await noteDone($).catch(() => undefined)
}

// what went wrong is said once per place in the debug log, never in the office
const noted = new Set<string>()
function note($: $, where: string, err: unknown): void {
  if (noted.has(where)) return
  noted.add(where)
  $.ui.log(`${where}: ${err instanceof Error ? err.message.slice(0, 160) : 'hata'}`)
}

/**
 * A desk as its open calls say it: one that waits for you shows it for as long as it does (whatever else its other
 * calls do meanwhile), and goes back to the call it is at once you answered. The last word on every write.
 */
function settleDesk(w: Worker, at: number): Worker {
  const duty = w.duty ?? 'general'
  if (w.endedAt !== undefined || w.activity === 'leaving') {
    if (w.wait === undefined && w.open === undefined && w.runAt === undefined && w.duty) return w
    const { wait: _w, open: _o, runAt: _r, ...rest } = w

    return { ...rest, duty }
  }
  const asks = asksOf(w.id)
  const top = asks[0]
  const call = newestCall(w.id)
  let act = w.act
  for (const [loop, wanted] of [
    ['izin-bekle', asks.find(a => a.kind !== 'soru')],
    ['soru-bekle', asks.find(a => a.kind === 'soru')],
  ] as const) {
    const has = act?.loops?.some(l => l.id === loop) ?? false
    if (wanted && !has) act = applyLoop(act, { id: loop, at: wanted.at }, at)
    else if (!wanted && has) act = clearLoops(act, [loop], at, false).state
  }
  if (!asks.some(a => a.kind !== 'soru') && takeApproved(w.id)) act = pushEvWithRules(act, 'izin-onay', at, { bypassCooldown: true })
  let next: Worker = w
  if (top) {
    if (w.activity !== 'waiting' || w.wait?.kind !== top.kind || w.wait.at !== top.at) next = { ...w, ...waitView(w.id, top) }
  } else if (w.activity === 'waiting') {
    // answered: back to the call that went on, else to its own thoughts
    next = { ...w, ...(call ? workView(call) : { activity: w.id === 'boss' && !turnActive ? 'idle' : 'thinking', think: 'general', since: at, bubble: '' }) }
  }
  if (!top && (next.fault === 'izin-bekle' || next.fault === 'soru-bekle')) {
    const { fault: _f, ...rest } = next
    next = rest
  }
  const wait = top ? next.wait : next.activity === 'delegating' && (next.wait?.kind === 'yardimci' || next.wait?.kind === 'arka-plan') ? next.wait : undefined
  const n = openCount(w.id)
  const many = n > 1 ? n : undefined
  const runAt = call?.runAt
  if (next === w && act === w.act && wait === w.wait && many === w.open && runAt === w.runAt && w.duty) return w
  const { wait: _w, open: _o, runAt: _r, ...rest } = next

  return { ...rest, duty, ...(act ? { act } : {}), ...(wait ? { wait } : {}), ...(many ? { open: many } : {}), ...(runAt !== undefined ? { runAt } : {}) }
}

// —— "the job is over": once, when the boss's turn ended with an answer and nobody is at work any more ——
const DONE_QUIET_MS = 3000
/** the boss's last turn ended with an answer, and the end of the job is not written yet */
let answered = false
let doneTimer: { cancel: () => void } | undefined

async function noteDone($: $): Promise<void> {
  const [turn, list] = await Promise.all([read($, turnA), read($, workersA)])
  if (!answered || turn.active || list.some(w => w.id !== 'boss' && w.endedAt === undefined && w.activity !== 'leaving')) return
  const now = await $.clock.now()
  // a helper that just finished may still wake the boss for one more turn
  const quiet = now - list.reduce((m, w) => Math.max(m, w.id === 'boss' ? 0 : (w.endedAt ?? 0)), 0)
  if (quiet < DONE_QUIET_MS) {
    doneTimer?.cancel()
    doneTimer = $.clock.after(DONE_QUIET_MS - quiet, () => void noteDone($).catch(() => undefined))
    return
  }
  answered = false
  await update($, turnA, t => (t.active || t.doneAt !== undefined ? t : { ...t, doneAt: now }))
}

/** A worker whose job ended in this change hands its work back: its parent passes the baton (2 s, then its own activity). */
function handBack(before: readonly Worker[], after: Worker[], now: number): Worker[] {
  const was = new Map(before.map(w => [w.id, w]))
  const parents = new Set<string>()
  for (const w of after) {
    if (w.id === 'boss' || w.endedAt === undefined || was.get(w.id)?.endedAt !== undefined) continue
    parents.add(parentOf(after, w))
  }
  if (parents.size === 0) return after

  return after.map(w =>
    parents.has(w.id) && w.endedAt === undefined && w.activity !== 'leaving' ? { ...w, act: withEv(w.act ?? { at: now, seen: now }, 'handoff-baton', now) } : w,
  )
}

/**
 * What the pane should not keep for later: who is here, who waits for you, who is stuck or done, and a lock on the
 * whole office. The drawing hurries when this changes; a desk going from one call to the next is not news.
 */
function newsMark(list: readonly Worker[], now: number): string {
  const desks = list.map(w => {
    const d = durumOf(w, now)

    // (one who sets off for the door is news too: the walk is drawn as it begins, not half way)
    return `${w.id}:${w.activity === 'leaving' ? 'gidiyor' : d === 'calisiyor' || d === 'bosta' ? '' : d}`
  })

  return `${desks.join(' ')}|${kilitOf(list, now)?.neden ?? ''}`
}

function changeWorkers($: $, fn: WorkerChange, written?: () => void): void {
  pendingWorkers.push(fn)
  if (written) pendingAfter.push(written)
  schedule($)
}

/** The book of open calls changed: the desks are drawn from it again (see `settleDesk`). */
function settle($: $): void {
  changeWorkers($, list => list)
}

function patch($: $, id: string, fn: (w: Worker, now: number) => Partial<Worker> | null): void {
  changeWorkers($, (list, now) => {
    const at = list.findIndex(w => w.id === id)
    if (at < 0) return list
    const was = list[at] as Worker
    const p = fn(was, now)
    if (!p) return list
    const next = list.slice()
    next[at] = { ...was, ...p }

    return next
  })
}

/** Ends a worker's job: done or failed, from now on idle at its desk until it leaves. */
function ended(w: Worker, now: number, isFailed: boolean, extra: Partial<Worker> = {}): Worker {
  return {
    ...w,
    activity: isFailed ? 'failed' : 'done',
    since: now,
    endedAt: now,
    idleSince: now,
    bubble: isFailed ? pick(QUIPS.fail, w.id) : pick(QUIPS.done, w.id),
    // its activity ends with it: a confetti, or a spark (the one-off stays to play)
    act: endAct(w.act, isFailed, now),
    ...extra,
  }
}

/** A worker whose job had ended is at work again: its end, and the stop or fault that ended it, are gone (a later end is its own). */
function atWorkAgain(w: Worker): Worker {
  const { stopped: _stopped, fault: _fault, ...rest } = w

  return { ...rest, endedAt: undefined, idleSince: undefined }
}

/** Ends a worker's job as stopped: not a failure (no red, no sparks), it rests a moment and walks out. */
function stoppedEnd(w: Worker, now: number, bubble = 'Durduruldu', fault: FaultCode = 'iptal', playIptal = false): Worker {
  const c1 = clearLoops(w.act, 'api', now, false).state
  const c2 = clearLoops(c1, 'tool', now, false).state
  const clean = endAct(c2, false, now, true)
  const act = playIptal ? pushEvWithRules(clean, 'iptal', now, { exempt: true, bypassCooldown: true }) : clean

  return { ...w, activity: 'idle', since: now, endedAt: now, idleSince: now, stopped: 1, bubble, fault, act }
}

/** The workers a task id names (an agent, a named teammate, an outside worker's shell task, a workflow run) and those they started. */
function namedBy(list: readonly Worker[], taskId: string): Set<string> {
  const runId = wfRuns.get(taskId)
  const hit = new Set<string>()
  for (const w of list) {
    if (w.id === 'boss') continue
    if (w.id === taskId || w.taskId === taskId || (runId !== undefined && w.runId === runId) || (w.addr ?? []).includes(taskId)) hit.add(w.id)
  }
  for (let grew = hit.size > 0; grew;) {
    grew = false
    for (const w of list) {
      if (!hit.has(w.id) && w.id !== 'boss' && w.parentId !== undefined && hit.has(w.parentId)) {
        hit.add(w.id)
        grew = true
      }
    }
  }

  return hit
}

/** Stops every worker of a task (TaskStop): at once, neutral, then out the door. */
function stopTask($: $, taskId: string): void {
  changeWorkers($, (list, now) => {
    const hit = namedBy(list, taskId)
    if (hit.size === 0) return list

    return list.map(w => {
      if (!hit.has(w.id) || w.endedAt !== undefined || w.activity === 'leaving') return w
      // a stopped outside run Cetvel still lists as at work does not sit down again
      holdCv(w, now)

      return stoppedEnd(w, now)
    })
  })
}

/** A run starts over (a resume of the same run): the agents of its last attempt (those seated before the call) hand over. */
function stopRun($: $, runId: string, before: ReadonlySet<string>): void {
  const isOld = (w: Worker) => w.runId === runId && before.has(w.id) && w.endedAt === undefined && w.activity !== 'leaving'
  changeWorkers($, (list, now) => {
    if (!list.some(isOld)) return list

    return list.map(w => {
      if (!isOld(w)) return w

      return stoppedEnd(w, now, 'Yeni koşuya devrediyorum')
    })
  })
}

/** Who reports to whom: the worker's parent when it is still in the office, else the boss. */
function parentOf(list: readonly Worker[], w: Worker): string {
  const p = w.parentId

  return p && list.some(x => x.id === p) ? p : 'boss'
}

/** A newcomer's place in desk order (the layout packs by hire time; `seat` only keeps the stored shape). */
function packIndex(list: readonly Worker[]): number {
  return list.filter(w => w.id !== 'boss' && w.activity !== 'leaving').length
}

function newBoss(now: number, name: string): Worker {
  return {
    id: 'boss',
    n: -1,
    name,
    role: 'Patron',
    task: '',
    color: '#D97757',
    seat: -1,
    activity: 'idle',
    bubble: pick(QUIPS.idle, String(now)),
    detail: '',
    tools: 0,
    tokensOut: 0,
    since: now,
    joinedAt: now,
  }
}

// Hire order outlives a departure; after a reload the seated team carries it.
let hireSeq = 0

function nextHire(list: readonly Worker[]): number {
  const index = Math.max(hireSeq, ...list.map(w => w.n + 1))
  hireSeq = index + 1

  return index
}

type HireInfo = {
  id: string
  type: string
  task: string
  isFork?: boolean
  isWorkflow?: boolean
  name?: string
  model?: string
  effort?: string
  /** where the model came from (MODEL_RANK) */
  from?: string
  /** a family to look like until the model is known */
  guess?: string
  parentId?: string
  addr?: Array<string | undefined>
  /** a workflow agent's run and its place in it */
  runId?: string
  wfIndex?: number
}

/** The background task of a workflow run, when the Workflow call's result named it. */
function taskOfRun(runId: string | undefined): string | undefined {
  if (!runId) return undefined
  for (const [task, run] of wfRuns) if (run === runId) return task

  return undefined
}

/** The run fields a hire writes on its worker. */
function runFields(info: HireInfo): Partial<Worker> {
  if (!info.runId) return {}
  const out: Partial<Worker> = { runId: info.runId }
  if (info.wfIndex !== undefined) out.wfIndex = info.wfIndex
  const task = taskOfRun(info.runId)
  if (task) out.taskId = task

  return out
}

/** The worker an earlier attempt of the same run seated for the same agent() call (a resume, a hand-off). */
const twinOf = (list: readonly Worker[], info: HireInfo): Worker | undefined =>
  info.runId && info.wfIndex !== undefined
    ? list.find(w => w.id !== info.id && w.runId === info.runId && w.wfIndex === info.wfIndex && w.activity !== 'leaving')
    : undefined

const addrOf = (list: ReadonlyArray<string | undefined>): string[] => [...new Set(list.filter((a): a is string => typeof a === 'string' && a !== ''))]

/**
 * The one who gave a job calls it out: an agent that hires its own is a deputy boss from now on. A deputy's
 * new title also reaches the order its own boss still calls out (three levels deep: no stale name).
 */
function deputize(before: readonly Worker[], all: readonly Worker[], parentId: string, hiredName: string, task: string | undefined, now: number): Worker[] {
  const out = all.map(w =>
    w.id === parentId
      ? retitle({ ...w, activity: 'delegating' as const, since: now, bubble: `${hiredName}, ${clip(task || 'şu işe bak', 28)}!`, detail: task ?? '' }, all, true)
      : w,
  )
  const was = before.find(w => w.id === parentId)
  const titled = out.find(w => w.id === parentId)
  if (!was || !titled || !was.name || was.name === titled.name) return out
  const up = parentOf(before, was)

  return out.map(w => (w.id === up && w.bubble.startsWith(`${was.name}, `) ? { ...w, bubble: `${titled.name}${w.bubble.slice(was.name.length)}` } : w))
}

/** Seats a new employee; the one who hired them points them to their desk. */
function hire($: $, info: HireInfo): void {
  changeWorkers($, (list, now) => {
    const had = list.findIndex(w => w.id === info.id)
    // already seated (by its first tool call, before this spawn landed): the spawn's model, task,
    // type, name and parent fill in what the early seat could not know
    if (had >= 0) {
      const w = list[had] as Worker
      let next: Worker = withModel(w, { model: info.model, effort: info.effort, from: info.from ?? 'spawn', at: now }) ?? w
      let changed = next !== w
      const tasked = w.task === PRESEATED && Boolean(info.task)
      if (tasked) {
        const parentId = info.parentId && info.parentId !== w.id && list.some(x => x.id === info.parentId) ? info.parentId : w.parentId
        next = {
          ...next,
          task: clip(info.task, 120),
          agentType: info.isFork ? 'fork' : info.type,
          role: roleFor(info.type, info.isFork, info.isWorkflow),
          duty: w.duty ?? dutyFor({ type: info.type, task: info.task }),
          ...(parentId ? { parentId } : {}),
        }
        if (!w.act?.id) {
          const act = hireAct(info.task, info.type, false, w.id, now)
          if (act) next.act = act
        }
        changed = true
      }
      const addr = addrOf([...(w.addr ?? []), ...(info.addr ?? [])])
      if (addr.length !== (w.addr ?? []).length) {
        next = { ...next, addr }
        changed = true
      }
      const run = runFields(info)
      if (run.runId && (next.runId !== run.runId || next.wfIndex !== run.wfIndex || (run.taskId && next.taskId !== run.taskId))) {
        next = { ...next, ...run }
        changed = true
      }
      // the same agent() call of an earlier attempt sits elsewhere: it walks out, this desk is the one
      const twin = twinOf(list, info)
      if (twin) {
        gone.set(twin.id, now)
        list = list.map(x => (x.id === twin.id ? { ...(x.endedAt === undefined ? stoppedEnd(x, now, '') : x), activity: 'leaving' as const, since: now, bubble: '' } : x))
        changed = true
      }
      if (!changed) return list
      if (next.model) {
        delete next.guess
        seenModel.set(info.id, `${next.model}|${next.effort ?? ''}`)
      } else if (!next.guess) {
        const guess = info.guess ?? guessOf(list, next.parentId)
        if (guess) next.guess = guess
      }
      const out = list.slice()
      const seated = retitle(next, list, true)
      out[had] = seated
      if (!tasked) return out
      // its job is known only now: the one who gave it calls it out (a deputy when that is an agent)
      const from = parentOf(out, seated)

      return deputize(list, out, from, seated.name, info.task, now)
    }
    gone.delete(info.id)
    // the same agent() call of an earlier attempt of this run (a resume): the new one takes its desk,
    // its number and its place in the order, so the run is shown once
    const twin = twinOf(list, info)
    if (twin) {
      gone.set(twin.id, now)
      list = list.filter(w => w.id !== twin.id)
    }
    const index = twin ? twin.n : nextHire(list)
    const parentId = info.parentId && list.some(w => w.id === info.parentId) ? info.parentId : 'boss'
    let worker: Worker = {
      id: info.id,
      n: index,
      name: '',
      role: roleFor(info.type, info.isFork, info.isWorkflow),
      task: clip(info.task || 'Görev', 120),
      color: TEAM_COLORS[index % TEAM_COLORS.length] as string,
      seat: packIndex(list),
      activity: 'thinking',
      think: 'general',
      bubble: '',
      detail: '',
      tools: 0,
      tokensOut: 0,
      since: now + ARRIVE_MS,
      joinedAt: now,
      kind: 'agent',
      parentId,
      duty: dutyFor({ type: info.type, task: info.task, writes: 0 }),
      writes: 0,
      agentType: info.isFork ? 'fork' : info.type,
      ...runFields(info),
    }
    if (twin) {
      worker.color = twin.color
      worker.seat = twin.seat
      worker.joinedAt = twin.joinedAt
      worker.since = now
    }
    // what its job looks like from the start (an Explore agent maps, a "draw the logo" one paints)
    const act = hireAct(info.task, info.type, false, info.id, now)
    if (act) worker.act = act
    // what it runs on: the spawn's own, else what was learned before it sat down; a guess for its look meanwhile
    for (const l of [info.model || info.effort ? { model: info.model, effort: info.effort, from: info.from ?? 'spawn', at: now } : undefined, learned.get(info.id)]) {
      if (l) worker = withModel(worker, l) ?? worker
    }
    if (!worker.model) {
      const guess = info.guess ?? guessOf(list, parentId)
      if (guess) worker.guess = guess
    }
    worker = retitle(worker, list, true)
    const addr = addrOf(info.addr ?? [])
    if (addr.length > 0) worker.addr = addr
    if (worker.model) seenModel.set(info.id, `${worker.model}|${worker.effort ?? ''}`)
    const all = list.concat(worker)

    return deputize(list, all, parentId, worker.name, info.task, now)
  })
}

/** Seats an outside worker (codex, gemini, agy run from the shell) for the call that started it. */
function hireExternal($: $, info: { id: string; parentId: string; ext: NonNullable<ReturnType<typeof readExternal>>; description: string }): void {
  const ext = info.ext
  // the platform picks the mascot, never the model: Codex the cloud, Antigravity the crystal (with its badge),
  // HARICI (its helper, or codex on the harici profile) its own; the Gemini CLI reads as Antigravity off its model
  const via: Worker['via'] = ext.cli === 'agy' ? 'agy' : ext.cli === 'harici' || ext.profile === 'harici' ? 'harici' : ext.cli === 'codex' ? 'gpt' : undefined
  // no -m: the profile's file (codex -p harici: glm-5.3, high), else codex's own config, else the family's name
  const cfg = ext.cli === 'codex' ? (ext.profile ? { ...PROFILE_DEFAULT[ext.profile], ...codexCfg.get(ext.profile) } : codexCfg.get('')) : undefined
  const base = ext.cli === 'codex' && ext.profile && ext.profile !== 'harici' ? codexCfg.get('') : undefined
  const fallModel = cfg?.model ?? base?.model ?? (via === 'harici' ? EXT_DEFAULT_MODEL.harici : EXT_DEFAULT_MODEL[ext.cli])
  const fallEffort = ext.effort ?? cfg?.effort ?? base?.effort
  // an HARICI swarm takes one desk per model
  const runs = ext.models && ext.models.length > 1 ? ext.models : [{ model: ext.model ?? fallModel, effort: fallEffort }]
  const ids = runs.map((_, k) => (k === 0 ? info.id : `${info.id}#${k + 1}`))
  extGroups.set(info.id, ids)
  if (extGroups.size > 200) for (const k of extGroups.keys()) if (extGroups.size > 150) extGroups.delete(k)
  const duty = dutyFor({ sandbox: ext.sandbox })
  changeWorkers($, (list, now) => {
    let all = list
    runs.forEach((run, k) => {
      const id = ids[k] as string
      if (all.some(w => w.id === id)) return
      const model = run.model
      const effort = run.effort ?? fallEffort
      const look = MASCOT_INFO[mascotFor({ id, model, via, kind: 'external' })]
      const label = modelLabel(model, via)
      const index = nextHire(all)
      const parentId = all.some(w => w.id === info.parentId) ? info.parentId : 'boss'
      let worker: Worker = {
        id,
        n: index,
        name: '',
        role: 'Dış işçi',
        task: clip(info.description || 'Dış görev', 120),
        color: look.accent,
        seat: packIndex(all),
        activity: 'running',
        bubble: duty === 'critic' ? 'İnceliyorum (salt okunur)' : duty === 'builder' ? 'Kod yazıyorum' : 'Çalışıyorum',
        detail: '',
        tools: 0,
        tokensOut: 0,
        since: now + ARRIVE_MS,
        joinedAt: now,
        kind: 'external',
        model,
        modelFrom: ext.model ? 'cli' : 'config',
        parentId,
        duty,
        writes: 0,
        screen: { kind: 'ext', label, at: now },
      }
      // on the line: a headset at its desk, the radio call that brought it in
      const act = hireAct(info.description, undefined, true, id, now)
      if (act) worker.act = act
      if (via) worker.via = via
      if (effort) worker.effort = effort
      worker = retitle(worker, all, true)
      all = all.concat(worker)
    })
    // an agent that hands work to outside CLIs is a deputy boss while they run
    const parent = info.parentId

    return parent === 'boss' ? all : all.map(w => (w.id === parent ? retitle(w, all, true) : w))
  })
}

/** The desks one shell call seated (one, or a swarm's). */
const groupOf = (id: string): ReadonlySet<string> => new Set(extGroups.get(id) ?? [id])

/** An outside worker's run is over: it reports back to whoever started it. */
function endExternal($: $, id: string, isFailed: boolean): void {
  const ids = groupOf(id)
  changeWorkers($, (list, now) =>
    list.map(w => {
      if (!ids.has(w.id) || w.endedAt !== undefined) return w
      holdCv(w, now)
      const done = ended(w, now, isFailed)
      return isFailed ? { ...done, fault: 'isci-coktu', act: pushEvWithRules({ ...done.act!, ev: undefined }, 'isci-coktu', now) } : done
    }),
  )
}

/**
 * The session's background tasks, as a Stop or SubagentStop lists them: a worker whose task ended (or is
 * gone from the list) has finished. An outside worker's shell task gone is done, as before; one the list
 * says failed or was stopped ends so. A workflow run's or a background agent's task that was seen live and
 * is gone ends its agents neutrally (stopped from the app, or done without a SubagentStop).
 */
function settleBackground($: $, tasks: ReadonlyArray<{ id: string; type?: string; status?: string }> | undefined): void {
  if (!Array.isArray(tasks)) return
  const bg = { shell: 0, monitor: 0, workflow: 0, agent: 0 }
  for (const task of tasks) {
    const kind = task.type === 'subagent' ? 'agent' : task.type
    if (!taskEnd(task.status) && kind && kind in bg) bg[kind as keyof typeof bg]++
  }
  const some = bg.shell + bg.monitor + bg.workflow + bg.agent > 0
  void update($, turnA, t => (JSON.stringify(t.bg) === JSON.stringify(some ? bg : undefined) ? t : { ...t, bg: some ? bg : undefined })).catch(() => undefined)
  const byId = new Map(tasks.map(task => [task.id, task] as const))
  for (const task of tasks) if (!taskEnd(task.status)) liveTasks.add(task.id)
  if (liveTasks.size > 400) for (const k of liveTasks) if (liveTasks.size > 300) liveTasks.delete(k)
  changeWorkers($, (list, now) => {
    let changed = false
    const out = list.map(w => {
      if (!w.taskId || w.endedAt !== undefined || w.activity === 'leaving') return w
      // (not `t`: that name is the translation)
      const task = byId.get(w.taskId)
      const end = task ? taskEnd(task.status) : 'gone'
      if (!end) return w
      if (w.kind === 'external') holdCv(w, now)
      if (end === 'stopped') {
        changed = true

        return stoppedEnd(w, now)
      }
      if (w.kind === 'external') {
        const failed = end === 'failed'
        changed = true

        return ended(w, now, failed)
      }
      // an agent of a background task: gone from the list counts only once the list showed it live
      if (end === 'gone' && !liveTasks.has(w.taskId)) return w
      changed = true
      if (end === 'gone') {
        return stoppedEnd(w, now, 'Görev kapandı')
      }

      return ended(w, now, end === 'failed')
    })

    return changed ? out : list
  })
}

/**
 * What the engine's agent list says about a seated worker, as the worker it makes
 * (null: nothing changed). An idle teammate waits at its desk; one that runs again
 * gets back to work, even after it had finished.
 */
function fromList(w: Worker, info: AgentInfo, now: number, list: readonly Worker[]): Worker | null {
  let next: Worker | null = null
  const ends = info.status === 'completed' || info.status === 'failed' || info.status === 'killed'
  if (w.activity === 'leaving') return null
  if (ends) {
    if (w.endedAt === undefined && info.status === 'killed') {
      // stopped (TaskStop, the app's stop button): not a failure
      next = stoppedEnd(w, now)
    } else if (w.endedAt === undefined) {
      next = ended(w, now, info.status !== 'completed')
    }
  } else if (info.status === 'waiting') {
    // held on something of its own (a helper, a background job, its plan with the lead): never on an answer of yours
    const kind = list.some(x => x.parentId === w.id && x.id !== w.id && x.endedAt === undefined && x.activity !== 'leaving')
      ? ('yardimci' as const)
      : ('arka-plan' as const)
    if (w.endedAt === undefined && w.activity !== 'waiting' && w.wait?.kind !== kind && openCount(w.id) === 0) {
      next = {
        ...w,
        activity: 'delegating',
        since: now,
        idleSince: undefined,
        bubble: kind === 'yardimci' ? 'Yardımcımı bekliyorum…' : 'Arka plandaki işi bekliyorum…',
        wait: { kind, at: now },
      }
    }
  } else if (info.status === 'idle') {
    if (w.endedAt === undefined && w.activity !== 'idle') next = { ...w, activity: 'idle', since: now, idleSince: now, bubble: 'Mesaj bekliyorum…' }
  } else if (info.status === 'running') {
    // a finished worker is not brought back by the list alone (it lags behind the end): a resume or
    // a tool call of its own does that; a teammate that waited gets back to work
    if (w.endedAt === undefined && w.activity === 'delegating' && w.wait) {
      next = { ...w, activity: 'thinking', think: 'general', since: now, bubble: 'Beklediğim iş bitti, devam ediyorum', wait: undefined }
    } else if (w.endedAt === undefined && w.activity === 'idle') {
      next = { ...w, activity: 'thinking', think: 'general', since: now, idleSince: undefined, bubble: 'Mesaj geldi, bakıyorum' }
    }
  }
  const addr = addrOf([...(w.addr ?? []), info.name, info.teammateId])
  if (addr.length !== (w.addr ?? []).length) next = { ...(next ?? w), addr }
  // seated before the office knew it (its first tool call): the list names its task, type and parent
  if (w.task === PRESEATED && info.description) {
    const base = next ?? w
    const parentId = info.parentId && list.some(x => x.id === info.parentId) ? info.parentId : base.parentId
    next = retitle(
      {
        ...base,
        task: clip(info.description, 120),
        agentType: info.type,
        role: roleFor(info.type),
        duty: base.duty ?? dutyFor({ type: info.type, task: info.description }),
        ...(parentId ? { parentId } : {}),
      },
      list,
      true,
    )
    if (!next.model && parentId) {
      const guess = guessOf(list, parentId)
      if (guess) next.guess = guess
    }
  }

  return next
}

export async function refreshBreakdown($: $): Promise<void> {
  const usage = await $.session.usage({ breakdown: 'summary', columns: 80 })
  const b = usage.context.breakdown
  if (!b) return
  const now = await $.clock.now()
  const top = <T>(list: readonly T[] | undefined, map: (x: T) => { name: string; tokens: number; note?: string }) =>
    (list ?? [])
      .map(map)
      .sort((a, z) => z.tokens - a.tokens)
      .slice(0, 6)
  // over the model's window, as the top bar and the office's % read it (the breakdown's own can be a smaller window:
  // two scales side by side)
  const win = usage.context.window > 0 ? usage.context.window : b.maxTokens
  claudeWindowAt = now
  await setClaudeWindow($, b.rawMaxTokens).catch(() => undefined)
  const value: Breakdown = {
    at: now,
    total: b.totalTokens,
    max: win,
    pct: (100 * b.totalTokens) / Math.max(1, win),
    claudePct: claudePctOf(b.totalTokens, win, b.rawMaxTokens),
    model: b.model,
    categories: b.categories.map(c => ({ name: c.name, tokens: c.tokens, color: c.color, kind: c.kind })),
    memory: top(b.memoryFiles, f => ({ name: baseName(f.path), tokens: f.tokens, note: f.type })),
    mcp: top(b.mcpTools, t => ({ name: t.name.split('__').slice(-1)[0] ?? t.name, tokens: t.tokens, note: t.serverName })),
    skills: top(b.skills?.skillFrontmatter, s => ({ name: s.name, tokens: s.tokens })),
    agents: top(b.agents as unknown as Array<Record<string, unknown>>, a => ({
      name: String(a.agentType ?? a.name ?? 'ajan'),
      tokens: Number(a.tokens ?? 0),
    })),
  }
  await update($, breakdownA, () => value)
}

// the context tab's breakdown is worked out again by itself at most this often while that tab is open
const BREAKDOWN_FRESH_MS = 60_000

/** While the context tab is open: a missing breakdown (just compacted) or one older than `maxAgeMs` is worked out again. */
async function refreshShownBreakdown($: $, maxAgeMs = BREAKDOWN_FRESH_MS): Promise<void> {
  if ((await read($, prefsA)).tab !== 'sayac') return
  const held = await read($, breakdownA)
  if (held && (await $.clock.now()) - held.at < maxAgeMs) return
  await refreshBreakdown($)
}

/** What the one who gave a silent helper its job says while it looks for it. */
const LOOKOUT = 'Alt ajandan ses yok…'

/** Keeps the team in step with the engine's own agent list, and walks finished workers out. */
async function tick($: $): Promise<void> {
  // sekiz saniyedir süren yeni iş masayı değiştirir: çağrı gelmese de bakılır
  {
    const at = await $.clock.now()
    if ((await read($, workersA)).some(w => w.masa?.sonraki !== undefined && at - (w.masa.gorulme ?? at) >= MASA_MS)) changeWorkers($, list => list)
  }
  const now = await $.clock.now()
  trimMemory()
  // a loop that streamed since the last tick is alive (#44 counts silence from its last sign)
  for (const [id, n] of pulse) {
    if (pulseSeen.get(id) === n) continue
    pulseSeen.set(id, n)
    signAt.set(id, now)
  }
  let agents: AgentInfo[] = []
  let listed = false
  try {
    agents = await $.agent.list()
    listed = true
  } catch {
    agents = []
  }
  const list = await read($, workersA)
  // a desk still at work, or Claude answering, is use: the background keeps its own pace while the team works
  if (list.some(w => w.id !== 'boss' && w.endedAt === undefined && w.activity !== 'leaving') || (await read($, turnA)).active) touch($, now)
  const known = new Set(list.map(w => w.id))
  for (const [id, at] of gone) if (now - at > GONE_MS) gone.delete(id)
  for (const a of agents) {
    const live = a.status === 'running' || a.status === 'pending' || a.status === 'waiting'
    // one that just left is still listed as running a moment: it is not walked in again
    if (!known.has(a.id) && live && !gone.has(a.id)) {
      hire($, { id: a.id, type: a.type, task: a.description, name: a.name, parentId: a.parentId ?? 'boss', addr: [a.name, a.teammateId] })
    }
  }
  const byId = new Map(agents.map(a => [a.id, a]))
  // an outside worker left in the background past its time is let go (one Cetvel lists at work is Cetvel's to end)
  const isStale = (w: Worker, at: number) => w.kind === 'external' && (w.cv === undefined || !cvLive.has(w.cv)) && w.endedAt === undefined && at - w.joinedAt > EXT_TTL_MS
  // an agent no list knows, with no call open, quiet past its time, has stalled (waiting for you is not)
  const isStalled = (w: Worker, at: number) =>
    (w.kind ?? 'agent') === 'agent' &&
    w.endedAt === undefined &&
    w.activity !== 'leaving' &&
    w.activity !== 'waiting' &&
    w.activity !== 'idle' &&
    w.wait === undefined &&
    !byId.has(w.id) &&
    openCount(w.id) === 0 &&
    at - Math.max(w.since, w.joinedAt) > AGENT_TTL_MS
  // an agent no list knows that answered and stayed quiet has finished, whether or not its own end event comes (a
  // workflow's agents are in no list and hand no report)
  const isAnswered = (w: Worker, at: number) => {
    const t = answeredAt.get(w.id)
    return (
      listed &&
      t !== undefined &&
      w.id !== 'boss' &&
      w.endedAt === undefined &&
      w.activity !== 'leaving' &&
      !byId.has(w.id) &&
      openCount(w.id) === 0 &&
      at - t > ANSWERED_MS
    )
  }
  const linger = (w: Worker) => (w.stopped ? STOP_LINGER_MS : LINGER_MS)
  // #44: a subagent at work that gives no sign (no call, no step, no thought) past its time: the one who gave
  // its job looks for it through the periscope until it speaks again or ends (a timer, never a text)
  // one that waits for you (an approval, a question) is not silent: its own loop says why it waits
  const waitsForYou = (w: Worker, at: number) =>
    w.act?.loops?.some(l => (l.id === 'izin-bekle' || l.id === 'soru-bekle') && (l.until === undefined || at < l.until)) ?? false
  // a desk with a seated helper still at work is waiting on it, not hung: the helper's own silence is what counts
  // (A → B: A's one open call is B's Agent call; B's signs are B's, so A is judged through B)
  const isHung = (w: Worker, at: number, busy: ReadonlySet<string>) =>
    w.id !== 'boss' &&
    (w.kind ?? 'agent') === 'agent' &&
    w.endedAt === undefined &&
    w.activity !== 'leaving' &&
    w.activity !== 'waiting' &&
    w.activity !== 'idle' &&
    w.wait === undefined &&
    !busy.has(w.id) &&
    !waitsForYou(w, at) &&
    at - Math.max(w.since, w.joinedAt, signAt.get(w.id) ?? -Infinity) > (openCount(w.id) > 0 ? HUNG_CALL_MS : HUNG_MS)
  const lookouts = (all: readonly Worker[], at: number): Set<string> => {
    const busy = new Set<string>()
    for (const x of all) if (x.id !== 'boss' && x.endedAt === undefined && x.activity !== 'leaving') busy.add(parentOf(all, x))
    const out = new Set<string>()
    for (const w of all) if (isHung(w, at, busy)) out.add(parentOf(all, w))
    return out
  }
  const looking = (w: Worker) => w.act?.loops?.some(l => l.id === 'alt-ajan-yok') ?? false
  const live = (w: Worker) => w.endedAt === undefined && w.activity !== 'leaving'
  const lookNow = lookouts(list, now)
  const hasActWork = (w: Worker, at: number): boolean => {
    const a = w.act
    if (!a) return false
    if (a.loops?.some(l => l.until !== undefined && at >= l.until)) return true
    if (a.ev && at >= a.ev.until && (a.evQ?.length ?? 0) > 0) return true
    return false
  }
  const needs = list.some(w => {
    if (hasActWork(w, now)) return true
    if (live(w) && looking(w) !== lookNow.has(w.id)) return true
    if (w.id === 'boss') return w.activity === 'delegating' && now - w.since > 5000
    const info = byId.get(w.id)
    if (info && fromList(w, info, now, list)) return true
    if (isStale(w, now) || isAnswered(w, now) || isStalled(w, now)) return true
    if (w.endedAt !== undefined && w.activity !== 'leaving' && now - w.endedAt > linger(w)) return true
    if (w.activity === 'leaving' && now - w.since > LEAVE_MS + 800) return true

    return false
  })
  if (!needs) return
  changeWorkers($, (all, at) => {
    const out: Worker[] = []
    for (const w of all) {
      const pruned = hasActWork(w, at) ? { ...w, act: pruneAct(w.act, at).state } : w
      if (pruned.id === 'boss') {
        out.push(
          pruned.activity === 'delegating' && at - pruned.since > 5000
            ? { ...pruned, activity: 'thinking', think: 'general', since: at, bubble: 'Ekip çalışıyor, takipteyim.' }
            : pruned,
        )
        continue
      }
      if (pruned.activity === 'leaving' && at - pruned.since > LEAVE_MS + 800) {
        // (one that was woken while it walked out may sit down again)
        if ((signAt.get(pruned.id) ?? 0) <= pruned.since) gone.set(pruned.id, at)
        // its per-loop notes go with it (a long session does not keep them all)
        forgetDesk(pruned.id)
        answeredAt.delete(pruned.id)
        signAt.delete(pruned.id)
        pulse.delete(pruned.id)
        pulseSeen.delete(pruned.id)
        seenModel.delete(pruned.id)
        thinking.delete(pruned.id)
        repeatTrack.delete(pruned.id)
        resetErrs(pruned.id)
        continue
      }
      if (pruned.endedAt !== undefined && pruned.activity !== 'leaving' && at - pruned.endedAt > linger(pruned)) {
        out.push({ ...pruned, activity: 'leaving', since: at, bubble: '' })
        continue
      }
      if (isStale(pruned, at)) {
        out.push(ended(pruned, at, false, { bubble: 'Süre doldu, çıkıyorum' }))
        continue
      }
      if (isAnswered(pruned, at)) {
        answeredAt.delete(pruned.id)
        out.push(ended(pruned, at, false))
        continue
      }
      if (isStalled(pruned, at)) {
        out.push(stoppedEnd(pruned, at, 'Sessiz kaldım, çıkıyorum', 'askida'))
        continue
      }
      const info = byId.get(pruned.id)
      const next = info ? fromList(pruned, info, at, all) : null
      out.push(next ?? pruned)
    }
    const look = lookouts(out, at)

    return out.map(w => {
      if (!live(w)) return w
      const has = looking(w)
      if (look.has(w.id) && !has) {
        // its own bubble only when nothing louder speaks (an approval it waits for keeps its words)
        const louder = (ACTS[activeLoop(w.act, at)?.id ?? '']?.prio ?? 0) > (ACTS['alt-ajan-yok']?.prio ?? 69)
        return { ...w, ...(louder ? {} : { bubble: LOOKOUT }), act: applyLoop(w.act, { id: 'alt-ajan-yok', at }, at) }
      }
      // (its words go with it: the helper spoke again or ended)
      if (!look.has(w.id) && has) return { ...w, ...(w.bubble === LOOKOUT ? { bubble: '' } : {}), act: clearLoops(w.act, ['alt-ajan-yok'], at, false).state }

      return w
    })
  })
}

const INPUT_PATH = /"(file_path|notebook_path|path)"\s*:\s*"([^"]+)/

function observeChunk($: $, id: string, chunk: { kind: string; text?: string; name?: string; json?: string; index?: number }): void {
  pulse.set(id, (pulse.get(id) ?? 0) + 1)
  const buf: ChunkBuf = thinking.get(id) ?? { text: '', pushedAt: 0, textSeen: false }
  if (chunk.kind === 'tool' && chunk.name && typeof chunk.index === 'number') {
    buf.calls = buf.calls ?? new Map()
    buf.calls.set(chunk.index, { name: chunk.name, json: '', shown: false })
  } else if (chunk.kind === 'input' && typeof chunk.json === 'string' && typeof chunk.index === 'number') {
    // the arguments stream in: once the file is named, the bubble says which
    const call = buf.calls?.get(chunk.index)
    if (call && !call.shown) {
      call.json = (call.json + chunk.json).slice(0, 4000)
      const m = INPUT_PATH.exec(call.json)
      // the path is whole once its closing quote has arrived
      if (m && call.json.length > (m.index ?? 0) + m[0].length) {
        call.shown = true
        const label = readTool(call.name, {}).label
        const file = clip(baseName((m[2] as string).replace(/\\\\/g, '\\')), 28)
        patch($, id, (w, at) => (w.endedAt !== undefined ? null : { bubble: `Sırada: ${label} · ${file}`, since: at }))
      }
    }
    thinking.set(id, buf)
    return
  }
  if (chunk.kind === 'thinking' && chunk.text) {
    buf.text = (buf.text + chunk.text).slice(-2400)
    const now = Date.now()
    if (now - buf.pushedAt > THINK_PUSH_MS && buf.text.length > 40) {
      buf.pushedAt = now
      const kind = thinkKind(buf.text)
      const gist = thoughtGist(buf.text, 220)
      patch($, id, (w, at) => {
        signAt.set(id, at)

        return w.endedAt !== undefined
          ? null
          : {
              activity: 'thinking',
              think: kind,
              streamAt: at,
              since: w.activity === 'thinking' ? w.since : at,
              bubble: `${THINK_LABEL[kind]}: ${clip(gist, 60)}`,
              detail: gist,
              // the monitor shows the kind of thought; it keeps its time while the kind holds
              screen: w.screen?.kind === 'think' && w.screen.think === kind ? w.screen : { kind: 'think', label: THINK_LABEL[kind], think: kind, at },
            }
      })
    }
  } else if (chunk.kind === 'text' && !buf.textSeen) {
    buf.textSeen = true
    patch($, id, (w, at) =>
      w.endedAt !== undefined
        ? null
        : {
            activity: 'answering',
            since: at,
            bubble: id === 'boss' ? 'Sana cevabı yazıyorum…' : 'Raporu yazıyorum…',
            screen: { kind: 'answer', label: id === 'boss' ? 'Cevap' : 'Rapor', at },
          },
    )
  } else if (chunk.kind === 'tool' && chunk.name) {
    const name = chunk.name
    patch($, id, (w, at) => (w.endedAt !== undefined ? null : { bubble: `Sırada: ${readTool(name, {}).label}`, since: at }))
  }
  thinking.set(id, buf)
}

function stepEnded(
  $: $,
  id: string,
  result: {
    stopReason?: string | null
    usage: { input_tokens?: number; output_tokens?: number; cache_read_input_tokens?: number; cache_creation_input_tokens?: number } | null
  },
): void {
  thinking.delete(id)
  const usage = result.usage
  // the boss's request was answered over this much context (uncached, cache-read and cache-written together, as the
  // status line counts it): the water cooler follows it mid-turn, not only when the turn ends
  const ctxTokens = id === 'boss' && usage ? (usage.input_tokens ?? 0) + (usage.cache_read_input_tokens ?? 0) + (usage.cache_creation_input_tokens ?? 0) : 0
  if (ctxTokens > 0) {
    void update($, usageA, u => (u.ctxWindow > 0 ? { ...u, ctxTokens, ctxPct: Math.min(100, (100 * ctxTokens) / u.ctxWindow) } : u)).catch(() => undefined)
  }
  if (usage) {
    const out = usage.output_tokens ?? 0
    patch($, id, w => ({ tokensOut: w.tokensOut + out }))
  }
  if (result.stopReason === 'model_context_window_exceeded') {
    patch($, id, (w, at) => ({ fault: 'baglam-asildi', act: applyLoop(w.act, { id: 'baglam-asildi', at }, at), bubble: 'Bağlam penceresi doldu!' }))
  }
}

// —— Cetvel: the outside agents of other terminals and apps (Codex, Antigravity, HARICI) and their subagents ——
// Cetvel writes %LOCALAPPDATA%\Cetvel\ajanlar.json (atomically; on a change, else every 15 s). The office
// looks at its time every few seconds (LOOP_PERIODS.cetvel) and reads it only when it changed; a missing, broken or stale file
// changes nothing but its own desks (the shell-call path for outside workers runs as before).

// no fresh write for this long: Cetvel has stopped, its desks are let go
const CV_STALE_MS = 90_000
const CV_MAX_BYTES = 2_000_000
// a shell call of this chat and Cetvel's agent this close in time are one run: one desk
const CV_TWIN_MS = 120_000
// at most this many desks from Cetvel at once
const CV_MAX = 16
// a Cetvel agent the office has not seated is seated only while it is at work: one quiet this long is not
const CV_FRESH_MS = 3 * 60_000
// a Codex log that changed is read again after this long at most; one bigger than this is not read (the engine reads at most 4 MiB)
const CX_REREAD_MS = 8000
const CX_READ_MAX = 3_500_000
let cvFile: string | null | undefined
let cvMtime = 0
let cvSeq = -1
let cvFresh = 0
// What was last applied for each Cetvel agent (unchanged agents are left alone), its tool errors, and the
// last event its desk saw. They are written once the change is stored (update may run a change again).
const cvSeen = new Map<string, string>()
const cvErrors = new Map<string, number>()
const cvLast = new Map<string, number>()
// an agent whose desk was let go from this chat (TaskStop, its shell task stopped or over): no desk again
// until Cetvel shows an event of it after that moment
const cvHold = new Map<string, number>()
// the agents the latest snapshot lists at work: a shell desk joined to one of them keeps its seat past the shell's own time
let cvLive: ReadonlySet<string> = new Set()

/** A shell desk joined to a Cetvel agent is let go here: that agent sits again only on a new event. */
function holdCv(w: Worker, now: number): void {
  if (w.cv) cvHold.set(w.cv, Math.max(now, cvHold.get(w.cv) ?? 0))
}

/** The mascot of a Cetvel agent: its platform's; codex running HARICI's own models (GLM, DeepSeek…) is HARICI, as on the shell path. */
const cvViaOf = (a: CvAgent): Worker['via'] => (a.platform === 'codex' && a.model && mascotOf(a.model) === 'harici' ? 'harici' : CV_VIA[a.platform])

/**
 * How well a shell-call desk (codex, agy, HARICI run from this chat) matches a Cetvel agent: lower is nearer,
 * Infinity is not it. The same platform, started at about the same time; a run that goes on with an earlier
 * session (codex exec resume, agy on an old conversation) started long before the call and has been at work
 * since: it matches by its last event, ranked after any start match.
 */
function twinScore(w: Worker, a: CvAgent): number {
  if (a.depth !== 0 || w.kind !== 'external' || w.cv !== undefined || !w.id.startsWith('ext:') || w.activity === 'leaving') return Infinity
  // codex on the HARICI profile is Codex to Cetvel
  const via = CV_VIA[a.platform]
  if (!(w.via === via || (a.platform === 'codex' && w.via === 'harici'))) return Infinity
  let gap = Math.abs(w.joinedAt - (a.startedAt ?? a.lastAt))
  if (gap > CV_TWIN_MS) {
    const since = a.lastAt - w.joinedAt
    // (event times are whole seconds)
    if (a.startedAt === undefined || a.startedAt >= w.joinedAt || since < -5000 || since > CV_TWIN_MS) return Infinity
    gap = CV_TWIN_MS + Math.abs(since)
  }
  const other = a.model && w.model && splitEffort(a.model).model !== splitEffort(w.model).model

  return gap + (other ? CV_TWIN_MS : 0) + (w.endedAt !== undefined ? CV_TWIN_MS / 2 : 0)
}

/** The shell-call desk that is this Cetvel agent: its nearest, unless another agent still to be seated is nearer to that desk. */
function shellTwin(list: readonly Worker[], a: CvAgent, rivals: readonly CvAgent[]): number {
  let best = -1
  let score = Infinity
  list.forEach((w, i) => {
    const s = twinScore(w, a)
    if (s >= score) return
    if (rivals.some(b => b.id !== a.id && twinScore(w, b) < s)) return
    score = s
    best = i
  })

  return best
}

/** Seats a Cetvel agent: under its parent's desk when that is in the office (a subagent), else on its own. */
function cvHire(list: readonly Worker[], a: CvAgent, now: number): Worker {
  const parent = a.parent ? list.find(w => w.cv === a.parent && w.activity !== 'leaving') : undefined
  const via = cvViaOf(a)
  const id = `cv:${a.id}`
  const index = nextHire(list)
  const look = MASCOT_INFO[mascotFor({ id, model: a.model, via, kind: 'external' })]
  let w: Worker = {
    id,
    n: index,
    name: '',
    role: 'Dış işçi',
    task: a.name || (parent ? 'Alt görev' : 'Dış görev'),
    color: look.accent,
    seat: packIndex(list),
    activity: 'running',
    bubble: 'Çalışıyorum',
    detail: '',
    tools: a.tools,
    tokensOut: 0,
    since: now + ARRIVE_MS,
    joinedAt: now,
    kind: 'external',
    parentId: parent?.id ?? 'boss',
    writes: 0,
    cv: a.id,
  }
  if (via) w.via = via
  if (a.model) {
    w.model = a.model
    w.modelFrom = 'cetvel'
  }
  const effort = normEffort(a.effort)
  if (effort) w.effort = effort
  w.screen = { kind: 'ext', label: extName(w), at: now }
  const act = hireAct(a.name, undefined, false, id, now)
  if (act) w.act = act
  w = retitle(w, list, true)

  return w
}

/** A Cetvel agent's state on its desk: model and effort, at work (its activity as a prop), waiting, stalled, or ended. */
function cvApply(w: Worker, a: CvAgent, now: number, list: readonly Worker[], errors: number | undefined): Worker {
  let next = withModel(w, { model: a.model, effort: a.effort, from: 'cetvel', at: now }) ?? w
  // Cetvel's own desk wears its platform's look (a desk kept from an older version that went by the model takes it back)
  const via = cvViaOf(a)
  if (next.id.startsWith('cv:') && via !== next.via) {
    next = { ...next, color: MASCOT_INFO[mascotFor({ id: next.id, model: a.model, via, kind: 'external' })].accent }
    if (via) next.via = via
    else delete next.via
  }
  if (isFinished(a.status)) {
    if (next.endedAt !== undefined) return next
    if (a.status === 'iptal') {
      return stoppedEnd(next, now)
    }
    const failed = a.status === 'hata'
    const f = failed ? CV_FAULT[a.fault ?? 'bilinmiyor'] : undefined
    const out = ended(next, now, failed, f ? { bubble: f.bubble, fault: f.code } : {})
    // the catalog's trigger, as the nearest reaction the office has (429 the queue ticket, a refusal the shield, timeout/ctx/net)
    if (f) {
      const p = pickActivity({ ...f.facts, phase: 'result' }, [], `${next.id}:${a.lastAt}`, now)
      out.act = applyPick(out.act, { ...p, force: true }, now)
      const cls = classifyError({ source: 'Cetvel', code: a.fault, text: f.facts.out })
      if (cls && cls.id !== 'error-sparks' && cls.id !== p.ev) {
        out.act = pushEvWithRules(out.act, cls.id, now, { bypassCooldown: true, exempt: true })
      }
    }

    return out
  }
  // a shell-call desk that ended stays ended (its call is over); Cetvel's own desk is back at work on a new turn
  if (next.endedAt !== undefined) {
    if (!next.id.startsWith('cv:')) return next
    // a branch stopped from this chat comes back top-down: not while the desk above it is still the stopped one
    const above = next.stopped && next.parentId ? list.find(x => x.id === next.parentId) : undefined
    if (above && above.stopped && (above.endedAt !== undefined || above.activity === 'leaving')) return next
    next = { ...next, endedAt: undefined, idleSince: undefined }
    delete next.stopped
  }
  if (a.status === 'bekliyor' || a.status === 'askida') {
    const stalled = a.status === 'askida'
    const bubble = stalled ? 'Yanıt gelmiyor…' : 'Seni bekliyor'
    if (next.activity === 'waiting' && next.bubble === bubble) return next
    const out: Worker = {
      ...next,
      activity: 'waiting',
      since: Math.max(now, next.since),
      bubble,
      screen: { kind: 'wait', label: stalled ? 'Askıda' : 'Bekleme', at: now },
    }
    if (stalled) out.fault = 'askida'
    else delete out.fault

    return out
  }
  const look = CV_LOOK[a.activity ?? 'bilinmiyor']
  const moved: Worker = {
    ...next,
    activity: look.activity,
    bubble: look.bubble,
    detail: '',
    tools: Math.max(next.tools, a.tools),
    since: next.activity === look.activity ? next.since : Math.max(now, next.since),
    screen: { ...look.screen, at: now },
  }
  delete moved.fault
  let trail = next.trail
  let act = clearLoops(next.act, 'api', now, false).state
  if (look.facts) {
    // a fixed stand-in call of that kind picks the prop: Cetvel says it once, so it holds at once
    const p = pickActivity({ ...look.facts, phase: 'call' }, next.trail ?? [], `${next.id}:${a.lastAt}`, now)
    act = applyPick(act, { ...p, force: true }, now)
    trail = pushMark(trail, p.mark)
  }
  moved.act = act
  // a tool error it went on from: the sparks (veya ardışık/çoklu hatada #34)
  if (errors !== undefined && a.toolErrors > errors) {
    const p = pickActivity({ ...CV_FAULT.arac_hatasi.facts, phase: 'result' }, [], `${next.id}:${a.lastAt}:e`, now)
    const storm = a.toolErrors - errors >= 5
    moved.act = storm ? applyLoop(moved.act, { id: 'hata-serisi', at: now, until: now + 60_000 }, now) : applyPick(moved.act, p, now)
    trail = pushMark(trail, { ...p.mark, t: now })
  }
  if (trail && trail.length > 0) moved.trail = trail

  return moved
}

/**
 * Cetvel's snapshot as one change of the team. What it learns of each agent (applied, its errors, its last
 * event) is kept only once the change is stored: `written` runs then.
 */
function cetvelChange(snap: CvSnapshot): { change: WorkerChange; written: () => void } {
  let seen = new Map<string, string>()
  let errs = new Map<string, number>()
  let last = new Map<string, number>()
  const listed = new Set(snap.agents.map(a => a.id))
  const byId = new Map(snap.agents.map(a => [a.id, a] as const))
  const change: WorkerChange = (list, now) => {
    // (a write that missed runs this again from the start)
    seen = new Map()
    errs = new Map()
    last = new Map()
    let all = list.slice()
    let changed = false
    const hired: string[] = []
    let seats = all.filter(w => w.id.startsWith('cv:') && w.endedAt === undefined && w.activity !== 'leaving').length
    // An agent with no desk sits down only while it is at work: not finished, not stalled, an event of it
    // in the last minutes; one whose desk was let go (its turn over, Cetvel gone a while, stopped from
    // this chat) only once Cetvel shows an event of it after that.
    const mayHire = (a: CvAgent): boolean => {
      if (isFinished(a.status) || a.status === 'askida' || now - a.lastAt > CV_FRESH_MS) return false
      const hold = Math.max(cvLast.get(a.id) ?? -Infinity, cvHold.get(a.id) ?? -Infinity)

      return a.lastAt > hold
    }
    // the agents still to be seated that a shell desk could be
    const rivals = snap.agents.filter(a => a.depth === 0 && !all.some(w => w.cv === a.id && w.activity !== 'leaving') && mayHire(a) && !foreignRun(a))
    // parents first, so a subagent finds its parent's desk
    const agents = snap.agents.slice().sort((x, y) => x.depth - y.depth || (x.startedAt ?? x.lastAt) - (y.startedAt ?? y.lastAt))
    for (const a of agents) {
      let at = all.findIndex(w => w.cv === a.id && w.activity !== 'leaving')
      // a subagent reports to its parent's live desk: a parent that sat down again (a new turn) takes its branch back
      if (at >= 0 && a.parent) {
        const cur = all[at] as Worker
        const up = all.find(w => w.cv === a.parent && w.activity !== 'leaving' && w.endedAt === undefined)
        if (up && up.id !== cur.id && cur.parentId !== up.id) {
          all[at] = { ...cur, parentId: up.id }
          changed = true
        }
      }
      const key = cvKey(a)
      if (at >= 0 && cvSeen.get(a.id) === key) continue
      if (at < 0) {
        if (!mayHire(a)) continue
        // another chat's run (its host is another process, or its call matches that chat's better) is no desk here, not even a twin
        if (foreignRun(a)) continue
        // a subagent is its top run's: one whose root sits in no desk here and is another chat's (or still waits to be
        // placed) is no desk either, not an orphan under the boss
        if (
          a.depth > 0 &&
          isForeignBranch(a, byId, r => !all.some(w => w.cv === r.id) && (foreignRun(r) || (r.claimed === true && !isMine(r, ownHost)) || unplaced(r, now)))
        )
          continue
        const twin = shellTwin(all, a, rivals)
        if (twin >= 0) {
          all[twin] = { ...(all[twin] as Worker), cv: a.id }
          at = twin
        } else {
          // a run a Claude chat started is that chat's own: it sits down only through its shell call (another chat's run is no desk here)
          // (one this chat's own host launched, a swarm or a script's codex, has no shell call to sit through: it sits here)
          if (a.claimed && !isMine(a, ownHost)) continue
          if (unplaced(a, now)) continue
          if (seats >= CV_MAX) continue
          const w = cvHire(all, a, now)
          all = all.concat(w)
          at = all.length - 1
          seats++
          hired.push(w.parentId ?? 'boss')
        }
        changed = true
      }
      const was = all[at] as Worker
      const next = cvApply(was, a, now, all, cvErrors.get(a.id))
      seen.set(a.id, key)
      errs.set(a.id, a.toolErrors)
      last.set(a.id, a.lastAt)
      if (next !== was) {
        all[at] = next
        changed = true
      }
    }
    // a desk Cetvel no longer lists has finished (Cetvel drops a finished agent after a while)
    all = all.map(w => {
      if (!w.id.startsWith('cv:') || !w.cv || listed.has(w.cv) || w.endedAt !== undefined || w.activity === 'leaving') return w
      changed = true

      return ended(w, now, false)
    })
    if (!changed) return list
    // a desk whose subagents just sat down is a deputy boss while they run
    const parents = new Set(hired.filter(p => p !== 'boss'))

    return parents.size === 0 ? all : all.map(w => (parents.has(w.id) ? retitle(w, all, true) : w))
  }
  const written = () => {
    for (const [k, v] of seen) cvSeen.set(k, v)
    for (const [k, v] of errs) cvErrors.set(k, v)
    for (const [k, v] of last) cvLast.set(k, Math.max(v, cvLast.get(k) ?? -Infinity))
    // what is known of agents Cetvel no longer lists goes, once there is much of it
    for (const m of [cvSeen, cvErrors, cvLast, cvHold] as Array<Map<string, unknown>>) if (m.size > 300) for (const k of m.keys()) if (!listed.has(k)) m.delete(k)
  }

  return { change, written }
}

/**
 * The session id changed in this process (/clear, resume): what was applied and seen of each outside agent goes, so
 * the next look applies the snapshot afresh and a run still at work sits down again without waiting for a new event.
 * The desks let go from the chat (cvHold) stay let go.
 */
function forgetCvApplied(): void {
  cvSeen.clear()
  cvErrors.clear()
  cvLast.clear()
  cvSig = ''
  cvMtime = 0
  cvSeq = -1
}

/** Cetvel stopped writing (or its file is gone): its own desks leave; the shell-call desks are the shell's. */
function cetvelGone($: $): void {
  cvSeen.clear()
  cvLive = new Set()
  changeWorkers($, (list, now) => {
    if (!list.some(w => w.id.startsWith('cv:') && w.endedAt === undefined && w.activity !== 'leaving')) return list

    return list.map(w => {
      if (!w.id.startsWith('cv:') || w.endedAt !== undefined || w.activity === 'leaving') return w

      return stoppedEnd(w, now, 'Hat kapandı', 'isci-coktu')
    })
  })
}

// Kadran's snapshot as last read (seatable agents only); empty while its file is missing, broken or stale
let cvKadran: CvAgent[] = []
let cvKadranFresh = false
// whose runs these are (sahiplik.ts): the process id of this chat's Claude host, this chat's own shell calls that
// start outside runs, the other chats' records of theirs, and what is remembered of the runs a Claude host launched
let ownHost: number | undefined
// the probe is settled (an answer, or HOST_TRIES failures); a failed one is asked again HOST_RETRY_MS on
let ownHostAsked = false
let ownHostBusy = false
let ownHostTries = 0
let ownHostRetryAt = 0
const HOST_TRIES = 5
const HOST_RETRY_MS = 60_000
let ownMine: Own[] = []
let ownMineLoaded = false
let ownOthers: Own[] = []
let ownReadAt = 0
const ownCache: OwnCache = new Map()
const claimMemo: ClaimMemo = new Map()
/** Another chat's run: no desk here. */
const foreignRun = (a: CvAgent): boolean => isForeign(a, ownMine, ownOthers, ownHost)
/**
 * A new run is whose it is only once a process look has seen it (the look is where its host shows): a rollout or a
 * Kadran line is there before that, and a desk seated too soon could be another chat's. It waits for a look, at most this long.
 */
const PLACE_MS = 16_000
const unplaced = (a: CvAgent, now: number): boolean => ownHost !== undefined && !a.claimed && a.depth === 0 && now < (a.startedAt ?? a.lastAt) + PLACE_MS
// the agents read from Codex's own session logs
let cvSig = ''
// (`read`: the file's time when it was last read; the desk's state follows the file's time of the moment)
const cxCache = new Map<string, { read: number; at: number; session?: CodexSession }>()
let cxRoot: string | null | undefined

// what is not there is looked for this often while nobody is about (any sign of life: at every look)
const CV_MISS_MS = 15_000
let cvMissAt = 0
/** Nobody did anything for two minutes: the looks that find nothing are spaced out. */
const isQuiet = (now: number): boolean => stretch(now - lastActiveAt) > 1

/** Where Kadran keeps ajanlar.json: Kadran first, then Cetvel (the old name, now a junction to it). */
async function cvFileOf($: $, now: number): Promise<{ path: string; stat: { size: number; mtimeMs: number } } | null> {
  if (cvFile) {
    const stat = await $.fs.stat(cvFile).catch(() => undefined)
    if (stat && stat.kind === 'file') return { path: cvFile, stat }
  } else if (now - cvMissAt < CV_MISS_MS && isQuiet(now)) return null
  const dirs: string[] = []
  const add = (d: string | undefined) => {
    if (d) dirs.push(d.replace(/\\/g, '/').replace(/\/$/, ''))
  }
  add(await $.env.get('KADRAN_DIZINI').catch(() => undefined))
  const base = await $.env.get('LOCALAPPDATA').catch(() => undefined)
  if (base) add(`${base}/Kadran`)
  add(await $.env.get('CETVEL_DIZINI').catch(() => undefined))
  if (base) add(`${base}/Cetvel`)
  for (const d of dirs) {
    const f = `${d}/ajanlar.json`
    const st = await $.fs.stat(f).catch(() => undefined)
    if (st && st.kind === 'file') {
      cvFile = f
      cvMtime = 0

      return { path: f, stat: st }
    }
  }
  // nothing there: the first spelling is where it will appear
  cvFile = undefined
  cvMissAt = now

  return null
}

const CX_OLD_MS = 30_000
let cxOldAt = 0

/** Codex's own session logs: the sessions written to lately, as agents. Only structure fields are read (codex.ts). */
async function scanCodex($: $, now: number): Promise<CvAgent[]> {
  if (cxRoot === undefined) {
    const given = await $.env.get('CODEX_HOME').catch(() => undefined)
    const home = (await $.env.get('USERPROFILE').catch(() => undefined)) ?? (await $.env.get('HOME').catch(() => undefined))
    const slash = (x: string) => x.replace(/\\/g, '/').replace(/\/$/, '')
    cxRoot = given ? `${slash(given)}/sessions` : home ? `${slash(home)}/.codex/sessions` : null
  }
  if (!cxRoot) return []
  const out: CvAgent[] = []
  const seen = new Set<string>()
  for (const [i, day] of dayFolders(now).entries()) {
    // yesterday's folder, with nothing going on in it, is looked at seldom while nobody is about
    if (i > 0 && now - cxOldAt < CX_OLD_MS && isQuiet(now)) continue
    const entries = await $.fs.list(`${cxRoot}/${day}`).catch(() => undefined)
    if (i > 0) cxOldAt = entries?.some(e => e.kind === 'file' && now - e.mtimeMs <= CX_LIST_MS) ? 0 : now
    if (!entries) continue
    for (const e of entries) {
      if (e.kind !== 'file' || now - e.mtimeMs > CX_LIST_MS) continue
      const id = rolloutId(e.name)
      if (!id) continue
      const key = `${day}/${e.name}`
      seen.add(key)
      let c = cxCache.get(key)
      // a changed file is read again at most every few seconds (a log of a long turn is a few MB)
      if (!c || (c.read !== e.mtimeMs && now - c.at >= CX_REREAD_MS)) {
        let session: CodexSession | undefined = c?.session
        if (e.size <= CX_READ_MAX) {
          const text = await $.fs.read(`${cxRoot}/${day}/${e.name}`).catch(() => undefined)
          if (typeof text === 'string') session = readRollout(text, id)
        }
        // too big to read (the engine reads at most 4 MiB), or unreadable: its name says who it is, the file's time when
        if (!session) {
          // (Codex's own configured model and effort stand in for what the log could not tell)
          const cfg = codexCfg.get('')
          session = {
            id,
            source: 'other',
            depth: 0,
            name: '',
            open: now - e.mtimeMs <= CX_WORK_MS,
            tools: 0,
            ...(cfg?.model ? { model: cfg.model } : {}),
            ...(cfg?.effort ? { effort: cfg.effort } : {}),
          }
        }
        c = { read: e.mtimeMs, at: now, session }
        cxCache.set(key, c)
      }
      if (!c.session) continue
      const one = codexAgent(c.session, e.mtimeMs, now)
      if (one) out.push(one)
    }
  }
  for (const k of cxCache.keys()) if (!seen.has(k)) cxCache.delete(k)

  return out
}

// —— runs that leave no file: the process list (codex exec, even --ephemeral; agy -p) and the Antigravity conversation files ——
const PROC_EVERY_MS = 8000
const PROC_SHARE_MS = 7000
// the look stops at 15 s (it takes 50 ms to 8 s); a claim on the shared file stands a little longer than that
const PROC_TIMEOUT_MS = 15_000
const PROC_CLAIM_MS = 20_000
const PROC_STALE_MS = 60_000
const AG_EVERY_MS = 5000
let procBusy = false
let procAt = 0
let procGoodAt = 0
let procFailUntil = 0
// (lookAgainIn: a dear look is spread out)
let procEvery = PROC_EVERY_MS
let procIsWin: boolean | undefined
// this chat just started an outside run, or one waits to be placed: looked at now and at the quick pace for a little while
let procHotUntil = 0
const PROC_HOT_MS = 20_000
const PROC_FAR_MS = 300_000
// the watched processes PowerShell last read (tasklist's signature) and what it found in them
let procSig: string | undefined
let procSigRows: ProcRow[] | undefined
let procList: CvAgent[] = []
const procTrack = newTrack()
let agAt = 0
let agList: CvAgent[] = []

/** Claims the look in the shared file (write, read back): false when another chat holds a fresh claim or wins the write. */
async function claimLook($: $, file: string, now: number): Promise<boolean> {
  try {
    const me = await chatOf($)
    const text = String((await $.fs.read(file).catch(() => '')) ?? '')
    const held = claimOf(text, now, PROC_CLAIM_MS)
    if (held && held.by !== me) return false
    await $.fs.write(file, withClaim(text, me, now))
    const back = claimOf(String((await $.fs.read(file).catch(() => '')) ?? ''), now, PROC_CLAIM_MS)

    return !back || back.by === me
  } catch {
    // a file that cannot be written: the look goes on without a claim (the 7 s share still spares most of them)
    return true
  }
}

/**
 * Looks at the process list, seldom, in the background: the answer is shared between chats through one small file
 * (the runs found, never a command line), so many chats cost one look. A failed look keeps the last answer for a
 * minute, then lets go of it.
 */
async function refreshProcesses($: $, now: number): Promise<void> {
  // (the process list is a PowerShell start: with nobody about it is looked at 2, 4 times less often, never less than every 32 s)
  const isHot = now < procHotUntil
  if (procBusy || now < procFailUntil || now - procAt < (isHot ? PROC_EVERY_MS : procEvery * Math.min(4, stretch(now - lastActiveAt)))) return
  procBusy = true
  procAt = now
  try {
    if (procIsWin === undefined) procIsWin = /windows/i.test((await $.env.get('OS').catch(() => undefined)) ?? '')
    if (!procIsWin) return
    const dir = await claudeDir($)
    const file = dir ? `${dir}/plugins/data/piksel-ofis/surec.json` : undefined
    const said = file ? String((await $.fs.read(file).catch(() => '')) ?? '') : ''
    const shared = said ? readSharedProcs(said, now, isHot ? PROC_SHARE_MS : sharedEvery(said, PROC_SHARE_MS, PROC_FAR_MS)) : undefined
    let found = shared
    if (!found) {
      // one look at a time across every chat: a fresh claim in the shared file is another chat's look under way
      if (file && !(await claimLook($, file, now))) return
      // tasklist first: nothing of ours running, or the very processes PowerShell already read, no PowerShell at all
      const quick = await Promise.all(TASKLIST_LOOKS.map(argv => $.process.run(argv, { timeoutMs: 5000 }))).catch(() => undefined)
      const sig = quick && quick.every(q => q.exitCode === 0) ? watchedSig(quick.map(q => q.stdout).join('\n')) : undefined
      if (sig === '') found = []
      else if (sig !== undefined && sig === procSig && procSigRows) found = agentsOfProcesses(procSigRows, await $.clock.now())
      else {
        const r = await $.process.run(PROCESS_ARGV, { timeoutMs: PROC_TIMEOUT_MS })
        if (r.exitCode !== 0) throw new Error('process list')
        const rows = readProcessRows(r.stdout)
        found = agentsOfProcesses(rows, await $.clock.now())
        procSig = sig
        procSigRows = rows
      }
      const at = await $.clock.now()
      procEvery = lookAgainIn(at - now, found.length > 0)
      if (file) await $.fs.write(file, JSON.stringify({ at, every: procEvery, agents: found })).catch(() => undefined)
    }
    procGoodAt = now
    procList = trackProcesses(procTrack, found, await $.clock.now())
  } catch {
    procFailUntil = now + 30_000
    if (now - procGoodAt > PROC_STALE_MS) {
      procList = []
      procTrack.live.clear()
      procTrack.gone.clear()
    }
  } finally {
    procBusy = false
  }
}

/** The Antigravity conversations being written to (files' last-write times only), seldom. */
async function scanAntigravity($: $, now: number): Promise<CvAgent[]> {
  if (now - agAt < AG_EVERY_MS * (agList.length === 0 && isQuiet(now) ? 4 : 1)) return agList
  agAt = now
  const home = (await $.env.get('USERPROFILE').catch(() => undefined)) ?? (await $.env.get('HOME').catch(() => undefined))
  if (!home) return (agList = [])
  const root = home.replace(/[\\]/g, '/').replace(/[/]$/, '')
  const one = async (sub: string) =>
    ((await $.fs.list(`${root}/.gemini/${sub}/conversations`).catch(() => [])) as Array<{ name: string; kind: string; mtimeMs: number }>).filter(e => e.kind === 'file')
  const printRuns = procList.filter(a => a.platform === 'antigravity' && a.status === 'calisiyor').length
  agList = agentsOfConversations(await one('antigravity'), await one('antigravity-cli'), printRuns, now)

  return agList
}

/** Codex's own configured model and effort stand in for what a `codex exec` run without -m did not say. */
function withCodexConfig(list: readonly CvAgent[]): CvAgent[] {
  const cfg = codexCfg.get('')
  if (!cfg) return list.slice()

  return list.map(a => (a.platform === 'codex' && !a.model && cfg.model ? { ...a, model: cfg.model, ...(a.effort || !cfg.effort ? {} : { effort: cfg.effort }) } : a))
}

/**
 * Whose outside runs these are (sahiplik.ts): this chat's host process (asked once; none found, or no PowerShell,
 * leaves only the book to decide), this chat's own records from before a reload, and the other chats' records (a few
 * small files, read at most every couple of seconds).
 */
async function refreshOwn($: $, now: number, isNeeded: boolean): Promise<void> {
  // (asked only once there is an outside run to place: the probe is a PowerShell start, and most chats never need it)
  if (isNeeded && !ownHostAsked && !ownHostBusy && now >= ownHostRetryAt) {
    // asked again on a failure (a slow WMI, a timeout): one failed probe never leaves the office's lifetime to the book alone
    ownHostBusy = true
    ownHostTries++
    let sure = false
    try {
      if (procIsWin === undefined) procIsWin = /windows/i.test((await $.env.get('OS').catch(() => undefined)) ?? '')
      if (procIsWin) {
        const r = await $.process.run(HOST_ARGV, { timeoutMs: PROC_TIMEOUT_MS })
        // an answer, a process id or none (no claude above): settled
        if (r.exitCode === 0) {
          ownHost = readHostPid(r.stdout)
          sure = true
        }
      } else sure = true
    } catch {
      ownHost = undefined
    } finally {
      ownHostBusy = false
    }
    if (sure || ownHostTries >= HOST_TRIES) ownHostAsked = true
    else ownHostRetryAt = now + HOST_RETRY_MS
  }
  const dir = await ownDir($)
  if (!dir) return
  if (!ownMineLoaded) {
    ownMineLoaded = true
    const text = await $.fs.read(`${dir}/${ownFileName(await chatOf($))}`).catch(() => '')
    ownMine = pruneOwn(ownMine.concat(parseOwn(String(text ?? ''))), now)
  }
  if (!isNeeded || now - ownReadAt < OWN_READ_MS) return
  ownReadAt = now
  ownOthers = await loadOthers($, dir, await chatOf($), now, ownCache).catch(() => ownOthers)
}

/** A shell call of this chat that starts an outside run: when and which platform go in this chat's file (never the command). */
async function noteOwnCall($: $, ext: { cli: string; profile?: string }): Promise<void> {
  const v = viaOfCall(ext)
  if (!v) return
  const now = await $.clock.now()
  ownMine = pruneOwn(ownMine.concat({ v, t: now }), now)
  procHotUntil = now + PROC_HOT_MS
  const dir = await ownDir($)
  if (dir) await saveOwn($, dir, await chatOf($), ownMine)
}

/** Looks at Kadran's file (read only when its time changed) and Codex's own logs: applied only when the result changed. */
async function pollCetvel($: $): Promise<void> {
  const now = await $.clock.now()
  const found = await cvFileOf($, now)
  const file = found?.path ?? null
  let seq = cvSeq
  if (!found) {
    cvKadran = []
    cvFresh = 0
    cvMtime = 0
    seq = -1
  } else {
    const { path, stat } = found
    if (stat.mtimeMs !== cvMtime) {
      cvMtime = stat.mtimeMs
      // (a file past 2 MB is no snapshot of a few dozen runs: it is not read into memory at all)
      const snap = stat.size <= CV_MAX_BYTES ? readSnapshot(String(await $.fs.read(path).catch(() => ''))) : undefined
      // half written or another format: wait for the next write
      if (snap) {
        cvFresh = Math.max(snap.at, stat.mtimeMs)
        // the Claude loops of other chats are not this chat's team
        cvKadran = snap.agents.filter(isSeatable)
        seq = snap.seq
      }
    }
  }
  // no fresh write for a while: Kadran has stopped, its desks are let go
  cvKadranFresh = file !== null && cvFresh > 0 && now - cvFresh <= CV_STALE_MS
  if (!cvKadranFresh) cvKadran = []
  const seenRollouts = await scanCodex($, now).catch(() => [] as CvAgent[])
  void refreshProcesses($, now).catch(() => undefined)
  const seenChats = await scanAntigravity($, now).catch(() => [] as CvAgent[])
  // a run a Claude host launched is that host's whichever way it is seen (its process, a rollout, Kadran's list, a
  // conversation file): the process alone knows its host, so its claim and host are carried to the others
  const seenProcs = withCodexConfig(procList)
  // (the other chats' records are read only while there is an outside run to place)
  await refreshOwn($, now, cvKadran.length + seenRollouts.length + seenProcs.length + seenChats.length > 0).catch(() => undefined)
  // (with no host known for this chat a claim says nothing of whose it is: the runs stay as they were seen)
  const carry = (list: readonly CvAgent[]): CvAgent[] => (ownHost === undefined ? list.slice() : carryClaim(list, seenProcs, claimMemo, now))
  const kadran = carry(cvKadran)
  const rollouts = carry(seenRollouts)
  // a run Kadran or a rollout already lists is that one's, not seated twice
  const rich = kadran.concat(rollouts)
  const procs = dropDuplicated(seenProcs, rich)
  const conversations = carry(dropDuplicated(seenChats, rich))
  const own = [...rollouts, ...procs, ...conversations]
  const have = cvKadranFresh || own.length > 0
  if (!have) {
    if (cvSeq >= 0 || cvSig !== '') {
      cvSeq = -1
      cvSig = ''
      cvMtime = 0
      cetvelGone($)
    }
    return
  }
  const agents = mergeAgents(kadran, own)
  // (whose a run is can change with nothing else changing: a claim, a host, a record of another chat's call)
  const whose = `${agents.map(a => (a.claimed ? `${a.id}:${a.host ?? 0}` : '')).join(',')}|${ownHost ?? 0}|${ownOthers.length}:${ownOthers[ownOthers.length - 1]?.t ?? 0}|${ownMine.length}`
  // a run waiting for a look to place it: the look is asked for now, and the agents are weighed again as the wait runs out
  const waiting = agents.some(a => unplaced(a, now))
  if (waiting) {
    procAt = 0
    procHotUntil = Math.max(procHotUntil, now + PROC_EVERY_MS)
  }
  const sig = `${cvKadranFresh ? seq : -1}|${own.map(cvKey).join(';')}|${whose}|${waiting ? Math.floor(now / 4000) : ''}`
  if (sig === cvSig) return
  cvSig = sig
  cvSeq = Math.max(seq, 0)
  cvLive = new Set(agents.filter(a => !isFinished(a.status)).map(a => a.id))
  const { change, written } = cetvelChange({ at: now, seq: cvSeq, agents })
  changeWorkers($, change, written)
}

// —— the resource guard: what runs in the background stretches when nobody is looking, and what is kept is bounded ——
// Every recurring job hangs on ONE adaptive timer (`startLoops`): it wakes every second while the office is in use,
// then every 2 and 4 seconds as it stays idle, and `gate` lets each job's work run only as often as its own period
// x 1, 2, 4, 8 allows by how long nobody did anything (kaynak.ts). A sign of life (a change in the office, a desk
// still at work, a pane drawn) puts every period back, and wakes the timer within a second.
const LOOP_PERIODS = {
  tick: 2000,
  // outside agents (Kadran, Codex, Antigravity): looked for every 2 s whatever the idleness (a stat and a few listings,
  // so a desk shows within 3 s of Kadran writing it); the costly part, the process list, stretches on its own
  // (refreshProcesses)
  cetvel: [2000, 1],
  paint: 1000,
  theme: [4000, 4],
  // (whether the Meters tab is open is asked this often; `syncCosts` keeps its own, longer time)
  costs: [15_000, 1],
} as const
const gate = makeGate(LOOP_PERIODS)
// nobody can see the pane: the team is told by its events, so the looks that only keep the picture true run this seldom
const HIDDEN_PERIODS = { tick: 30_000, cetvel: 60_000, paint: 4000, theme: 5 * MIN } as const
const hiddenGate = makeGate({ tick: [HIDDEN_PERIODS.tick, 2], cetvel: [HIDDEN_PERIODS.cetvel, 2], paint: [HIDDEN_PERIODS.paint, 8], theme: [HIDDEN_PERIODS.theme, 1] })
let lastActiveAt = 0
// when the pane was last drawn: a pane nobody has drawn for this long is taken for hidden (paint slows to a quarter)
// (a chat that has just begun counts as seen: its pane is about to open)
let paneSeenAt = 0
const PANE_HIDDEN_MS = 120_000
// the engine's own word on it, asked now and then: an idle office is seldom drawn, yet in full view
let paneShown = false
let paneAskedAt = 0
const PANE_ASK_MS = 10_000
const isPaneHidden = (at: number): boolean => !paneShown && at - paneSeenAt > PANE_HIDDEN_MS
async function askPane($: $, at: number): Promise<void> {
  if (at >= paneAskedAt && at - paneAskedAt < PANE_ASK_MS) return
  paneAskedAt = at
  // (not shown says nothing by itself: how long ago it was drawn decides then)
  paneShown = await $.ui
    .panes()
    .then(l => l.some(p => p.id === PANE && p.isPlaced && p.isShown))
    .catch(() => false)
}
let loopTimers: Array<{ cancel: () => void }> = []
let master: { cancel: () => void } | undefined
let masterDueAt = 0
// bumped by every start: a wake from an older start never arms the timer again
let loopGen = 0

/** Something happened in the office: the background goes back to its own pace, and a sleeping timer is woken. */
function touch($: $, at: number): void {
  if (at > lastActiveAt) lastActiveAt = at
  if (master && masterDueAt - at > 1500) {
    masterDueAt = at + 1000
    armMaster($, 1000, loopGen)
  }
}

function armMaster($: $, delayMs: number, gen: number): void {
  try {
    master?.cancel()
  } catch {
    // already fired
  }
  try {
    master = $.clock.after(delayMs, () => void runMaster($, gen).catch(() => undefined))
  } catch {
    master = undefined
  }
}

const JOBS = ['tick', 'cetvel', 'paint', 'theme', 'costs'] as const satisfies ReadonlyArray<keyof typeof LOOP_PERIODS>

/** One job's work (each a named function called out in the open: the engine reads which `$` calls a hook makes). */
function runJob($: $, name: (typeof JOBS)[number]): Promise<unknown> | void {
  switch (name) {
    case 'tick':
      return tick($)
    // Cetvel's outside agents (Codex, Antigravity, HARICI and their subagents), when its file is there
    case 'cetvel':
      return pollCetvel($)
    case 'paint':
      return paint($)
    case 'theme':
      // (the band's forecast rides on the same slow beat: a small file read)
      return Promise.all([syncTheme($), syncBandPace($)]).then(() => undefined)
    case 'costs':
      return syncCosts($)
  }
}
async function runMaster($: $, gen: number): Promise<void> {
  let wait = 1000
  try {
    const at = await $.clock.now()
    const idle = at - lastActiveAt
    // (its answer serves the next wake)
    void askPane($, at)
    const isHidden = isPaneHidden(at)
    for (const job of JOBS) {
      if (isHidden ? job === 'costs' || !hiddenGate.due(job, at, idle) : !gate.due(job, at, idle)) continue
      if (job === 'costs' && (await read($, prefsA)).tab !== 'sayac') continue
      void Promise.resolve(runJob($, job)).catch(err => note($, `iş: ${job}`, err))
    }
    wait = 1000 * Math.min(4, isHidden ? 4 : stretch(idle))
    masterDueAt = at + wait
  } finally {
    if (gen === loopGen) armMaster($, wait, gen)
  }
}

function stopLoops(): void {
  loopGen++
  for (const t of [...loopTimers, ...(master ? [master] : [])]) {
    try {
      t.cancel()
    } catch {
      // already stopped
    }
  }
  loopTimers = []
  master = undefined
  masterDueAt = 0
}

function startLoops($: $): void {
  stopLoops()
  gate.reset()
  armMaster($, 1000, loopGen)
  masterDueAt = 0
  // memory and disk housekeeping: cheap when there is nothing to do (each folder's mark keeps the sweep to a day)
  try {
    loopTimers.push($.clock.every(30 * MIN, () => void housekeeping($).catch(() => undefined)))
  } catch {
    // the next start tries again
  }
}
/** The maps that fill as the office works, each kept to its newest entries (insertion order = age). */
function trimMemory(): void {
  for (const m of [
    repeatTrack,
    toolErrRing,
    failStreak,
    seenToolFail,
    answeredAt,
    seenModel,
    learned,
    wfHints,
    gone,
    extGroups,
    wfRuns,
    signAt,
    pulse,
    pulseSeen,
    callStart,
    cvSeen,
    cvErrors,
    cvLast,
    cvHold,
  ] as Array<Map<string, unknown>>)
    capMap(m, 600)
  capMap(thinking, 100)
  capMap(cxCache, 200)
  capMap(codexCfg, 20)
  capSet(warned, 200)
  capSet(liveTasks, 600)
}

/** Rotation: this office's own data folder (the folder shared with the band is the band's to clean). */
const OWN_RULES: readonly SweepRule[] = [
  // a half-written file a dead process left behind (the cost cache is replaced through one)
  { match: /\.tmp$/, maxAgeMs: HOUR },
  // the cost scan's lock: a scan never runs longer than 12 minutes
  { match: /\.kilit$/, maxAgeMs: 15 * MIN },
  // a chat's book of the outside runs it started (its records expire in 20 minutes; the file of a chat long gone goes)
  { match: /^sahiplik\.[\w.-]+\.json$/, maxAgeMs: 24 * HOUR },
]
let ownDirCache: string | undefined
async function ownDir($: $): Promise<string | undefined> {
  if (ownDirCache) return ownDirCache
  const dir = await claudeDir($)
  ownDirCache = dir ? `${dir}/plugins/data/piksel-ofis` : undefined

  return ownDirCache
}

async function housekeeping($: $): Promise<void> {
  const now = await $.clock.now()
  trimMemory()
  const dir = await ownDir($)
  if (dir) await sweepIfDue($, dir, OWN_RULES, now)
}

/** The pane is being drawn at `at`: true when nobody had drawn it for a while (the background was at its slow pace, and catches up at once). */
export function paneSeen($: $, at: number): boolean {
  const wasHidden = isPaneHidden(at)
  paneSeenAt = at
  if (wasHidden) {
    gate.reset()
    hiddenGate.reset()
    if (master) armMaster($, 50, loopGen)
  }

  return wasHidden
}

/** Another conversation in the same process: the old one's team, feed, talks and figures go; agents still at work sit down again from the engine's list. */
async function freshOffice($: $): Promise<void> {
  forgetCvApplied()
  clearCalls()
  for (const m of [
    repeatTrack,
    toolErrRing,
    failStreak,
    seenToolFail,
    answeredAt,
    thinking,
    seenModel,
    learned,
    wfHints,
    gone,
    extGroups,
    wfRuns,
    signAt,
    pulse,
    pulseSeen,
    callStart,
  ] as Array<Map<string, unknown>>)
    m.clear()
  liveTasks.clear()
  lastWf = undefined
  lastRun = undefined
  turnActive = false
  answered = false
  doneTimer?.cancel()
  sessionStatus = undefined
  pendingWorkers = []
  pendingAfter = []
  // (a write under way lands first)
  await flushing
  const now = await $.clock.now()
  await update($, workersA, () => [newBoss(now, BOSS.name)])
  await update($, turnA, () => ({ ...DURUM.turn.ilk }))
  await update($, breakdownA, () => null)
  await update($, usageA, u => ({ ...u, ctxPct: undefined, ctxTokens: undefined, history: undefined, usd: undefined }))
  await update($, costsA, c => ({ ...c, chat: {} }))
  costAt = 0
}

/** The desktop app's own language, from the settings file the theme is read from ('tr-TR'); asked only while none is chosen. */
async function uygulamaDili($: $): Promise<unknown> {
  const path = await themeFileOf($)
  const raw = path ? await $.fs.read(path).catch(() => undefined) : undefined

  return raw === undefined ? undefined : (JSON.parse(String(raw)) as { locale?: unknown }).locale
}

/** Every hook that watches Claude work and keeps the office's state; the drawing reads the atoms above. */
export function algilama(on: On, options: Parameters<Register>[1]): void {
  on('session.start', async ($, e, next) => {
    const result = await next(e)
    // the store's file first, if a write cut short broke it: nothing below could be read or kept
    if ((await onar($, await $.clock.now()).catch(() => 'tamam')) === 'sonra') $.clock.after(5000, () => void $.clock.now().then(at => onar($, at)).catch(() => undefined))
    // the language and the motion chosen in any chat hold in this one
    await loadTercih($, () => uygulamaDili($))
    await defteriYukle($).catch(() => undefined)
    // the same process under a new id: another conversation, with a team of its own
    const was = chat
    if (was !== undefined && (await chatOf($)) !== was) await freshOffice($)
    const now = await $.clock.now()
    turnActive = false
    clearCalls()
    await update($, workersA, list =>
      list.some(w => w.id === 'boss') ? list.map(w => (w.id === 'boss' ? { ...w, name: BOSS.name } : w)) : [newBoss(now, BOSS.name), ...list],
    )
    changeWorkers($, (list, at) => list.map(w => ({ ...w, act: clearLoops(w.act, 'api', at, true).state })))
    await $.command.register({
      name: 'ofis',
      description: sec(
        'Claude Ofis panelini açar: kim ne yapıyor, takılan var mı, seni bekleyen var mı. Claude Code içinde çalışan bir mod; ayrı uygulama değil. "demo 12" gösteri yapar, token harcamaz.',
        'Opens the Claude Office pane: who is doing what, who is stuck, who waits for you. A mod that runs inside Claude Code, not a separate app. "demo 12" plays a demo and spends no tokens.',
        'Öffnet das Claude-Büro: wer woran arbeitet, wer festhängt, wer auf dich wartet. Ein Mod in Claude Code, keine eigene App. "demo 12" zeigt eine Vorführung, ohne Tokens.',
        'Abre la oficina de Claude: quién hace qué, quién está atascado, quién te espera. Un mod dentro de Claude Code, no una app aparte. "demo 12" hace una demostración sin gastar tokens.',
        'Ouvre le bureau Claude : qui fait quoi, qui bloque, qui t’attend. Un mod dans Claude Code, pas une appli à part. "demo 12" lance une démo, sans dépenser de tokens.',
      ),
      argumentHint: `[demo [1-${EN_COK}] | demo ${tx('dur', 'stop')}]`,
      // it only opens a pane: no need to wait for the turn to end
      immediate: true,
    })
    touch($, now)
    paneSeenAt = now
    // every recurring job on one adaptive timer, made afresh (a second `session.start`, a /clear, never doubles them)
    startLoops($)
    $.clock.after(500, () => void pollCetvel($).catch(() => undefined))
    void readClaudeWindow($).catch(() => undefined)
    // the theme may have changed in the app
    await syncTheme($)
    // codex's own config: the model and effort of a `codex exec` run without -m
    void loadCodexCfg($).catch(() => undefined)
    // the daily rotation of what the office keeps on disk, a little after the opening
    $.clock.after(40_000 + Math.floor(Math.random() * 20_000), () => void housekeeping($).catch(() => undefined))
    const surfaces = await $.session.surfaces()
    if (options.otomatikAc !== false && surfaces.some(s => s === 'desktop' || s === 'vscode')) {
      void $.ui.open({ id: PANE, title: TITLE })
    }
    try {
      const usage = await $.session.usage()
      // the session's own start, not the moment the office opened
      await update($, usageA, u => ({
        ...u,
        ctxPct: usage.context.percent,
        ctxTokens: usage.context.tokens,
        ctxWindow: usage.context.window,
        limits: usage.rateLimits.map(l => ({ kind: l.kind, pct: l.percentUsed, resetsAt: l.resetsAt })),
        usd: usage.cost?.usd,
        at: now,
        history: usage.context.percent === undefined ? u.history : withHistory(u.history, usage.context.percent),
      }))
      const samples = await syncSamples(
        $,
        usage.rateLimits.map(l => ({ kind: l.kind, pct: l.percentUsed, resetsAt: l.resetsAt })),
        now,
      )
      await update($, usageA, u => ({ ...u, samples }))
      const fivePct = usage.rateLimits.find(l => l.kind === 'five_hour')?.percentUsed ?? 0
      const weekPct = usage.rateLimits.find(l => l.kind === 'seven_day')?.percentUsed ?? 0
      patch($, 'boss', (w, at) => {
        let act = clearLoops(clearLoops(w.act, ['giris-gerek', 'sikistirma'], at, false).state, 'api', at, false).state
        if (fivePct < 100) act = clearLoops(act, ['kota-oturum'], at, false).state
        if (weekPct < 100) act = clearLoops(act, ['kota-haftalik'], at, false).state
        return { act }
      })
    } catch {
      // Figures arrive with the first measurement instead.
    }

    return result
  })

  // /clear, /resume, /branch: the process goes on under another conversation (`session.start` is not raised for it). A
  // rewind keeps the conversation's id, and its office.
  on('session.load', async ($, e, next) => {
    const was = await chatOf($)
    try {
      return await next(e)
    } finally {
      // (a swap can stand although the call rejects: the bound conversation's own id decides)
      if ((await chatOf($)) !== was) await freshOffice($).catch(err => note($, 'yeni sohbet', err))
    }
  }).catch(($, e, next) => next(e))

  // the engine's own word on whether anyone waits for you: a wait no other event reported is shown, and one that is
  // over ends whatever event was missed
  on('session.state', async ($, e, next) => {
    const at = await $.clock.now()
    const was = sessionStatus
    sessionStatus = e.status
    if (e.status === 'waiting') {
      const kind =
        e.waitingFor === 'input needed' ? ('soru' as const) : e.waitingFor === 'permission prompt' || e.waitingFor === 'sandbox request' ? ('izin' as const) : undefined
      if (kind && !anyAsk()) {
        askSomewhere(kind, at)
        settle($)
      }
    } else if (was === 'waiting' && answerAll(at)) settle($)
    void update($, turnA, t => (t.status === e.status ? t : { ...t, status: e.status })).catch(() => undefined)

    return next(e)
  }).catch(($, e, next) => next(e))

  on('command.run', { command: 'ofis' }, async ($, e) => {
    const k = komutOf(e.args)
    if (k.tur === 'yardim')
      return { text: sec('Kullanım: /ofis, /ofis demo 40, /ofis demo dur', 'Usage: /ofis, /ofis demo 40, /ofis demo stop', 'So geht es: /ofis, /ofis demo 40, /ofis demo stop', 'Uso: /ofis, /ofis demo 40, /ofis demo stop', 'Utilisation : /ofis, /ofis demo 40, /ofis demo stop') }
    if (k.tur === 'dur') {
      const vardi = (await read($, gosteriA)) !== null
      await update($, gosteriA, () => null)
      await paint($).catch(() => undefined)

      return { text: vardi ? sec('Gösteri bitti.', 'The demo is over.', 'Die Vorführung ist zu Ende.', 'La demostración terminó.', 'La démo est terminée.') : sec('Süren gösteri yok.', 'No demo is running.', 'Es läuft keine Vorführung.', 'No hay ninguna demostración en marcha.', 'Aucune démo en cours.') }
    }
    if (k.tur === 'basla') {
      const bas = await $.clock.now()
      // the demo never hides real work: an agent on the job or a question for you comes first
      if (gercekVar(await read($, workersA), bas))
        return { text: sec('Şu an gerçek ajanlar çalışıyor, biri seni bekliyor ya da limit veya giriş uyarısı var; gösteri bunu gizlerdi. Sonra yeniden dene.', 'Real agents are at work, someone waits for you, or there is a limit or sign-in notice; a demo would hide it. Try again later.', 'Gerade arbeiten echte Agenten, jemand wartet auf dich, oder es gibt einen Hinweis zu Limit oder Anmeldung; die Vorführung würde das verdecken. Versuch es später noch einmal.', 'Hay agentes de verdad trabajando, alguien te espera o hay un aviso de límite o de inicio de sesión; la demostración lo taparía. Prueba más tarde.', 'De vrais agents travaillent, quelqu’un t’attend ou il y a un avis de limite ou de connexion ; la démo le cacherait. Réessaie plus tard.') }
      await update($, gosteriA, () => ({ n: k.n, bas }))
      $.clock.after(GOSTERI_MS, () => void update($, gosteriA, g => (g?.bas === bas ? null : g)).then(() => paint($)).catch(() => undefined))
      void paint($).catch(() => undefined)
      const yer = await $.ui.open({ id: PANE, title: TITLE })
      if (yer.isPlaced)
        return { text: sec(`Gösteri başladı: ${k.n} uydurma ajan, en çok 3 dakika. Token harcamaz. Bitirmek için: /ofis demo dur`, `Demo running: ${k.n} made-up agents, 3 minutes at most. It spends no tokens. To end it: /ofis demo stop`, `Vorführung läuft: ${k.n} erfundene Agenten, höchstens 3 Minuten. Sie kostet keine Tokens. Beenden: /ofis demo stop`, `Demostración en marcha: ${k.n} agentes inventados, 3 minutos como mucho. No gasta tokens. Para terminarla: /ofis demo stop`, `Démo lancée : ${k.n} agents inventés, 3 minutes au plus. Elle ne dépense aucun token. Pour l’arrêter : /ofis demo stop`) }
    }
    const placed = await $.ui.open({ id: PANE, title: TITLE })

    return {
      text: placed.isPlaced
        ? tx('Claude Ofis paneli açıldı.', 'The Claude Office pane is open.')
        : sec(`Panel açılamadı: ${placed.reason}`, `The pane could not open: ${placed.reason}`, `Das Büro ließ sich nicht öffnen: ${placed.reason}`, `No se pudo abrir la oficina: ${placed.reason}`, `Impossible d’ouvrir le bureau : ${placed.reason}`),
    }
  })

  on('turn.start', async ($, e, next) => {
    const id = workerId(e.agentId)
    if (id === 'boss') {
      turnActive = true
      answered = false
      dropAsks('boss')
      const now = await $.clock.now()
      await update($, turnA, ({ doneAt: _done, ...t }) => ({ ...t, active: true, startedAt: now, steps: 0, turns: t.turns + 1 }))
      patch($, 'boss', (_w, at) => ({
        activity: 'thinking',
        think: 'general',
        since: at,
        streamAt: undefined,
        bubble: pick(QUIPS.turn, String(at)),
        detail: '',
      }))
    } else {
      // a new run of its loop: one that had finished was woken (a message, a hook that sent it back to work)
      answeredAt.delete(id)
      gone.delete(id)
      signAt.set(id, await $.clock.now())
      changeWorkers($, (list, at) =>
        list.map(w =>
          w.id !== id || w.activity === 'leaving' || w.stopped
            ? w
            : { ...(w.endedAt === undefined ? w : atWorkAgain(w)), activity: 'thinking' as const, since: at, streamAt: undefined },
        ),
      )
    }

    return next(e)
  }).catch(($, e, next) => next(e))

  on('turn.step', async function* ($, e, next) {
    const id = workerId(e.agentId)
    signAt.set(id, await $.clock.now())
    answeredAt.delete(id)
    // it goes on: what it waited for with no call of its own has been answered
    if (dropLoose(id)) settle($)
    // a step begun after its end (a hook on its stop sent it back to work) is work again
    if (id !== 'boss')
      changeWorkers($, list =>
        list.some(w => w.id === id && w.endedAt !== undefined && !w.stopped && w.activity !== 'leaving')
          ? list.map(w => (w.id === id ? { ...atWorkAgain(w), activity: 'thinking' as const } : w))
          : list,
      )
    const effort = normEffort(e.effort)
    if (id === 'boss') {
      void update($, turnA, t => ({ ...t, steps: t.steps + 1, model: e.model, effort: effort ?? t.effort })).catch(() => undefined)
    }
    // the desk shows what this loop runs on: learned only when it changed (kept for a loop not seated yet)
    const seen = `${e.model}|${effort ?? ''}`
    if (e.model && seenModel.get(id) !== seen) {
      seenModel.set(id, seen)
      learnModel($, id, { model: e.model, effort, from: 'step' })
    }
    thinking.set(id, { text: '', pushedAt: 0, textSeen: false })
    const stream = next(e)
    let finished = false
    try {
      for (;;) {
        const step = await stream.next()
        if (step.done) {
          finished = true
          try {
            stepEnded($, id, step.value)
          } catch {
            // Watching never stands in the model's way.
          }

          return step.value
        }
        try {
          observeChunk($, id, step.value)
        } catch {
          // As above.
        }
        yield step.value
      }
    } finally {
      if (!finished) await stream.return(undefined as never)
    }
  })

  on('tool.call', async ($, e, next) => {
    const id = workerId(e.agentId)
    const input = e as unknown as Record<string, unknown>
    const tool = String(e.tool)
    const r = readTool(tool, input)
    const callAt = await $.clock.now()
    signAt.set(id, callAt)
    answeredAt.delete(id)
    // a call of its own is the answer to what it waited for; an agent's also ends the wait the boss mirrored for it
    if (dropLoose(id, true) && id !== 'boss') dropMirror()
    openCall(id, e.tool_use_id, tool, r, input, callAt)
    const isShell = tool === 'Bash' || tool === 'PowerShell'
    // a codex / gemini / agy run: an outside worker takes a desk for it (the command is never kept)
    const ext = isShell ? readExternal(typeof input.command === 'string' ? input.command : '') : undefined
    // the call goes in this chat's book (platform and time only): another chat's office will not seat the run it starts
    if (ext) void noteOwnCall($, ext).catch(() => undefined)
    const extId = `ext:${e.tool_use_id}`
    const description = typeof input.description === 'string' ? input.description : ''
    const isWrite = tool === 'Edit' || tool === 'Write' || tool === 'MultiEdit' || tool === 'NotebookEdit'
    // what the call is for, as its activity (the path, the command and the text stay in this function)
    const facts = toolFacts(tool, input, Boolean(ext))
    // a TodoWrite list: its items done out of all
    const plan = tool === 'TodoWrite' ? planOf(input) : undefined
    // a Workflow call: its agent() options say what its agents run on (agent.spawn finds it by this call's id)
    let resumes: { runId: string; before: ReadonlySet<string> } | undefined
    if (tool === 'Workflow') {
      // a resume starts the run over: its last attempt's agents hand over to the new ones, once the call went through
      if (typeof input.resumeFromRunId === 'string' && input.resumeFromRunId) {
        const runId = input.resumeFromRunId
        resumes = { runId, before: new Set((await read($, workersA).catch(() => [] as Worker[])).filter(w => w.runId === runId).map(w => w.id)) }
      }
      let script = typeof input.script === 'string' ? input.script : ''
      if (!script && typeof input.scriptPath === 'string') script = String(await $.fs.read(input.scriptPath).catch(() => ''))
      const hint = workflowHint(script.slice(0, 200_000), Date.now())
      wfHints.set(e.tool_use_id, hint)
      if (wfHints.size > 50) for (const k of wfHints.keys()) if (wfHints.size > 40) wfHints.delete(k)
      lastWf = hint
    }
    // a codex run on a profile: its file says the model and effort when the command does not
    if (ext?.cli === 'codex') {
      await loadCodexCfg($)
      if (ext.profile) await loadCodexCfg($, ext.profile)
    }
    // #41: aynı araç + aynı girdi üst üste 5 kez; bekleme/yoklama çağrısı sayılmaz (ama farklı çağrıdır: çarkı durdurur)
    const poll = isPollCall(tool, input)
    const callSig = poll ? '' : sigHash(tool, input)
    const prevRep = repeatTrack.get(id)
    const repCount = !poll && prevRep?.sig === callSig ? prevRep.count + 1 : 1
    repeatTrack.set(id, { sig: callSig, count: poll ? 0 : repCount })
    // an agent the office has not met: the engine's list says what it is for, and its duty (its room) holds from then on
    const isMet = id === 'boss' || (await read($, workersA)).some(w => w.id === id)
    const listedAs = isMet
      ? undefined
      : await $.agent
          .list()
          .then(l => l.find(x => x.id === id))
          .catch(() => undefined)
    changeWorkers($, (list, now) => {
      let all = list
      if (!all.some(w => w.id === id) && id !== 'boss') {
        // An agent that started before the office knew it (a workflow's agents, one from before a reload):
        // seated now, at its desk already; what it runs on comes from what was learned, else the workflow's
        // options, and it looks like its parent's family until its own step says (never a bare dash)
        const index = nextHire(all)
        const wf = recentWf(now)
        let w: Worker = {
          id,
          n: index,
          name: '',
          role: 'Ajan',
          task: PRESEATED,
          color: TEAM_COLORS[index % TEAM_COLORS.length] as string,
          seat: packIndex(all),
          activity: 'thinking',
          bubble: '',
          detail: '',
          tools: 0,
          tokensOut: 0,
          since: now,
          // already at its desk: no walk in from the door
          joinedAt: now - ARRIVAL_WINDOW_MS - 1000,
          kind: 'agent',
          parentId: 'boss',
          ...(listedAs ? { duty: dutyFor({ type: listedAs.type, task: listedAs.description }) } : {}),
        }
        for (const l of [wf ? { model: wf.model, effort: wf.effort, from: 'workflow', at: wf.at } : undefined, learned.get(id)]) if (l) w = withModel(w, l) ?? w
        // seated while a workflow runs: one of its agents (its spawn, if it comes, says which one)
        if (lastRun && now - lastRun.at < WF_HINT_MS) {
          w.runId = lastRun.runId
          w.taskId = lastRun.taskId
        }
        if (!w.model) {
          const guess = guessOf(all, 'boss')
          if (guess) w.guess = guess
        }
        gone.delete(id)
        all = all.concat(retitle(w, all, true))
      }

      return all.map(w => {
        if (w.id !== id || w.activity === 'leaving') return w
        // a finished worker that calls a tool is at work again (its end came early, or it was woken): what ended it goes too
        const back = w.endedAt !== undefined ? atWorkAgain(w) : w
        // the monitor shows the real work: a file name, a command's kind, a site; never the command or a path
        const moved: Worker = {
          ...back,
          activity: r.activity,
          site: r.site,
          tool,
          bubble: r.bubble,
          detail: r.detail,
          since: now,
          streamAt: undefined,
          tools: w.tools + 1,
          screen: { ...r.screen, at: now },
        }
        if (isWrite) {
          moved.writes = (w.writes ?? 0) + 1
        }
        if (plan && w.id !== 'boss') moved.plan = plan
        // its activity: a new one only when it comes twice (no flicker); a one-off plays from now
        const hadRepeat = back.act?.loops?.some(l => l.id === 'sonsuz-dongu') ?? false
        let baseAct = back.act
        if (repCount === 1 && hadRepeat) baseAct = clearLoops(baseAct, ['sonsuz-dongu'], now, true).state
        const p = pickActivity({ ...facts, teamFailed: all.some(x => x.activity === 'failed' && x.endedAt !== undefined) }, w.trail ?? [], e.tool_use_id, now)
        let nextAct = applyPick(baseAct, p, now)
        if (repCount >= 5) nextAct = applyLoop(nextAct, { id: 'sonsuz-dongu', at: now }, now)
        moved.act = nextAct
        const trail = pushMark(w.trail, p.mark)
        if (trail.length > 0) moved.trail = trail

        // its title follows what it does, once the same work comes twice
        return retitle(moved, all)
      })
    })
    // the boss's plan goes on the whiteboard
    if (plan && id === 'boss') void update($, turnA, t => ({ ...t, plan })).catch(() => undefined)
    // an outside CLI started from any loop (a workflow agent's too) takes a desk of its own, under that loop
    if (ext) hireExternal($, { id: extId, parentId: id, ext, description })

    if (isShell && e.tool_use_id) {
      await readShellEnv($).catch(() => undefined)
      callStart.set(e.tool_use_id, callAt)
      if (callStart.size > 200) for (const k of callStart.keys()) if (callStart.size > 150) callStart.delete(k)
    }
    let ran: Awaited<ReturnType<typeof next>>
    let isShown = true
    try {
      ran = await next(e)
    } finally {
      isShown = newestCall(id)?.key === e.tool_use_id
      closeCall(id, e.tool_use_id)
      settle($)
      if (e.tool_use_id) callStart.delete(e.tool_use_id)
    }
    const meta = toolErrorMeta(ran)
    const failed = ('isError' in ran && ran.isError === true) || (meta.exitCode !== undefined && meta.exitCode !== 0)
    // refused (by you or a hook): the call never ran, so nothing it would have done is shown
    const denied = 'deny' in ran && typeof ran.deny === 'string'
    if (resumes && !failed && !denied) stopRun($, resumes.runId, resumes.before)
    // a Workflow call names its background task and its run: TaskStop and the task list find its agents by them
    if (tool === 'Workflow' && !failed && 'result' in ran) {
      const rec = (ran.result ?? {}) as { taskId?: unknown; runId?: unknown }
      if (typeof rec.taskId === 'string' && typeof rec.runId === 'string' && rec.taskId && rec.runId) {
        const taskId = rec.taskId
        const runId = rec.runId
        wfRuns.set(taskId, runId)
        if (wfRuns.size > 60) for (const k of wfRuns.keys()) if (wfRuns.size > 40) wfRuns.delete(k)
        lastRun = { runId, taskId, at: await $.clock.now() }
        changeWorkers($, list => (list.some(w => w.runId === runId && w.taskId !== taskId) ? list.map(w => (w.runId === runId ? { ...w, taskId } : w)) : list))
      }
    }
    // TaskStop: the task it stopped (an agent, a workflow run, an outside worker's shell) leaves its desks at once
    if (tool === 'TaskStop' && !failed && !denied) {
      const rec = (('result' in ran ? ran.result : undefined) ?? {}) as { task_id?: unknown }
      const taskId =
        typeof rec.task_id === 'string' && rec.task_id
          ? rec.task_id
          : typeof input.task_id === 'string'
            ? input.task_id
            : typeof input.shell_id === 'string'
              ? input.shell_id
              : ''
      if (taskId) stopTask($, taskId)
    }
    // the result: a refusal (shield), a queue (429/529), a broken test, an agent's report back, a spark
    const prevFail = seenToolFail.get(e.tool_use_id)
    const errNow = await $.clock.now()
    signAt.set(id, errNow)
    // #40: a shell call that ran to its own time limit was cut off (its time says it, not its text)
    const timedOut = isShell && ranToLimit(errNow - callAt, input)
    const cutOff = !failed && !denied && timedOut && ((('result' in ran ? ran.result : undefined) ?? {}) as { interrupted?: unknown }).interrupted === true
    const uSnap = failed || denied ? await read($, usageA).catch(() => undefined) : undefined
    let grepBenign = false
    {
      const said = (ran as { text?: unknown }).text
      const res: ToolFacts = { ...facts, phase: 'result', failed: failed || cutOff, denied }
      if (typeof said === 'string') res.out = said.slice(0, 4000)
      else if (failed && typeof ran.result === 'string') res.out = ran.result.slice(0, 4000)
      grepBenign = prevFail?.kind === 'benign'
      if (!failed && !denied && !cutOff) {
        resetErrs(id)
        const p = pickActivity(res, [], e.tool_use_id, errNow)
        changeWorkers($, (list, at) => {
          const gl = globalLoopOf(list, at)
          let changed = false
          const out = list.map(w => {
            if (w.id !== id) {
              // Küresel API engeli patronda tutulur; başka masadaki başarı da bağlantının döndüğünü kanıtlar.
              if (w.id === 'boss' && w.act?.loops?.some(l => l.global && ['ag-kopuk', 'asiri-yuk-529', 'queue-ticket', 'zaman-asimi'].includes(l.id))) {
                changed = true
                return { ...w, act: clearLoops(w.act, 'api', at, true).state }
              }
              return w
            }
            if (w.endedAt !== undefined || w.activity === 'leaving') return w
            const r1 = clearLoops(w.act, 'api', at, true)
            const r2 = clearLoops(r1.state, ['hata-serisi'], at, true)
            let act = r2.state
            const hadLoops = r1.closed.length > 0 || r2.closed.length > 0
            if (!p.main && !p.ev && !p.mark.f && !p.mark.s && !hadLoops) return w
            changed = true
            if (p.main) act = applyPick(act, { ...p, ev: undefined }, at)
            if (p.ev) act = pushEvWithRules(act, p.ev, at, { globalLoop: gl, bypassCooldown: true })
            const trail = pushMark(w.trail, { ...p.mark, t: at })
            const upd: Worker = { ...w, act, ...(trail.length > 0 ? { trail } : {}) }
            if (hadLoops) delete upd.fault
            return upd
          })
          return changed ? out : list
        })
      } else if (denied) {
        if (prevFail?.clsId !== 'shield-guard' && prevFail?.clsId !== 'kural-engeli') {
          changeWorkers($, (list, at) => {
            const gl = globalLoopOf(list, at)
            return list.map(w => {
              if (w.id !== id || w.endedAt !== undefined || w.activity === 'leaving') return w
              const cleared = clearLoops(w.act, ['izin-bekle'], at, false).state
              const act = pushEvWithRules(cleared, meta.hookBlocked ? 'kural-engeli' : 'shield-guard', at, { globalLoop: gl })
              const trail = pushMark(w.trail, { t: at, s: 'audit' })
              return { ...w, fault: meta.hookBlocked ? 'kural-engeli' : 'izin-red', act, ...(trail.length > 0 ? { trail } : {}) }
            })
          })
        }
      } else if (prevFail?.kind === 'err') {
        // PostToolUseFailure came first and did it all for this call (its play, its one mark, its place in
        // the streak and the storm count): the same failure is not counted twice
      } else if (prevFail?.kind !== 'benign' && prevFail?.kind !== 'iptal') {
        const cmdStr = typeof input.command === 'string' ? input.command : undefined
        const cls = classifyError({
          source: 'ToolCall',
          tool,
          cmd: cmdStr,
          text: res.out,
          timedOut,
          ...meta,
          ...usageMeta(uSnap),
        })
        if (!cls) {
          grepBenign = true
          markToolFail(e.tool_use_id, errNow, { kind: 'benign' })
        } else {
          markToolFail(e.tool_use_id, errNow, { kind: 'err', clsId: cls.id, stormCounted: true })
          const storm = recordErrStamp(id, errNow)
          const streak = bumpStreak(id)
          const p = pickActivity(res, [], e.tool_use_id, errNow)
          // a broken test shows its own flask, no sparks (1.0 rule 6); it still counts in the streak
          const quiet = cls.id === 'error-sparks' && p.main !== undefined && p.ev === undefined
          changeWorkers($, (list, at) => {
            const gl = globalLoopOf(list, at)
            return list.map(w => {
              if (w.id !== id || w.endedAt !== undefined || w.activity === 'leaving') return w
              const cleared = clearLoops(w.act, ['izin-bekle'], at, false).state
              let act =
                cls.id === 'test-kirik'
                  ? cleared
                  : applyPick(
                      cleared,
                      cls.kind === 'loop' ? { ...p, ev: undefined } : { ...p, ev: p.ev === 'error-sparks' || p.ev === 'queue-ticket' ? undefined : p.ev },
                      at,
                    )
              const trail = pushMark(w.trail, { ...p.mark, f: 1, t: at })
              act = applyErrorCls(act, cls, streak, at, gl, storm, false, quiet)
              return { ...w, act, ...(cls.fault ? { fault: cls.fault } : {}), ...(trail.length > 0 ? { trail } : {}) }
            })
          })
        }
      }
    }
    // an Agent call's record names the model its agent resolved to
    if ((tool === 'Agent' || tool === 'Task') && !failed && 'result' in ran) {
      const rec = (ran.result ?? {}) as { agentId?: unknown; resolvedModel?: unknown }
      if (typeof rec.agentId === 'string' && typeof rec.resolvedModel === 'string' && rec.resolvedModel)
        learnModel($, rec.agentId, { model: rec.resolvedModel, from: 'result' })
    }
    let isBackground = false
    if (ext) {
      const res = (('result' in ran ? ran.result : undefined) ?? {}) as { interrupted?: unknown; backgroundTaskId?: unknown }
      const taskId = !failed && typeof res.backgroundTaskId === 'string' ? res.backgroundTaskId : undefined
      isBackground = taskId !== undefined
      if (taskId) for (const one of groupOf(extId)) patch($, one, () => ({ taskId }))
      // a refused call never ran: that counts as a failure too
      else endExternal($, extId, failed || res.interrupted === true || denied)
    }
    const isInterrupt = prevFail?.kind === 'iptal'
    const effectiveFail = failed && !grepBenign && !isInterrupt
    // another call of this desk still runs: the desk goes on showing that one
    const goesOn = newestCall(id)
    if (goesOn) {
      if (isShown) patch($, id, w => (w.endedAt !== undefined ? null : workView(goesOn)))
    } else {
      // a hire waits for its worker, as does a backgrounded outside worker; a foreground one has answered
      const waits = r.activity === 'delegating' && !effectiveFail && (!ext || isBackground)
      patch($, id, (w, at) =>
        w.endedAt !== undefined || waits
          ? null
          : {
              activity: isInterrupt ? 'idle' : 'thinking',
              think: 'general',
              since: at,
              bubble: isInterrupt ? 'Durduruldu.' : effectiveFail ? `${r.label} hata verdi, bakıyorum` : 'Sonuca bakıyorum…',
            },
      )
    }

    return ran
  }).catch(($, e, next) => next(e))

  // the call got through every gate (its approval too, when one was asked) and runs now
  on('tool.run', async ($, e, next) => {
    const id = workerId(e.agentId)
    const at = await $.clock.now()
    if (callRuns(id, e.tool_use_id, at)) {
      if (id !== 'boss') dropMirror()
      settle($)
    }

    return next(e)
  }).catch(($, e, next) => next(e))

  // how an agent's run ended, in the engine's own words: surer than its stop event, which says only that it stopped
  on('agent.report', async ($, e, next) => {
    const id = e.agentId
    answeredAt.delete(id)
    dropAsks(id)
    changeWorkers($, (list, now) =>
      list.map(w => {
        if (w.id !== id || w.activity === 'leaving' || w.stopped) return w
        if (e.status === 'stopped') {
          return stoppedEnd(w, now)
        }
        if (w.endedAt !== undefined && (e.status === 'completed' || w.activity === 'failed')) return w
        const isFailed = e.status === 'failed'

        return ended(w, now, isFailed, isFailed ? {} : { summary: clip(e.text, 220) })
      }),
    )

    return next(e)
  }).catch(($, e, next) => next(e))

  on('agent.spawn', async ($, e, next) => {
    const result = await next(e)
    if ('agentId' in result && result.agentId) {
      const agentId = result.agentId
      // the resolved id first; the call's own; a fork runs on its parent's. The parent's model is
      // otherwise only a guess for the look (the agent's own definition may name another).
      const wf = e.workflow ? (wfHints.get(e.tool_use_id) ?? recentWf(Date.now())) : undefined
      const model = result.model || e.model || (e.fork ? e.parentModel : undefined) || wf?.model || undefined
      const info: HireInfo = {
        id: agentId,
        type: e.subagentType,
        task: e.description || e.prompt,
        isFork: e.fork,
        isWorkflow: e.workflow !== undefined,
        name: e.name,
        model,
        effort: wf?.effort,
        from: result.model || e.model || e.fork ? 'spawn' : 'workflow',
        guess: e.parentModel || undefined,
        parentId: e.parentAgentId ?? 'boss',
        addr: [e.name, result.teammateId],
      }
      if (e.workflow?.runId) {
        info.runId = e.workflow.runId
        info.wfIndex = e.workflow.agentIndex
      }
      const isSeated = e.resume !== undefined && (await read($, workersA).catch(() => [] as Worker[])).some(w => w.id === agentId)
      if (!isSeated) {
        // a resumed agent that has left the office is hired anew, under its name
        hire($, info)
      } else {
        // back to work: a worker still in the office sits down again
        changeWorkers($, (list, now) => {
          return list.map(w => {
            if (w.id !== agentId) return w
            const back: Worker = { ...atWorkAgain(w), activity: 'thinking' as const, think: 'general' as const, since: now, bubble: 'Yeniden göreve döndüm' }

            return model ? (withModel(back, { model, effort: info.effort, from: info.from ?? 'spawn', at: now }) ?? back) : back
          })
        })
      }
    }

    return result
  }).catch(($, e, next) => next(e))

  on('classic.SubagentStop', async ($, e, next) => {
    const summary = typeof e.last_assistant_message === 'string' ? clip(e.last_assistant_message, 220) : undefined
    repeatTrack.delete(e.agent_id)
    resetErrs(e.agent_id)
    answeredAt.delete(e.agent_id)
    dropAsks(e.agent_id)
    changeWorkers($, (list, now) =>
      list.map(w => {
        if (w.id !== e.agent_id || w.endedAt !== undefined) return w
        const c1 = clearLoops(w.act, 'api', now, false).state
        const c2 = clearLoops(c1, 'tool', now, false).state

        return { ...ended({ ...w, act: c2 }, now, false), summary, detail: summary ?? '' }
      }),
    )
    settleBackground($, e.background_tasks)

    return next(e)
  }).catch(($, e, next) => next(e))

  on('classic.Stop', async ($, e, next) => {
    repeatTrack.delete('boss')
    resetErrs('boss')
    patch($, 'boss', (w, at) => {
      const c1 = clearLoops(w.act, 'api', at, true)
      const c2 = clearLoops(c1.state, 'tool', at, true)
      if (c1.closed.length === 0 && c2.closed.length === 0) return null
      return { act: c2.state }
    })
    settleBackground($, e.background_tasks)

    return next(e)
  }).catch(($, e, next) => next(e))

  on('classic.StopFailure', async ($, e, next) => {
    const id = workerId(agentOf(e))
    const uSnap = await read($, usageA).catch(() => undefined)
    // Ham hata/assistant metni yalnız sınıflandırma için yerel okunur; state/balona asla yazılmaz
    const raw = [e.error_details, e.last_assistant_message].filter((s): s is string => typeof s === 'string').join(' ')
    const cls =
      classifyError({ source: 'StopFailure', code: e.error, text: raw, ...usageMeta(uSnap) }) ??
      ({ id: 'error-sparks', fault: 'arac-hata', kind: 'ev', prio: 50, bubble: 'Bir sorun oluştu' } as ErrorClassification)
    // #45: a subagent's turn that ended in an API error is over: it drops (failed, never a celebration)
    const drops = id !== 'boss' && !cls.global
    if (drops) {
      repeatTrack.delete(id)
      resetErrs(id)
    }
    changeWorkers($, (list, at) => {
      const gl = globalLoopOf(list, at)

      return list.map(w => {
        // a global lock or outage lives on the boss alone (rule 7: it reaches every desk through globalLoopOf, and
        // its ends — auth_success, the quota back, the boss's next answer — are the boss's): a copy on an agent
        // would outlive them
        if (cls.global ? w.id !== 'boss' : w.id !== id) return w
        if (drops) {
          if (w.endedAt !== undefined || w.activity === 'leaving') return w
          const c1 = clearLoops(w.act, 'api', at, false).state
          const c2 = clearLoops(c1, 'tool', at, false).state
          const down = ended({ ...w, act: c2 }, at, true, { bubble: 'Hatayla düştüm', fault: 'alt-ajan-dustu' })
          let act = down.act
          if (cls.kind === 'ev' && cls.id !== 'error-sparks') act = pushEvWithRules(act, cls.id, at, { exempt: true, bypassCooldown: true })
          act = pushEvWithRules(act, 'alt-ajan-dustu', at, { exempt: true, bypassCooldown: true })
          return { ...down, act }
        }
        const nextAct = applyErrorCls(w.act, cls, 0, at, gl, false, false)
        return {
          ...w,
          ...(cls.fault ? { fault: cls.fault } : {}),
          ...(cls.bubble ? { bubble: cls.bubble } : {}),
          act: nextAct,
        }
      })
    })

    return next(e)
  }).catch(($, e, next) => next(e))

  on('classic.PostToolUseFailure', async ($, e, next) => {
    const now = await $.clock.now()
    const id = workerId(agentOf(e))
    dropAsk(id, e.tool_use_id)
    const prev = seenToolFail.get(e.tool_use_id)
    if (prev && (prev.kind === 'benign' || prev.kind === 'iptal' || prev.clsId)) return next(e)
    const inp = (e.tool_input ?? {}) as Record<string, unknown>
    const cmdStr = typeof inp.command === 'string' ? inp.command : undefined
    const errText = typeof e.error === 'string' ? e.error : ''
    const isInterrupt = e.is_interrupt === true
    if (isInterrupt) {
      markToolFail(e.tool_use_id, now, { kind: 'iptal', clsId: 'iptal' })
      changeWorkers($, (list, at) => {
        const gl = globalLoopOf(list, at)

        return list.map(w => {
          if (w.id !== id || w.endedAt !== undefined || w.activity === 'leaving') return w
          const act = applyErrorCls(w.act, { id: 'iptal', fault: 'iptal', kind: 'ev', prio: 88, bubble: 'Durduruldu' }, 0, at, gl, false, true)
          return { ...w, activity: 'idle', since: at, fault: 'iptal', bubble: 'Durduruldu', act }
        })
      })
      return next(e)
    }
    const uSnap = await read($, usageA).catch(() => undefined)
    // #40: the hook says how long the call ran (else the call's own start, kept by tool.call); a shell call that
    // reached its own limit timed out. This record is the one the call's result defers to, so it must know.
    const hookMs = (e as { duration_ms?: unknown }).duration_ms
    const startedAt = callStart.get(e.tool_use_id)
    const tookMs = typeof hookMs === 'number' && Number.isFinite(hookMs) ? hookMs : startedAt !== undefined ? now - startedAt : undefined
    const timedOut = (e.tool_name === 'Bash' || e.tool_name === 'PowerShell') && tookMs !== undefined && ranToLimit(tookMs, inp)
    const cls = classifyError({ source: 'PostToolUseFailure', tool: e.tool_name, cmd: cmdStr, text: errText, timedOut, ...toolErrorMeta(e), ...usageMeta(uSnap) })
    if (!cls) {
      markToolFail(e.tool_use_id, now, { kind: 'benign' })
      return next(e)
    }
    // recorded first: the tool.call result of this same call does not count it again
    markToolFail(e.tool_use_id, now, { kind: 'err', clsId: cls.id, stormCounted: true })
    const storm = recordErrStamp(id, now)
    const streak = bumpStreak(id)
    // the same pick the tool.call result makes: its one mark (a broken test's is the flask's), its main, no sparks for a test
    const p = pickActivity({ ...toolFacts(e.tool_name, inp, false), phase: 'result', failed: true, out: errText.slice(0, 4000) }, [], e.tool_use_id, now)
    const quiet = cls.id === 'error-sparks' && p.main !== undefined && p.ev === undefined
    changeWorkers($, (list, at) => {
      const gl = globalLoopOf(list, at)
      return list.map(w => {
        if (w.id !== id || w.endedAt !== undefined || w.activity === 'leaving') return w
        const cleared = clearLoops(w.act, ['izin-bekle'], at, false).state
        const picked = p.main && cls.id !== 'test-kirik' ? applyPick(cleared, { ...p, ev: undefined }, at) : cleared
        const trail = pushMark(w.trail, { ...p.mark, f: 1, t: at })
        const act = applyErrorCls(picked, cls, streak, at, gl, storm, false, quiet)
        return { ...w, ...(cls.fault ? { fault: cls.fault } : {}), act, trail }
      })
    })

    return next(e)
  }).catch(($, e, next) => next(e))

  on('classic.PermissionDenied', async ($, e, next) => {
    const now = await $.clock.now()
    const id = workerId(agentOf(e))
    dropAsk(id, e.tool_use_id)
    dropLoose(id)
    changeWorkers($, (list, at) => {
      const gl = globalLoopOf(list, at)

      return list.map(w => {
        if (w.id !== id || w.endedAt !== undefined || w.activity === 'leaving') return w
        const cleared = clearLoops(w.act, ['izin-bekle'], at, false).state
        const act = pushEvWithRules(cleared, 'shield-guard', at, { globalLoop: gl })
        const trail = pushMark(w.trail, { t: at, s: 'audit' })
        return { ...w, fault: 'izin-red', bubble: 'İzin verilmedi', act, trail }
      })
    })
    markToolFail(e.tool_use_id, now, { kind: 'denied', clsId: 'shield-guard' })

    return next(e)
  }).catch(($, e, next) => next(e))

  on('classic.PostModelSwitch', async ($, e, next) => {
    patch($, workerId(agentOf(e)), (w, at) => ({ act: pushEvWithRules(w.act, 'model-gecis', at) }))
    return next(e)
  }).catch(($, e, next) => next(e))

  on('classic.TeammateIdle', async ($, e, next) => {
    // a teammate waits for a message: it rests at its desk until one comes
    changeWorkers($, (list, now) => {
      const id = e.agent_id ?? resolveAddress(list, e.teammate_name)

      return list.map(w =>
        w.id !== id || w.id === 'boss' || w.endedAt !== undefined || w.activity === 'idle'
          ? w
          : { ...w, activity: 'idle' as const, since: now, idleSince: now, bubble: 'Mesaj bekliyorum…' },
      )
    })

    return next(e)
  }).catch(($, e, next) => next(e))

  on('classic.PermissionRequest', async ($, e, next) => {
    const id = workerId(agentOf(e))
    const tool = String(e.tool_name ?? '')
    askFor(id, tool, e.tool_input, await $.clock.now())
    settle($)

    return next(e)
  }).catch(($, e, next) => next(e))

  on('turn.complete', async ($, e, next) => {
    const id = workerId(e.agentId)
    if (id === 'boss') {
      // let go first: a store write that fails must never leave the office in a turn that is over
      turnActive = false
      dropAsks('boss')
      answered = e.reason === 'answer' && !e.isAborted
      const now = await $.clock.now()
      await update($, turnA, t => ({ ...t, active: false, lastEndedAt: now }))
      const words = e.isAborted ? 'Durduruldu.' : e.reason === 'error' ? 'Bir hata oldu.' : `Tamamlandı (${fmtDuration(e.durationMs)})`
      if (e.isAborted || e.reason === 'aborted') {
        repeatTrack.delete('boss')
        resetErrs('boss')
        patch($, 'boss', (w, at) => {
          const c1 = clearLoops(w.act, 'api', at, false).state
          const c2 = clearLoops(c1, 'tool', at, false).state
          const act = pushEvWithRules(c2, 'iptal', at, { exempt: true, bypassCooldown: true })
          return { activity: 'idle', since: at, bubble: words, fault: 'iptal', act }
        })
      } else if (e.reason === 'answer') {
        repeatTrack.delete('boss')
        resetErrs('boss')
        patch($, 'boss', (w, at) => {
          const c1 = clearLoops(w.act, 'lock', at, true)
          const c2 = clearLoops(c1.state, 'api', at, true)
          const c3 = clearLoops(c2.state, 'tool', at, true)
          return { activity: 'idle', since: at, bubble: words, act: c3.state }
        })
      } else {
        // an error or a refusal ends the turn too: nothing waits for an approval or repeats in it any more (the
        // API loops a StopFailure set stay until their own end)
        repeatTrack.delete('boss')
        resetErrs('boss')
        patch($, 'boss', (w, at) => ({
          activity: e.reason === 'error' ? 'failed' : 'idle',
          since: at,
          bubble: words,
          ...(w.act?.loops ? { act: clearLoops(w.act, ['izin-bekle', 'sonsuz-dongu', 'hata-serisi'], at, false).state } : {}),
        }))
      }
    } else if (e.reason === 'error') {
      repeatTrack.delete(id)
      resetErrs(id)
      changeWorkers($, (list, at) =>
        list.map(w => {
          if (w.id !== id || w.endedAt !== undefined) return w

          return ended(w, at, true)
        }),
      )
    } else if (e.reason === 'aborted' || e.reason === 'refusal') {
      repeatTrack.delete(id)
      resetErrs(id)
      // an interrupted (or refused) turn ends the agent, unless it is a teammate that waits for its next one
      const info = await $.agent
        .list()
        .then(l => l.find(a => a.id === id))
        .catch(() => undefined)
      if (!info?.teammateId) {
        const refused = e.reason === 'refusal'
        changeWorkers($, (list, at) =>
          list.map(w => {
            if (w.id !== id || w.endedAt !== undefined || w.activity === 'leaving') return w

            return stoppedEnd(w, at, refused ? 'Bunu yapamam' : 'Durduruldu', refused ? 'model-reddi' : 'iptal', !refused)
          }),
        )
      } else if (e.reason === 'aborted') {
        patch($, id, (w, at) => {
          const c1 = clearLoops(w.act, 'api', at, false).state
          const c2 = clearLoops(c1, 'tool', at, false).state
          return { activity: 'idle', since: at, fault: 'iptal', bubble: 'Durduruldu', act: pushEvWithRules(c2, 'iptal', at, { exempt: true, bypassCooldown: true }) }
        })
      }
    } else if (e.reason === 'answer') {
      repeatTrack.delete(id)
      resetErrs(id)
      dropAsks(id)
      // its stop event or its report ends it; where neither comes (see `tick`), its silence does
      answeredAt.set(id, await $.clock.now())
      patch($, id, (w, at) => {
        const c1 = clearLoops(w.act, 'api', at, true)
        const c2 = clearLoops(c1.state, 'tool', at, true)
        if (c1.closed.length === 0 && c2.closed.length === 0) return null
        return { act: c2.state }
      })
    }

    return next(e)
  }).catch(($, e, next) => next(e))

  // the engine's (or anyone's) compaction, shown while it runs: the boss's, or an agent's own. A precompute (the summary
  // made ahead, in the background, while the desk may well be at work) installs nothing: the office shows nothing for it
  on('session.compact', async ($, e, next) => {
    if (e.trigger === 'precompute') return next(e)
    const id = workerId(e.agentId)
    const mode = e.trigger === 'auto' ? 'auto' : 'manual'
    patch($, id, (w, at) =>
      w.endedAt !== undefined || w.activity === 'leaving'
        ? null
        : {
            activity: 'compacting',
            since: at,
            fault: 'sikistirma',
            bubble: pick(QUIPS.compact, String(at)),
            act: applyLoop(clearLoops(w.act, ['baglam-asildi'], at, false).state, { id: 'sikistirma', at, mode }, at),
          },
    )
    await flush($)
    let done = false
    try {
      const result = await next(e)
      done = !('skip' in result && result.skip)

      return result
    } finally {
      // whatever came of it (done, vetoed, failed), the desk is never left compacting: mid-turn it works on
      patch($, id, (w, at) => {
        if (w.activity !== 'compacting' && !w.act?.loops?.some(l => l.id === 'sikistirma')) return null
        const act = clearLoops(w.act, done ? ['sikistirma', 'baglam-asildi'] : ['sikistirma'], at, done).state

        return {
          ...(w.activity === 'compacting'
            ? {
                activity: id !== 'boss' || turnActive ? ('thinking' as const) : ('idle' as const),
                think: 'general' as const,
                since: at,
                bubble: done ? 'Masa toparlandı, devam!' : 'Sıkıştırma olmadı, devam',
              }
            : {}),
          fault: undefined,
          act,
        }
      })
      if (done && id === 'boss') {
        // the old (high) % is not the context any more: none is shown until the next reading
        void update($, usageA, u => ({ ...u, ctxPct: undefined, ctxTokens: undefined })).catch(() => undefined)
        void update($, breakdownA, () => null)
          .then(() => $.clock.after(1500, () => void refreshShownBreakdown($).catch(() => undefined)))
          .catch(() => undefined)
      }
    }
  }).catch(($, e, next) => next(e))

  on('session.measure', async ($, e, next) => {
    const now = await $.clock.now()
    const samples =
      e.rateLimits.length > 0
        ? await syncSamples(
            $,
            e.rateLimits.map(l => ({ kind: l.kind, pct: l.percentUsed, resetsAt: l.resetsAt })),
            now,
          ).catch(() => undefined)
        : undefined
    await update($, usageA, u => ({
      ...u,
      // absent right after a compaction, until the next reply: never the old (high) % kept
      ctxPct: e.context.percent,
      history: e.context.percent === undefined ? u.history : withHistory(u.history, e.context.percent),
      ctxTokens: e.context.tokens,
      ctxWindow: e.context.window,
      limits: e.rateLimits.length > 0 ? e.rateLimits.map(l => ({ kind: l.kind, pct: l.percentUsed, resetsAt: l.resetsAt })) : u.limits,
      usd: e.cost?.usd ?? u.usd,
      samples: samples ?? u.samples,
      at: now,
    }))
    void readClaudeWindow($).catch(() => undefined)
    // the context tab open: its breakdown follows the context (a local estimate, at most once a minute)
    void refreshShownBreakdown($).catch(() => undefined)
    const five = e.rateLimits.find(l => l.kind === 'five_hour')
    const week = e.rateLimits.find(l => l.kind === 'seven_day')
    const lock =
      week && week.percentUsed >= 100
        ? { id: 'kota-haftalik' as const, resetAt: parseResetMs(week.resetsAt) }
        : five && five.percentUsed >= 100
          ? { id: 'kota-oturum' as const, resetAt: parseResetMs(five.resetsAt) }
          : undefined
    if (lock) {
      changeWorkers($, (list, at) =>
        list.map(w => {
          if (w.id !== 'boss') return w

          return { ...w, fault: lock.id, act: applyLoop(w.act, { id: lock.id, at, global: true, resetAt: lock.resetAt }, at) }
        }),
      )
    } else if (e.rateLimits.length > 0 && (week?.percentUsed ?? 0) < 100 && (five?.percentUsed ?? 0) < 100) {
      patch($, 'boss', (w, at) => {
        const r = clearLoops(w.act, ['kota-oturum', 'kota-haftalik'], at, true)
        if (r.closed.length === 0) return null
        return { act: r.state }
      })
    }
    for (const l of e.rateLimits) {
      for (const mark of [80, 90]) {
        const key = `${l.kind}:${mark}:${l.resetsAt ?? ''}`
        if (l.percentUsed >= mark && !warned.has(key)) {
          warned.add(key)
          const reset = resetIn(l.resetsAt, now)
          const ad = L(limitLabel(l.kind))
          const dolu = Math.round(l.percentUsed)
          $.ui.toast(
            tx(
              `Claude Ofis: ${ad} limiti %${dolu} doldu${reset ? ` · ${reset} sonra sıfırlanır` : ''}`,
              `Claude Office: ${ad} limit ${dolu}% used${reset ? ` · resets in ${reset}` : ''}`,
            ),
          )
        }
      }
    }

    return next(e)
  }).catch(($, e, next) => next(e))

  on('classic.Notification', async ($, e, next) => {
    const nt = e.notification_type
    // an idle prompt says only that the prompt is empty, whenever it comes: nobody asked you anything
    if (nt === 'idle_prompt') return next(e)
    if (/permission/i.test(nt)) {
      askSomewhere('izin', await $.clock.now())
      settle($)
    } else if (classifyError({ source: 'Notification', code: nt })?.id === 'soru-bekle') {
      // #28: a question or an MCP form waits for you; an approval it waits for keeps its words (#27 > #28)
      askSomewhere('soru', await $.clock.now())
      settle($)
    } else if (/auth_success/i.test(nt)) {
      patch($, 'boss', (w, at) => {
        const r = clearLoops(w.act, ['giris-gerek'], at, true)
        if (r.closed.length === 0) return null
        return { act: r.state }
      })
    } else {
      const cls = classifyError({ source: 'Notification', code: nt, text: `${e.title ?? ''} ${e.message ?? ''}`, ...usageMeta(await read($, usageA)) })
      if (cls)
        patch($, 'boss', (w, at) => ({
          ...(cls.fault ? { fault: cls.fault } : {}),
          ...(cls.bubble ? { bubble: cls.bubble } : {}),
          act: applyErrorCls(w.act, cls, 0, at, undefined, false),
        }))
    }

    return next(e)
  }).catch(($, e, next) => next(e))
}

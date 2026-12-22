// Codex oturum günlüklerinden (~/.codex/sessions/YYYY/AA/GG/rollout-….jsonl) ajan okuma: Kadran ajanlar.json'a
// yardımcı ikinci kaynak. Yalnız YAPI alanları okunur: session_meta (kimlik, kaynak, ebeveyn, takma ad, rol),
// turn_context (model, efor), event_msg (tur başladı/bitti) ve araç çağrısının TÜRÜ. Mesaj, istem, komut, yol ve
// araç çıktısı hiçbir yerde okunmaz, saklanmaz ya da gösterilmez. auth.json ve sırlara hiç dokunulmaz (yalnız
// sessions klasörü listelenir).
import { yerel } from './logic'
import type { CvActivity, CvAgent, CvStatus } from './cetvel'

export type CodexSession = {
  /** tam oturum kimliği (UUID): yalnız bellekte, ekrana çıkmaz */
  id: string
  source: 'subagent' | 'exec' | 'vscode' | 'cli' | 'other'
  parentId?: string
  depth: number
  /** takma ad ya da rol: kısa ad, cümle değil */
  name: string
  model?: string
  effort?: string
  startedAt?: number
  /** son tur açık mı (task_started var, task_complete / turn_aborted yok) */
  open: boolean
  lastAt?: number
  tools: number
  activity?: CvActivity
}

/** Bir oturum günlüğünün dosya adındaki UUID (rollout-2026-12-04T02-30-23-<uuid>.jsonl). */
const NAME_ID = /^rollout-[\dT-]+-([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.jsonl$/i
export const rolloutId = (file: string): string | undefined => NAME_ID.exec(file)?.[1]?.toLowerCase()

const SHORT = /^[\p{L}\p{N} ._-]{1,32}$/u
const MODEL = /^[A-Za-z0-9._:@/-]{1,64}$/

const short = (v: unknown): string => {
  const s = typeof v === 'string' ? v.trim() : ''

  return SHORT.test(s) && !s.includes('..') && s.split(/\s+/).length <= 3 ? s : ''
}
const modelOf = (v: unknown): string | undefined => {
  const s = typeof v === 'string' ? v.trim() : ''

  return s && MODEL.test(s) && !s.startsWith('/') && !s.includes('//') ? s : undefined
}
const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0)

const parse = (line: string): Record<string, unknown> | undefined => {
  try {
    const o = JSON.parse(line) as unknown

    return o && typeof o === 'object' ? (o as Record<string, unknown>) : undefined
  } catch {
    return undefined
  }
}
const rec = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' ? (v as Record<string, unknown>) : {})

/** A tool call's name as the office's own kind of work: the name only, never its arguments. */
export function activityOfTool(name: string): CvActivity {
  const n = name.toLowerCase()
  if (/apply_patch|write|edit|patch/.test(n)) return 'yazma'
  if (/shell|exec|bash|command|terminal|powershell/.test(n)) return 'komut'
  if (/web|browse|search_query|open_url/.test(n)) return 'web'
  if (/image|screenshot|figma/.test(n)) return 'gorsel'
  if (/spawn_agent|agent|delegate/.test(n)) return 'alt_ajan'
  if (/read|view|list|grep|find/.test(n)) return 'okuma'

  return 'arac'
}

/**
 * Reads one rollout's text. Lines are looked at by their kind first (a cheap substring test), and only the
 * kinds named above are parsed; everything else (messages, tool output) is skipped unread.
 */
export function readRollout(text: string, fallbackId?: string): CodexSession | undefined {
  const lines = text.split('\n')
  let id = fallbackId
  let source: CodexSession['source'] = 'other'
  let parentId: string | undefined
  let depth = 0
  let name = ''
  let startedAt: number | undefined
  for (const line of lines.slice(0, 3)) {
    if (!line.includes('"session_meta"')) continue
    const o = parse(line)
    const p = rec(o?.payload)
    if (o?.type !== 'session_meta') continue
    id = typeof p.id === 'string' && /^[0-9a-f-]{36}$/i.test(p.id) ? p.id.toLowerCase() : id
    const src = p.source
    if (src && typeof src === 'object' && 'subagent' in (src as object)) {
      source = 'subagent'
      const spawn = rec(rec((src as Record<string, unknown>).subagent).thread_spawn)
      const parent = typeof spawn.parent_thread_id === 'string' ? spawn.parent_thread_id : typeof p.parent_thread_id === 'string' ? p.parent_thread_id : undefined
      if (parent && /^[0-9a-f-]{36}$/i.test(parent)) parentId = parent.toLowerCase()
      depth = Math.min(Math.max(1, num(spawn.depth)), 8)
      name = short(spawn.agent_nickname) || short(p.agent_nickname) || short(spawn.agent_role) || short(p.agent_role)
    } else if (src === 'exec' || src === 'cli' || src === 'vscode') source = src
    const t = typeof p.timestamp === 'string' ? Date.parse(p.timestamp) : NaN
    if (Number.isFinite(t)) startedAt = t
    break
  }
  if (!id) return undefined
  let model: string | undefined
  let effort: string | undefined
  let open = false
  let lastAt: number | undefined
  let activity: CvActivity | undefined
  let tools = 0
  // the turn's state and the latest settings: from the end, the first of each
  let seenState = false
  let seenCtx = false
  let seenAct = false
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] as string
    if (line.includes('"custom_tool_call"') || line.includes('"function_call"')) if (/"type":"(custom_tool_call|function_call)"/.test(line)) tools++
  }
  for (let i = lines.length - 1; i >= 0 && !(seenState && seenCtx && seenAct); i--) {
    const line = lines[i] as string
    if (!seenState && line.includes('"event_msg"') && /"type":"(task_started|task_complete|turn_aborted)"/.test(line)) {
      const o = parse(line)
      const k = rec(o?.payload).type
      if (o?.type === 'event_msg' && (k === 'task_started' || k === 'task_complete' || k === 'turn_aborted')) {
        seenState = true
        open = k === 'task_started'
        const t = typeof o.timestamp === 'string' ? Date.parse(o.timestamp) : NaN
        if (Number.isFinite(t)) lastAt = t
      }
    } else if (!seenCtx && line.includes('"turn_context"')) {
      const o = parse(line)
      if (o?.type === 'turn_context') {
        seenCtx = true
        const p = rec(o.payload)
        model = modelOf(p.model)
        const e = typeof p.effort === 'string' ? p.effort.trim() : ''
        if (e && /^[\w-]{1,16}$/.test(e)) effort = e
      }
    } else if (!seenAct && (line.includes('"custom_tool_call"') || line.includes('"function_call"') || line.includes('"reasoning"') || line.includes('"web_search_call"'))) {
      const o = parse(line)
      const p = rec(o?.payload)
      if (o?.type === 'response_item') {
        if (p.type === 'custom_tool_call' || p.type === 'function_call') {
          seenAct = true
          activity = activityOfTool(typeof p.name === 'string' ? p.name : '')
        } else if (p.type === 'web_search_call') {
          seenAct = true
          activity = 'web'
        } else if (p.type === 'reasoning') {
          seenAct = true
          activity = 'dusunme'
        }
      }
    }
  }
  const out: CodexSession = { id, source, depth, name, open, tools }
  if (parentId) out.parentId = parentId
  if (model) out.model = model
  if (effort) out.effort = effort
  if (startedAt !== undefined) out.startedAt = startedAt
  if (lastAt !== undefined) out.lastAt = lastAt
  if (activity) out.activity = activity

  return out
}

/** FNV-1a 32 bit over UTF-8 text (as Kadran hashes its sessions). */
export function fnv32(text: string): number {
  let h = 0x811c9dc5
  for (const b of new TextEncoder().encode(text)) {
    h ^= b
    h = Math.imul(h, 0x01000193) >>> 0
  }

  return h >>> 0
}
const hex8 = (n: number): string => n.toString(16).padStart(8, '0')
/** An office-side agent id for a Codex session: 'cx-' and 16 hex digits, stable for the session. */
export const codexAgentId = (sessionId: string): string => `cx-${hex8(fnv32(`codex-a:${sessionId}`))}${hex8(fnv32(`codex-b:${sessionId}`))}`
/** The 's-xxxxxxxx' session key Kadran gives an agent (FNV-1a 32 of '<platform>:<session id>'). */
export const kadranSession = (sessionId: string): string => `s-${hex8(fnv32(`codex:${sessionId}`))}`

/** A session's fresh write: a turn open and written to this recently is at work. */
export const CX_WORK_MS = 120_000
/** A session untouched for this long is not listed at all. */
export const CX_LIST_MS = 15 * 60_000

/**
 * The session as an agent of the office's own list. `mtimeMs` is the file's last write: a session whose
 * turn is open and writing is at work, one open but quiet is stalled, a closed turn is finished.
 */
export function codexAgent(s: CodexSession, mtimeMs: number, now: number): CvAgent | undefined {
  if (now - mtimeMs > CX_LIST_MS) return undefined
  const age = now - mtimeMs
  const status: CvStatus = s.open ? (age <= CX_WORK_MS ? 'calisiyor' : 'askida') : 'bitti'
  const lastAt = Math.floor(Math.min(now, mtimeMs) / 1000) * 1000
  const a: CvAgent = {
    id: codexAgentId(s.id),
    platform: 'codex',
    depth: s.parentId ? Math.max(1, s.depth) : 0,
    name: s.name,
    status,
    lastAt,
    tools: s.tools,
    toolErrors: 0,
    session: kadranSession(s.id),
  }
  if (s.parentId) a.parent = codexAgentId(s.parentId)
  if (s.model) a.model = s.model
  if (s.effort) a.effort = s.effort
  if (s.activity && status === 'calisiyor') a.activity = s.activity
  if (s.startedAt !== undefined) a.startedAt = s.startedAt
  if (status === 'bitti') a.endedAt = lastAt

  return a
}

/**
 * Kadran's agents and the ones read here, as one list: a session Kadran already lists is Kadran's (the same
 * session key, else the same model started within two minutes of it) and is not seated twice.
 */
export function mergeAgents(kadran: readonly CvAgent[], own: readonly CvAgent[]): CvAgent[] {
  const codex = kadran.filter(a => a.platform === 'codex')
  const sessions = new Set(codex.map(a => a.session).filter((s): s is string => s !== undefined))
  const extra = own.filter(a => {
    if (a.session && sessions.has(a.session)) return false
    if (kadran.some(k => k.id === a.id)) return false

    return !codex.some(k => k.depth === a.depth && k.session === undefined && (k.model ?? '') === (a.model ?? '') && Math.abs((k.startedAt ?? k.lastAt) - (a.startedAt ?? a.lastAt)) <= 120_000)
  })

  return kadran.concat(extra)
}

/** The local day folders ('2026/12/04') of `now` and the day before: where Codex files its day's sessions. */
export function dayFolders(now: number): string[] {
  const day = (t: number) => {
    const d = yerel(t)

    return `${d.getUTCFullYear()}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${String(d.getUTCDate()).padStart(2, '0')}`
  }

  return [day(now), day(now - 86_400_000)]
}

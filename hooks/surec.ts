// Outside agents seen as PROCESSES: where a run leaves no file. `codex exec --ephemeral` writes no rollout
// (so ~/.codex/sessions never shows it), `agy -p` writes only a conversation database, and Kadran's snapshot
// may not list either; the running process is the one thing every run has. Read here: the process list
// (name, parent, start time, the command line's FLAGS: model, effort, print mode; the prompt is never kept,
// and the line is cut at 1200 characters before it ever leaves the shell), plus the Antigravity apps's
// conversation files' last-write times (names and times only; their contents are never opened).
import type { CvAgent } from './cetvel'
import { fnv32 } from './codex'
import { normEffort, PROFILE_DEFAULT, splitEffort } from './logic'

/** One row of the process listing script's answer. */
export type ProcRow = {
  pid: number
  ppid: number
  name: string
  startedAt: number
  cmd: string
  /** the names of its ancestors, nearest first */
  ancestors: string[]
  /** the process id of its nearest `claude` ancestor (the chat's host), 0 when none */
  host: number
}

/** The shell script: codex.exe, codex-command-runner*.exe and agy.exe with their ancestors' names, as JSON. */
export const PROCESS_SCRIPT = [
  "$ErrorActionPreference='SilentlyContinue'",
  // the cheap look first: nothing of ours running, nothing to ask WMI
  "if(-not (Get-Process -Name codex,agy,codex-command-runner* -ErrorAction SilentlyContinue)){'[]';return}",
  "$rows=@(Get-CimInstance Win32_Process -Filter \"Name='codex.exe' OR Name='agy.exe' OR Name LIKE 'codex-command-runner%'\" -Property ProcessId,ParentProcessId,Name,CommandLine,CreationDate)",
  // the ancestors only when a run is there to place (an exec / review / print-mode line)
  "$runs=@($rows | Where-Object { $_.CommandLine -match '[ ](exec|e|review)[ ]|[ ](-p|--print|--prompt)([ ]|=)' })",
  "$all=@{}",
  "if($runs.Count -gt 0){ Get-CimInstance Win32_Process -Property ProcessId,ParentProcessId,Name | ForEach-Object { $all[[int]$_.ProcessId]=$_ } }",
  "$out=@()",
  "foreach($p in $rows){",
  "  $anc=@(); $h=0; $q=$p; for($i=0;$i -lt 10;$i++){ $q=$all[[int]$q.ParentProcessId]; if(-not $q){break}; $anc+=$q.Name; if(-not $h -and $q.Name -match '^claude(\\.exe)?$'){$h=[int]$q.ProcessId} }",
  "  $c=$p.CommandLine; if($c -and $c.Length -gt 1200){$c=$c.Substring(0,1200)}",
  "  $out+=[pscustomobject]@{p=[int]$p.ProcessId;pp=[int]$p.ParentProcessId;n=$p.Name;t=$p.CreationDate.ToUniversalTime().ToString('o');c=$c;a=$anc;h=$h}",
  "}",
  "if($out.Count -eq 0){'[]'}else{ConvertTo-Json -InputObject @($out) -Compress -Depth 4}",
].join('\n')

export const PROCESS_ARGV: readonly string[] = ['powershell.exe', '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', PROCESS_SCRIPT]

const MAX_ROWS = 80

/**
 * The cheap look before PowerShell: `tasklist` filtered by image name, ~0.13 s of CPU a call (measured 2026-12-13;
 * an unfiltered tasklist cost 2.3 s here, more than PowerShell's 1.7 s start), two calls since a filter takes one
 * name pattern. With none of ours on them, PowerShell never starts.
 */
export const TASKLIST_LOOKS: ReadonlyArray<readonly string[]> = [
  ['tasklist', '/FI', 'IMAGENAME eq codex*', '/FO', 'CSV', '/NH'],
  ['tasklist', '/FI', 'IMAGENAME eq agy*', '/FO', 'CSV', '/NH'],
]

/**
 * The watched processes of a `tasklist /FO CSV /NH` answer (codex.exe, agy.exe, codex-command-runner*) as one
 * signature, `name:pid` sorted; '' when none runs. A run is a new process, so while the signature stands, what
 * PowerShell found last still holds and is not asked again.
 */
export function watchedSig(text: string): string {
  const out: string[] = []
  for (const m of text.matchAll(/^"(codex\.exe|agy\.exe|codex-command-runner[^"]*)","(\d+)"/gim)) out.push(`${(m[1] as string).toLowerCase()}:${m[2]}`)

  return out.sort().join(',')
}

/**
 * Several chats look at the process list through one shared file, and only one of them at a time: a look claims the
 * file first (who, when), the claim stands for `ttlMs`, and a chat that finds another's fresh claim leaves the look
 * to it (the answer lands in the same file). So a machine with many chats runs one PowerShell, never many at once.
 */
export function claimOf(text: string, now: number, ttlMs: number): { by: string; at: number } | undefined {
  try {
    const c = (JSON.parse(text) as { claim?: { by?: unknown; at?: unknown } } | null)?.claim
    if (!c || typeof c.by !== 'string' || typeof c.at !== 'number' || !Number.isFinite(c.at)) return undefined

    return now - c.at < ttlMs && c.at - now < ttlMs ? { by: c.by, at: c.at } : undefined
  } catch {
    return undefined
  }
}

/** The shared file's text with this chat's claim in it (what the last look found stays). */
export function withClaim(text: string, by: string, now: number): string {
  let base: Record<string, unknown> = {}
  try {
    const v = JSON.parse(text) as unknown
    if (v && typeof v === 'object' && !Array.isArray(v)) base = v as Record<string, unknown>
  } catch {
    base = {}
  }

  return JSON.stringify({ ...base, claim: { by, at: now } })
}
/** The script's answer as rows; anything that is not a row is dropped. */
export function readProcessRows(text: string): ProcRow[] {
  let raw: unknown
  try {
    raw = JSON.parse(text.trim())
  } catch {
    return []
  }
  const list = Array.isArray(raw) ? raw : raw && typeof raw === 'object' ? [raw] : []
  const out: ProcRow[] = []
  for (const x of list.slice(0, MAX_ROWS)) {
    if (!x || typeof x !== 'object') continue
    const r = x as Record<string, unknown>
    const t = typeof r.t === 'string' ? Date.parse(r.t) : NaN
    if (typeof r.p !== 'number' || typeof r.n !== 'string' || !Number.isFinite(t)) continue
    const anc = Array.isArray(r.a) ? r.a.filter((n): n is string => typeof n === 'string').slice(0, 10) : typeof r.a === 'string' ? [r.a] : []
    out.push({ pid: r.p, ppid: typeof r.pp === 'number' ? r.pp : 0, name: r.n, startedAt: t, cmd: typeof r.c === 'string' ? r.c.slice(0, 1200) : '', ancestors: anc, host: typeof r.h === 'number' && Number.isInteger(r.h) && r.h > 0 ? r.h : 0 })
  }

  return out
}

/** A Windows command line's words: quotes group, a backslash before a quote escapes it, paths keep their backslashes. */
export function words(cmd: string): string[] {
  const out: string[] = []
  let cur = ''
  let has = false
  let quoted = false
  for (let i = 0; i < cmd.length; i++) {
    const ch = cmd[i] as string
    if (ch === '\\' && cmd[i + 1] === '"') {
      cur += '"'
      has = true
      i++
    } else if (ch === '"') {
      quoted = !quoted
      has = true
    } else if (!quoted && /\s/.test(ch)) {
      if (has) out.push(cur)
      cur = ''
      has = false
    } else {
      cur += ch
      has = true
    }
  }
  if (has) out.push(cur)

  return out
}

const PLAIN_MODEL = /^[\w.:/@-]{1,60}$/
const SUBCOMMANDS = new Set(['exec', 'e', 'review', 'app-server', 'exec-server', 'mcp-server', 'mcp', 'login', 'logout', 'proto', 'completion', 'sandbox', 'apply', 'a', 'resume', 'fork', 'cloud', 'features', 'debug', 'plugin', 'marketplace', 'help'])

type Run = { model?: string; effort?: string; profile?: string; isPrint: boolean }

function flagsOf(tokens: string[]): Run {
  const out: Run = { isPrint: false }
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i] as string
    const cut = tok.startsWith('--') ? tok.indexOf('=') : -1
    const flag = cut > 0 ? tok.slice(0, cut) : tok
    const value = () => (cut > 0 ? tok.slice(cut + 1) : tokens[i + 1])
    switch (flag) {
      case '-m':
      case '--model': {
        const v = (value() ?? '').trim()
        if (PLAIN_MODEL.test(v)) {
          const s = splitEffort(v)
          out.model = s.model
          if (s.effort) out.effort = normEffort(s.effort) ?? out.effort
        }
        if (cut < 0) i++
        break
      }
      case '-c':
      case '--config': {
        const cfg = /^\s*([\w.]+)\s*=\s*(.+)$/.exec(value() ?? '')
        const v = (cfg?.[2] ?? '').trim().replace(/^["']|["']$/g, '')
        if (cfg?.[1] === 'model_reasoning_effort') out.effort = normEffort(v) ?? out.effort
        else if (cfg?.[1] === 'model' && PLAIN_MODEL.test(v)) out.model = splitEffort(v).model
        if (cut < 0) i++
        break
      }
      case '--effort':
      case '--reasoning-effort':
        out.effort = normEffort(value()) ?? out.effort
        if (cut < 0) i++
        break
      case '-p':
      case '--profile':
        if (/^[\w.-]{1,40}$/.test(value() ?? '')) out.profile = (value() as string).toLowerCase()
        // (for agy -p is the prompt: the caller reads print mode from the same flag)
        out.isPrint = true
        if (cut < 0) i++
        break
      case '--print':
      case '--prompt':
        out.isPrint = true
        break
      default:
    }
  }

  return out
}

const hex8 = (n: number) => n.toString(16).padStart(8, '0')
/** An office-side id of a process run: stable for that process (its id and start time), never a raw value. */
export const procAgentId = (prefix: 'cx' | 'ag', pid: number, startedAt: number): string => `${prefix}-${hex8(fnv32(`proc-a:${pid}:${startedAt}`))}${hex8(fnv32(`proc-b:${pid}:${startedAt}`))}`
/** The id of an Antigravity conversation seen by its files. */
export const conversationAgentId = (uuid: string): string => `ag-${hex8(fnv32(`conv-a:${uuid}`))}${hex8(fnv32(`conv-b:${uuid}`))}`

/** A Claude Code host among the ancestors: the run belongs to one Claude chat. */
export const isClaudeHosted = (anc: readonly string[]): boolean => anc.some(n => /^claude(\.exe)?$/i.test(n))

/** A process's last-seen time is kept in these steps, so an unchanged run does not look changed each look. */
export const PROC_STEP_MS = 30_000

/**
 * The runs the rows show: `codex exec` / `codex review` (not the app server, not an interactive session) and
 * `agy` in print mode (-p). `lastAt` is quantised; `claimed` marks a run started by a Claude chat (it sits down
 * only through the chat that started it: its shell call).
 */
export function agentsOfProcesses(rows: readonly ProcRow[], now: number): CvAgent[] {
  const out: CvAgent[] = []
  const runners = rows.filter(r => /^codex-command-runner/i.test(r.name))
  for (const r of rows) {
    const tokens = words(r.cmd)
    const exe = /^codex\.exe$/i.test(r.name) ? 'codex' : /^agy\.exe$/i.test(r.name) ? 'agy' : undefined
    if (!exe) continue
    const rest = tokens.slice(1)
    const base = { depth: 0, name: '', status: 'calisiyor' as const, startedAt: r.startedAt, lastAt: Math.floor(now / PROC_STEP_MS) * PROC_STEP_MS, tools: 0, toolErrors: 0 }
    if (exe === 'codex') {
      const sub = rest.find(t => SUBCOMMANDS.has(t))
      if (sub !== 'exec' && sub !== 'e' && sub !== 'review') continue
      const f = flagsOf(rest.slice(0, rest.indexOf(sub)).concat(rest.slice(rest.indexOf(sub) + 1)))
      const profile = f.profile ? PROFILE_DEFAULT[f.profile] : undefined
      const a: CvAgent = { ...base, id: procAgentId('cx', r.pid, r.startedAt), platform: 'codex' }
      const model = f.model ?? profile?.model
      const effort = f.effort ?? (f.model ? undefined : profile?.effort)
      if (model) a.model = model
      if (effort) a.effort = effort
      a.activity = runners.some(x => x.ppid === r.pid) ? 'komut' : 'dusunme'
      if (isClaudeHosted(r.ancestors)) {
        a.claimed = true
        if (r.host > 0) a.host = r.host
      }
      out.push(a)
    } else {
      const f = flagsOf(rest)
      // an interactive agy is not a run: its conversation files say when it works
      if (!f.isPrint) continue
      const a: CvAgent = { ...base, id: procAgentId('ag', r.pid, r.startedAt), platform: 'antigravity', activity: 'dusunme' }
      if (f.model) a.model = f.model
      if (f.effort) a.effort = f.effort
      if (isClaudeHosted(r.ancestors)) {
        a.claimed = true
        if (r.host > 0) a.host = r.host
      }
      out.push(a)
    }
  }

  return out
}

/** The state that tells a run that ended from one that was never there. */
export type ProcTrack = { live: Map<string, CvAgent>; gone: Map<string, { agent: CvAgent; at: number }> }
export const newTrack = (): ProcTrack => ({ live: new Map(), gone: new Map() })
/** How long a finished run is still listed (as finished) so its desk can say so and leave. */
export const GONE_KEEP_MS = 20_000

/** This look's runs plus the ones that ended since the last look (finished, kept a little while). */
export function trackProcesses(track: ProcTrack, current: readonly CvAgent[], now: number): CvAgent[] {
  const ids = new Set(current.map(a => a.id))
  for (const [id, a] of track.live) {
    if (!ids.has(id)) track.gone.set(id, { agent: { ...a, status: 'bitti', lastAt: Math.floor(now / 1000) * 1000, endedAt: Math.floor(now / 1000) * 1000 }, at: now })
  }
  track.live = new Map(current.map(a => [a.id, a]))
  for (const [id, g] of track.gone) if (now - g.at > GONE_KEEP_MS || ids.has(id)) track.gone.delete(id)

  return [...current, ...[...track.gone.values()].map(g => g.agent)]
}

/** The time within which an Antigravity conversation file written to counts as at work. */
export const AG_WORK_MS = 45_000

/**
 * The Antigravity conversations that are being written to (the app's, and the CLI's interactive ones): one
 * agent per conversation, seen by its database file's last write; no content is read. A CLI run in print mode
 * is already a process: that many of the CLI's newest writes are its own and are not counted again.
 */
export function agentsOfConversations(app: ReadonlyArray<{ name: string; mtimeMs: number }>, cli: ReadonlyArray<{ name: string; mtimeMs: number }>, printRuns: number, now: number): CvAgent[] {
  const latest = (entries: ReadonlyArray<{ name: string; mtimeMs: number }>) => {
    const by = new Map<string, number>()
    for (const e of entries) {
      const m = /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.db(?:-wal)?$/i.exec(e.name)
      if (!m || now - e.mtimeMs > AG_WORK_MS) continue
      const id = (m[1] as string).toLowerCase()
      by.set(id, Math.max(by.get(id) ?? 0, e.mtimeMs))
    }

    return [...by.entries()].sort((a, b) => b[1] - a[1])
  }
  const mine = latest(cli).slice(Math.max(0, printRuns))
  const out: CvAgent[] = []
  for (const [uuid, at] of [...latest(app), ...mine]) {
    const sec = Math.floor(at / 1000) * 1000
    out.push({ id: conversationAgentId(uuid), platform: 'antigravity', depth: 0, name: '', status: 'calisiyor', activity: 'dusunme', lastAt: sec, tools: 0, toolErrors: 0 })
  }

  return out
}

/** The runs another chat found a moment ago (the shared file's `{ at, agents }`), if it is fresh enough. */
export function readSharedProcs(text: string, now: number, maxAgeMs: number): CvAgent[] | undefined {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return undefined
  }
  if (!raw || typeof raw !== 'object') return undefined
  const r = raw as { at?: unknown; agents?: unknown }
  if (typeof r.at !== 'number' || !Array.isArray(r.agents) || now - r.at > maxAgeMs || r.at - now > 5000) return undefined
  const ID = /^(cx|ag)-[0-9a-f]{16}$/
  const out: CvAgent[] = []
  for (const x of r.agents.slice(0, MAX_ROWS)) {
    if (!x || typeof x !== 'object') continue
    const a = x as CvAgent
    if (typeof a.id !== 'string' || !ID.test(a.id) || (a.platform !== 'codex' && a.platform !== 'antigravity') || typeof a.lastAt !== 'number') continue
    out.push({ ...a, tools: 0, toolErrors: 0 })
  }

  return out
}

/** The agents of `list` that no agent of `rich` already is (the same platform, top level, started together, the same model). */
export function dropDuplicated(list: readonly CvAgent[], rich: readonly CvAgent[]): CvAgent[] {
  return list.filter(a => {
    if (a.status !== 'calisiyor' && a.status !== 'bitti') return true

    return !rich.some(k => {
      if (k.id === a.id || k.platform !== a.platform || k.depth !== 0 || a.depth !== 0) return false
      if (a.model && k.model && splitEffort(a.model).model !== splitEffort(k.model).model) return false
      // a run with a start time: the same start; a conversation seen by its writes: a write of the other's close by
      return a.startedAt !== undefined ? Math.abs((k.startedAt ?? k.lastAt) - a.startedAt) <= 120_000 : Math.abs(k.lastAt - a.lastAt) <= 60_000 && k.status === 'calisiyor'
    })
  })
}

/** How long the shared answer stands, as the chat that looked wrote it: a look that was dear is repeated seldom. */
export function sharedEvery(text: string, least: number, most: number): number {
  try {
    const v = (JSON.parse(text) as { every?: unknown } | null)?.every

    return typeof v === 'number' && Number.isFinite(v) ? Math.min(most, Math.max(least, v)) : least
  } catch {
    return least
  }
}

/**
 * How soon the process list is looked at again after a look that took `tookMs`. Starting a process holds the whole
 * chat for as long as Windows takes to start it (0.7 to 4 s each on a loaded computer, measured 2026-12-27), so a
 * dear look is spread out: four times its own time while a run is there to follow, ten times while there is none.
 */
export const lookAgainIn = (tookMs: number, isAnyRunning: boolean): number =>
  isAnyRunning ? Math.min(60_000, Math.max(8000, tookMs * 4)) : Math.min(300_000, Math.max(8000, tookMs * 10))

// Auto compact, shared by two mods that both offer it (kota-bandi and piksel-ofis):
// one setting per chat in a folder both read and write, and one runner. With both
// installed the chat compacts once, set from either; with either alone it still works.
// The folder holds small files only: `<chat>.json` (the setting) and `<mod>.alive`
// (when that mod last looked in), so two writers never edit the same file at once.
import type { EngineInterface } from 'claude-code'

import { DAY, healthOf, sweepIfDue, type Health, type SweepResult, type SweepRule } from './kaynak'

export type SharedAuto = { isOn: boolean; at: number; t: number }

/**
 * A runner that has not looked in for this long is gone (uninstalled, disabled). Longer than the band's slowest beat
 * (24 s once idle for an hour): a quiet band is never taken for a gone one, so two never compact one chat.
 */
const ALIVE_MS = 60_000
const FOLDER = 'claude-auto-compact'

let base: string | undefined

async function folder($: EngineInterface): Promise<string | undefined> {
  if (base) return base
  try {
    base = await locate($)
  } catch {
    base = undefined
  }

  return base
}

async function locate($: EngineInterface): Promise<string | undefined> {
  const home = (await $.env.get('HOME')) ?? (await $.env.get('USERPROFILE'))
  const config = (await $.env.get('CLAUDE_CONFIG_DIR')) ?? (home ? `${home}/.claude` : undefined)
  base = config ? `${config.replace(/\\/g, '/')}/plugins/data/${FOLDER}` : undefined

  return base
}

const safe = (chat: string) => chat.replace(/[^\w.-]/g, '_').slice(0, 80)

export async function readShared($: EngineInterface, chat: string): Promise<SharedAuto | undefined> {
  const dir = await folder($)
  if (!dir) return undefined
  try {
    const v = JSON.parse(String(await $.fs.read(`${dir}/${safe(chat)}.json`))) as Partial<SharedAuto>
    if (typeof v.isOn !== 'boolean' || typeof v.at !== 'number') return undefined

    return { isOn: v.isOn, at: v.at, t: typeof v.t === 'number' ? v.t : 0 }
  } catch {
    return undefined
  }
}

export async function writeShared($: EngineInterface, chat: string, value: SharedAuto): Promise<void> {
  const dir = await folder($)
  if (!dir) return
  try {
    await $.fs.write(`${dir}/${safe(chat)}.json`, JSON.stringify(value))
  } catch {
    // this chat still has it
  }
}

// —— the engine's own auto compact: where it really fires, and how long a mod waits for it ——
/** The engine waits this many points past its own threshold at most: past it, between turns, a mod compacts itself. */
export const ENGINE_GRACE = 10
// (the engine's compaction buffer and its summary reserve, in tokens: see engineAtOf)
const ENGINE_BUFFER = 33_000
const ENGINE_RESERVE = 20_000

/** CLAUDE_AUTOCOMPACT_PCT_OVERRIDE as the engine takes it (a number 1-100), else undefined. */
export function pctOverrideOf(raw: string | undefined): number | undefined {
  if (raw === undefined || raw.trim() === '') return undefined
  const n = Number(raw.trim())

  return Number.isFinite(n) && n >= 1 && n <= 100 ? n : undefined
}

/**
 * The engine's threshold over the model's window, as a %; undefined when auto compact is off or unknown. The
 * breakdown's threshold leaves CLAUDE_AUTOCOMPACT_PCT_OVERRIDE out: with it set the engine compacts at
 * min(threshold, pct % of (window − 20K)), that window being threshold + 33K.
 * shortcut: the formula is read off measured compactions (0.75 × (400K − 20K) = 285K), not a documented one; an
 * engine that counts it otherwise puts this a few points off, never off the scale.
 */
export function engineAtOf(b: { autoCompactThreshold?: number; isAutoCompactEnabled?: boolean } | undefined, window: number, pctOverride?: number): number | undefined {
  if (b?.isAutoCompactEnabled === false) return undefined
  const threshold = b?.autoCompactThreshold
  if (threshold === undefined || !(window > 0)) return undefined
  if (threshold <= 100) return threshold
  const real = pctOverride === undefined ? threshold : Math.min(threshold, (pctOverride / 100) * (threshold + ENGINE_BUFFER - ENGINE_RESERVE))

  return (100 * real) / window
}

/** Whether the engine compacts first (its threshold at or below the mod's %) and is still within its grace at `pct`. */
export const engineHolds = (engineAt: number | undefined, at: number, pct: number): boolean => engineAt !== undefined && engineAt <= at && pct < engineAt + ENGINE_GRACE

/**
 * What Claude's own context bar reads: the tokens over ITS compaction window (`breakdown.rawMaxTokens`: 597K under
 * 'auto', 400K if set so), not the model's. Undefined when the two windows agree (within 5 %) or either is unknown,
 * so the office shows a second figure only where it differs from its own.
 */
export function claudePctOf(tokens: number | undefined, modelWindow: number, claudeWindow: number | undefined): number | undefined {
  if (tokens === undefined || !(modelWindow > 0) || claudeWindow === undefined || !(claudeWindow > 0) || claudeWindow >= modelWindow * 0.95) return undefined

  return Math.min(999, Math.max(0, Math.round((100 * tokens) / claudeWindow)))
}

// The limits' forecast, account wide (`kota-tahmin.json`): kota-bandi writes what it forecast, piksel-ofis reads it,
// so the two mods never tell two stories for one window. One small file, last writer wins (every chat sees one account).
export const FORECAST_FILE = 'kota-tahmin.json'

/** A file of the shared folder by name (`FORECAST_FILE`), or undefined. */
export async function readSharedFile($: EngineInterface, name: string): Promise<string | undefined> {
  const dir = await folder($)
  if (!dir) return undefined
  const text = await $.fs.read(`${dir}/${name}`).catch(() => undefined)

  return typeof text === 'string' ? text : undefined
}

export async function writeSharedFile($: EngineInterface, name: string, text: string): Promise<void> {
  const dir = await folder($)
  if (!dir) return
  await $.fs.write(`${dir}/${name}`, text).catch(() => undefined)
}

// The beat is per chat: another chat's band running says nothing of this one (a chat where the band is off,
// not the owner copy or not loaded would otherwise be left with nobody to run its auto compact).
const aliveFile = (dir: string, mod: string, chat?: string) => (chat ? `${dir}/${mod}.${safe(chat)}.alive` : `${dir}/${mod}.alive`)

/** Says this mod is here and running auto compact in this chat. */
export async function beat($: EngineInterface, mod: string, now: number, chat?: string): Promise<void> {
  const dir = await folder($)
  if (!dir) return
  try {
    await $.fs.write(aliveFile(dir, mod, chat), String(now))
  } catch {
    // the next beat tries again
  }
}

/** Whether another mod has looked in lately in this chat: that one runs auto compact here. */
export async function isAlive($: EngineInterface, mod: string, now: number, chat?: string): Promise<boolean> {
  const dir = await folder($)
  if (!dir) return false
  try {
    return now - Number(await $.fs.read(aliveFile(dir, mod, chat))) < ALIVE_MS
  } catch {
    return false
  }
}

// What the folder may keep. A chat's setting is a few bytes, but chats come and go: a setting not written for
// 30 days, or past the newest 100, goes; a beat file older than a day belongs to a chat or mod long gone (a live
// one is rewritten every few seconds). The folder's own mark (`.temizlik.json`) is no rule's: it stays.
export const SHARED_RULES: readonly SweepRule[] = [
  { match: /^[^.][\w.-]*\.alive$/, maxAgeMs: DAY, keep: 60 },
  { match: /^[^.][\w.-]*\.json$/, maxAgeMs: 30 * DAY, keep: 100 },
]

/**
 * The daily rotation of the shared folder, the same mark for both mods: whichever looks first sweeps. The calling
 * chat's own setting file is never swept (a chat open for weeks keeps what it set).
 */
export async function sweepShared($: EngineInterface, now: number, chat?: string): Promise<SweepResult | undefined> {
  const dir = await folder($)
  if (!dir) return undefined
  try {
    return await sweepIfDue($, dir, SHARED_RULES, now, DAY, new Set(chat ? [`${safe(chat)}.json`] : []))
  } catch {
    return undefined
  }
}

export async function sharedHealth($: EngineInterface): Promise<Health | undefined> {
  const dir = await folder($)

  return dir ? healthOf($, [dir]) : undefined
}

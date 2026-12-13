// The day's cost across chats: pure parts of what register.tsx keeps in the shared store (`gun:<day>:<chat>`).
// A store written over by another chat or found broken must not change what this chat counts.

export type DayRecord = { usd?: number; base?: number }

/**
 * This chat's base (what it had cost when the day began) and spend today. The base is remembered in memory:
 * a store that lost this chat's key must not make a chat that began yesterday count its whole life as today's.
 * `memBase` first, then the store's `had`, then: a chat that began today has base 0, an older one starts counting now.
 */
export function ownSpend(o: { usd: number; day: string; sessionStartDay?: string; memBase?: number; had?: DayRecord }): { base: number; own: number } {
  const hadBase = typeof o.had?.base === 'number' && Number.isFinite(o.had.base) ? o.had.base : undefined
  const base = o.memBase ?? hadBase ?? (o.sessionStartDay === o.day ? 0 : o.usd)

  return { base, own: Math.max(0, o.usd - base) }
}

/** The day's total from every chat's record; this chat's own spend is always in it, whatever the store kept of it. */
export function dayTotal(records: readonly DayRecord[], own: number): { usd: number; sessions: number } {
  let usd = 0
  let sessions = 0
  for (const v of records) {
    const spent = Math.max(0, (v.usd ?? 0) - (v.base ?? 0))
    if (spent > 0.004) {
      usd += spent
      sessions++
    }
  }
  if (own > 0.004 && usd < own) return { usd: own, sessions: Math.max(sessions, 1) }

  return { usd, sessions }
}

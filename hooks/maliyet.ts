// Maliyet paneli: "API'den alsaydın" USD karşılığı (abonelikte ödenen ücret değildir): bu sohbet, bugün (bu
// bilgisayardaki tüm Claude Code sohbetleri), bu hafta (haftalık limitin kendi yenilenmesinden; okunamazsa bilgisayarın saatiyle Pazar 10:00) ve bu ay.
// Token toplamlarını scripts/maliyet-tara.mjs verir (günlüklerin yalnız usage/model/id/zaman alanları); dolara çevirme
// fiyat.ts'tedir. Kadran'ın hazır maliyet çıktısı (maliyet.json) varsa bugün ve ay için önce o kullanılır.
import type { CostFigure, Costs } from '../types'
import { costOf, priceOf, type Tokens } from './fiyat'
import { yerel, yerelAn } from './logic'

const DAY_MS = 86_400_000

export type Bounds = { day: number; week: number; month: number; weekEnd: number; dayKey: string; monthKey: string }

/**
 * The start (UTC ms) of this computer's today, of this week and of this month. The week starts where the account's own
 * weekly limit started (its `seven_day` reset less 7 days) when that reading is given; else the last Sunday 10:00.
 */
export function boundsOf(now: number, weekResetsAt?: string): Bounds {
  const ist = yerel(now)
  const y = ist.getUTCFullYear()
  const mo = ist.getUTCMonth()
  const d = ist.getUTCDate()
  const day = yerelAn(Date.UTC(y, mo, d))
  const month = yerelAn(Date.UTC(y, mo, 1))
  // yerel gün sayılır: geçiş haftasında da Pazar 10:00'dır
  const pazar = (n: number): number => yerelAn(Date.UTC(y, mo, d - ist.getUTCDay() - n, 10))
  let week = pazar(0)
  if (week > now) week = pazar(7)
  const reset = weekResetsAt ? Date.parse(weekResetsAt) : NaN
  // (a reset in the past or more than a week ahead is not this week's: the fixed Sunday stands)
  if (Number.isFinite(reset) && reset > now && reset - now <= 7 * DAY_MS) week = reset - 7 * DAY_MS
  const pad = (n: number) => String(n).padStart(2, '0')

  return { day, week, month, weekEnd: week + 7 * DAY_MS, dayKey: `${y}-${pad(mo + 1)}-${pad(d)}`, monthKey: `${y}-${pad(mo + 1)}` }
}

export type Bucket = Record<string, Tokens & { n: number }>
export type Scan = { at: number; bugun: Bucket; hafta: Bucket; ay: Bucket; sohbet: Bucket }

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0
const KEY = /^[\w.:@/[\]-]{1,80}\|[SL]$/

function bucketOf(raw: unknown): Bucket | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const out: Bucket = {}
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!KEY.test(k) || !v || typeof v !== 'object') continue
    const x = v as Record<string, unknown>
    if (!isNum(x.i) || !isNum(x.o) || !isNum(x.w5) || !isNum(x.w1) || !isNum(x.r)) continue
    out[k] = { i: x.i, o: x.o, w5: x.w5, w1: x.w1, r: x.r, n: isNum(x.n) ? x.n : 0 }
  }

  return out
}

/** The scanner's output; undefined when it is not one. */
export function parseScan(text: string): Scan | undefined {
  try {
    const o = JSON.parse(text) as Record<string, unknown>
    if (!o || o.v !== 1) return undefined
    const bugun = bucketOf(o.bugun)
    const hafta = bucketOf(o.hafta)
    const ay = bucketOf(o.ay)
    const sohbet = bucketOf(o.sohbet)
    if (!bugun || !hafta || !ay || !sohbet) return undefined

    return { at: isNum(o.at) ? o.at : 0, bugun, hafta, ay, sohbet }
  } catch {
    return undefined
  }
}

/** Another chat's scan (the scanner's own output) when it is at most `maxAgeMs` old, counts the same day, week and month, and read this chat's logs too. */
export function sharedScan(text: string, b: { day: number; week: number; month: number }, session: string, now: number, maxAgeMs: number): Scan | undefined {
  try {
    const o = JSON.parse(text) as { at?: number; bas?: unknown; sohbetler?: Record<string, unknown>; kismi?: true }
    // (a scan its time budget cut short is nobody's answer but its own)
    if (o.kismi || typeof o.at !== 'number' || now - o.at > maxAgeMs || o.at - now > 60_000 || JSON.stringify(o.bas) !== JSON.stringify([b.day, b.week, b.month])) return undefined
    const sohbet = o.sohbetler?.[session]

    return sohbet ? parseScan(JSON.stringify({ ...o, sohbet })) : undefined
  } catch {
    return undefined
  }
}

/** A bucket's cost in USD; `estimated` when a model's version is not in the price table yet, `unknown` the tokens with no price at all. */
export function usdOf(b: Bucket): { usd: number; estimated: boolean; unknown: number } {
  let usd = 0
  let estimated = false
  let unknown = 0
  for (const [key, t] of Object.entries(b)) {
    const bar = key.lastIndexOf('|')
    const p = priceOf(key.slice(0, bar), key.endsWith('|L'))
    if (!p) {
      unknown += t.i + t.o + t.w5 + t.w1 + t.r
      continue
    }
    if (!p.exact) estimated = true
    usd += costOf(t, p.price)
  }

  return { usd, estimated, unknown }
}

export type KadranCost = { at: number; today?: number; todayKey?: string; days: Array<{ day: string; usd: number }> }

/** Kadran's maliyet.json (claude platform): today's figure and the daily list; undefined if it is not that file. */
export function parseKadranCost(text: string): KadranCost | undefined {
  try {
    const o = JSON.parse(text) as Record<string, unknown>
    if (!o || o.sema !== 1) return undefined
    const c = (o.platformlar as Record<string, unknown> | undefined)?.claude as Record<string, unknown> | undefined
    if (!c || c.ilk_dizinleme_tamam !== true || !Array.isArray(c.gunluk)) return undefined
    const at = typeof o.olusturma === 'string' ? Date.parse(o.olusturma) : NaN
    if (!Number.isFinite(at)) return undefined
    const days: KadranCost['days'] = []
    for (const g of c.gunluk as unknown[]) {
      const r = g as Record<string, unknown>
      if (typeof r?.tarih === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.tarih) && isNum(r.usd)) days.push({ day: r.tarih, usd: r.usd })
    }
    const last = days[days.length - 1]

    return { at, days, ...(isNum(c.bugun_usd) ? { today: c.bugun_usd } : {}), ...(last ? { todayKey: last.day } : {}) }
  } catch {
    return undefined
  }
}

/** A Kadran figure is trusted this long after it was made. */
export const KADRAN_FRESH_MS = 10 * 60_000

/**
 * The four figures. Today and the month come from Kadran when its file is fresh and covers them (its day list
 * reaches back to the first of the month), else from the scan; the week is only the scan's (Kadran counts whole
 * days, the week turns Sunday at 10:00); this chat is the scan's, else the engine's own figure.
 */
export function combine(input: { scan?: Scan; kadran?: KadranCost; engineUsd?: number; now: number; weekResetsAt?: string }): Costs {
  const b = boundsOf(input.now, input.weekResetsAt)
  const out: Costs = { at: input.now, chat: {}, today: {}, week: {}, month: {}, estimated: false, unknown: 0, weekStart: b.week }
  const scan = input.scan
  const figure = (bucket: Bucket): CostFigure => {
    const r = usdOf(bucket)
    if (r.estimated) out.estimated = true
    out.unknown = Math.max(out.unknown, r.unknown)

    return { usd: r.usd, src: 'yerel' }
  }
  if (scan) {
    out.today = figure(scan.bugun)
    out.week = figure(scan.hafta)
    out.month = figure(scan.ay)
    out.chat = figure(scan.sohbet)
  }
  const k = input.kadran
  if (k && input.now - k.at <= KADRAN_FRESH_MS) {
    if (k.today !== undefined && k.todayKey === b.dayKey) out.today = { usd: k.today, src: 'kadran' }
    const first = k.days[0]
    if (first && first.day <= `${b.monthKey}-01`) {
      out.month = { usd: k.days.filter(d => d.day.startsWith(b.monthKey)).reduce((s, d) => s + d.usd, 0), src: 'kadran' }
    }
  }
  if (out.chat.usd === undefined && input.engineUsd !== undefined) out.chat = { usd: input.engineUsd, src: 'motor' }

  return out
}

/** '$1,234.56' ('$12.30'): two decimals and the thousands the reader expects; '—' when unknown. */
export function usdText(v: number | undefined): string {
  if (v === undefined || !Number.isFinite(v)) return '—'
  const [a, b] = Math.max(0, v).toFixed(2).split('.') as [string, string]

  return `$${a.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}.${b}`
}

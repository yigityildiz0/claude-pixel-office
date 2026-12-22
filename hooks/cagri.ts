// Açık araç çağrılarının defteri: hangi masada hangi çağrılar sürüyor, hangisi senden onay ya da cevap bekliyor.
// Masanın görüntüsü tek bir "son araç"tan değil bu defterden türetilir: paralel çağrılarda biri bitince ötekinin işi
// görünür kalır, bir onay yalnız kendi çağrısıyla kapanır. Motorun hangi olayı ne zaman yükselttiği varsayılmaz:
// çağrıya bağlanamayan istek "boşta" tutulur ve o masanın sonraki adımıyla kapanır. Yalnız bellek; `$` kullanmaz.
import type { Worker } from '../types'
import type { ToolReading } from './logic'

/** 'izin' bir araca onay, 'plan' plan onayı, 'soru' cevabını beklediği bir soru */
export type AskKind = 'izin' | 'plan' | 'soru'
export type Ask = { kind: AskKind; tool: string; at: number }
export type Call = { key: string; tool: string; r: ToolReading; at: number; sig: string; runAt?: number; ask?: Ask }

const open = new Map<string, Map<string, Call>>()
/** çağrısı bulunamayan istekler, masa ve tür başına bir tane */
const loose = new Map<string, Map<AskKind, Ask>>()
/** onaylanan masalar: görüntü bir kez "onaylandı" oynatır */
const approved = new Set<string>()
/** patron, ekipten birinin onay isteğini yansıtıyor (bildirim hangi masanın istediğini söylemez) */
let mirrors = false
let mirrorAt = 0

const sigOf = (input: unknown): string => {
  try {
    return JSON.stringify(input ?? null) ?? ''
  } catch {
    return ''
  }
}

/** Bu aracın onay isteği ne ister: soru aracı cevap, plan aracı plan onayı, ötekiler izin. */
export const askOfTool = (tool: string): AskKind => (tool === 'AskUserQuestion' ? 'soru' : tool === 'ExitPlanMode' ? 'plan' : 'izin')

/** Çağrı başladı. Soru ve plan aracı, ayrı bir istek olayı gelse de gelmese de baştan sona seni bekler. */
export function openCall(id: string, key: string, tool: string, r: ToolReading, input: unknown, at: number): Call {
  const kind = askOfTool(tool)
  const call: Call = { key, tool, r, at, sig: sigOf(input), ...(kind !== 'izin' ? { ask: { kind, tool, at } } : {}) }
  const mine = open.get(id) ?? new Map<string, Call>()
  mine.set(key, call)
  open.set(id, mine)

  return call
}

export function closeCall(id: string, key: string): void {
  const mine = open.get(id)
  mine?.delete(key)
  if (mine?.size === 0) open.delete(id)
}

export const callOf = (id: string, key: string): Call | undefined => open.get(id)?.get(key)
export const openCount = (id: string): number => open.get(id)?.size ?? 0

/** Masanın gösterdiği çağrı: açık olanların en son başlayanı. */
export function newestCall(id: string): Call | undefined {
  let last: Call | undefined
  for (const c of open.get(id)?.values() ?? []) last = c

  return last
}

/** Araç gerçekten çalışmaya başladı (izin sorulduysa verildi). Soru aracında cevap çalışırken de gelebilir: çağrı bitene dek bekler. */
export function callRuns(id: string, key: string, at: number): boolean {
  const c = callOf(id, key)
  if (!c) return false
  c.runAt = at
  if (!c.ask || c.ask.kind === 'soru') return false
  c.ask = undefined
  approved.add(id)

  return true
}

/** Bir onay isteği geldi: kimliği verilmediği için aynı araçla, henüz çalışmamış çağrıya (girdisi aynıysa ona) bağlanır. */
export function askFor(id: string, tool: string, input: unknown, at: number): void {
  const kind = askOfTool(tool)
  const waiting = [...(open.get(id)?.values() ?? [])].filter(c => c.tool === tool && c.runAt === undefined)
  const sig = sigOf(input)
  const c = waiting.find(x => x.sig === sig && !x.ask) ?? waiting.find(x => !x.ask) ?? waiting[0]
  if (c) c.ask = c.ask ?? { kind, tool, at }
  else askLoose(id, kind, tool, at)
}

export function askLoose(id: string, kind: AskKind, tool: string, at: number): void {
  const mine = loose.get(id) ?? new Map<AskKind, Ask>()
  if (!mine.has(kind)) mine.set(kind, { kind, tool, at })
  loose.set(id, mine)
}

/**
 * Masası söylenmeyen bir istek (bildirim ya da oturum durumu). Bilinen bir istek varsa odur: patronunki kalır, ekiptekini
 * patron yansıtır. Yoksa patronun henüz çalışmamış son çağrısına, o da yoksa patronun masasına yazılır.
 */
export function askSomewhere(kind: AskKind, at: number): void {
  const same = (a: Ask) => (kind === 'soru') === (a.kind === 'soru')
  if (asksOf('boss').some(same)) return
  if (kind !== 'soru' && teamAsks()) {
    if (!mirrors) mirrorAt = at
    mirrors = true
    return
  }
  const c = [...(open.get('boss')?.values() ?? [])].reverse().find(x => !x.ask && (kind === 'soru' ? x.tool.startsWith('mcp__') : x.runAt === undefined))
  if (c) c.ask = { kind, tool: kind === 'soru' ? '' : c.tool, at }
  else askLoose('boss', kind, '', at)
}

const teamAsks = (): boolean => [...new Set([...open.keys(), ...loose.keys()])].some(id => id !== 'boss' && ownAsks(id).some(a => a.kind !== 'soru'))

function ownAsks(id: string): Ask[] {
  const out: Ask[] = []
  for (const c of open.get(id)?.values() ?? []) if (c.ask) out.push(c.ask)
  out.push(...(loose.get(id)?.values() ?? []))

  return out.sort((a, b) => Number(a.kind === 'soru') - Number(b.kind === 'soru') || a.at - b.at)
}

/** Bu masanın senden beklediği her şey, en önemlisi önde (onay, sonra soru). Patron ekibin onayını da yansıtabilir. */
export function asksOf(id: string): Ask[] {
  const own = ownAsks(id)
  if (id !== 'boss' || !mirrors) return own
  if (!teamAsks()) {
    mirrors = false
    return own
  }

  return own.some(a => a.kind !== 'soru') ? own : [{ kind: 'izin', tool: '', at: mirrorAt }, ...own]
}

/** Masanın boşta duran istekleri kapandı (yeni bir çağrısı ya da adımı geldi). `isApproved`: onaylandığı için sürüyor. */
export function dropLoose(id: string, isApproved = false): boolean {
  const mine = loose.get(id)
  if (!mine) return false
  if (isApproved && (mine.has('izin') || mine.has('plan'))) approved.add(id)
  loose.delete(id)

  return true
}

/** Ekipten biri yanıtını aldı: patronun, masası söylenmeden yazılmış onay beklemesi de kapanır (kendi sorduğu kalır). */
export function dropMirror(): void {
  const mine = loose.get('boss')
  if (mine?.get('izin')?.tool === '') mine.delete('izin')
  if (mine?.size === 0) loose.delete('boss')
}

/** Bir çağrının isteği yanıtlandı ya da düştü (ret, hata). */
export function dropAsk(id: string, key: string): void {
  const c = callOf(id, key)
  if (c) c.ask = undefined
}

/** Masanın bütün istekleri düştü (turu ya da kendisi bitti). */
export function dropAsks(id: string): void {
  for (const c of open.get(id)?.values() ?? []) c.ask = undefined
  loose.delete(id)
  approved.delete(id)
}

/** Oturum artık kimseyi beklemiyor: açık her istek yanıtlanmıştır. */
export function answerAll(at: number): boolean {
  let any = loose.size > 0
  for (const id of [...loose.keys()]) dropLoose(id, true)
  for (const [id, mine] of open)
    for (const c of mine.values())
      if (c.ask) {
        any = true
        if (c.ask.kind !== 'soru') approved.add(id)
        c.ask = undefined
        c.runAt = c.runAt ?? at
      }

  return any
}

export const anyAsk = (): boolean => [...new Set([...open.keys(), ...loose.keys()])].some(id => ownAsks(id).length > 0)

/** Onaylandı mı: bir kez sorulur, sonra unutulur. */
export function takeApproved(id: string): boolean {
  return approved.delete(id)
}

export function forgetDesk(id: string): void {
  open.delete(id)
  loose.delete(id)
  approved.delete(id)
}

export function clearCalls(): void {
  open.clear()
  loose.clear()
  approved.clear()
  mirrors = false
}

/** Bir çağrıyı çalışırken gösteren alanlar. */
export function workView(c: Call): Partial<Worker> {
  const since = c.runAt ?? c.at

  return { activity: c.r.activity, site: c.r.site, tool: c.tool, bubble: c.r.bubble, detail: c.r.detail, since, screen: { ...c.r.screen, at: since } }
}

/** Seni bekleyen bir masayı gösteren alanlar. */
export function waitView(id: string, a: Ask): Partial<Worker> {
  const wait = { kind: a.kind, ...(a.tool ? { tool: a.tool } : {}), at: a.at }
  if (a.kind === 'soru') return { activity: 'waiting', since: a.at, fault: 'soru-bekle', bubble: 'Cevabını bekliyorum', detail: 'Cevap bekleniyor', screen: { kind: 'wait', label: 'Soru', at: a.at }, wait }
  if (a.kind === 'plan') return { activity: 'waiting', since: a.at, fault: 'izin-bekle', bubble: 'Plan onayını bekliyorum', detail: 'Onay bekleniyor', screen: { kind: 'wait', label: 'Plan', at: a.at }, wait }
  const what = a.tool.slice(0, 16)

  return {
    activity: 'waiting',
    since: a.at,
    fault: 'izin-bekle',
    bubble: what ? `${id === 'boss' ? 'Onayını' : 'Onay'} bekliyorum: ${what}` : 'Onayını bekliyorum!',
    detail: 'Onay bekleniyor',
    screen: { kind: 'wait', label: what || 'Onay', at: a.at },
    wait,
  }
}

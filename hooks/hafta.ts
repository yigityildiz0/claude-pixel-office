// Haftalık hakkın gidişi: ne zaman açıldı, bu hızla ne zaman biter, ne zaman yenilenir.
import type { Usage } from '../types'
import { type Lang, dil, getLang } from './dil'
import { planSekli } from './kota'
import { forecast, istanbul, yerel } from './logic'
import type { Sample } from './logic'

const SAAT = 3_600_000
const HAFTA_MS = 7 * 24 * SAAT
/** Hak bunun altına inince oda tasarruf ışığına geçer (%). */
export const TASARRUF = 15

export type Hafta = {
  /** haftanın açıldığı ve yenileneceği an */
  bas: number
  son: number
  /** kalan hak (%) */
  kalan: number
  /** bu hızla biteceği an (yenilenmeden önceyse) */
  biter?: number
  /** bu hızla yenilenmede kalacak yüzde */
  artar?: number
  /** hız ölçüldü mü */
  hizli: boolean
}
/** Haftalık pencerenin gidişi; haftalık sayaç ya da yenilenme anı yoksa boş. */
export function haftaOf(usage: Pick<Usage, 'limits' | 'samples'>, now: number): Hafta | undefined {
  const w = planSekli(usage.limits).week
  const son = w?.resetsAt ? Date.parse(w.resetsAt) : NaN
  if (!w || !Number.isFinite(son) || son <= now) return undefined
  const f = forecast(w.kind, w.pct, w.resetsAt, (usage.samples?.[w.kind] ?? []) as Sample[], now)
  const kalan = Math.max(0, Math.min(100, 100 - w.pct))

  return {
    bas: son - HAFTA_MS,
    son,
    kalan,
    // yenilenmenin eşiğinde bitecek hak yeter sayılır: iki işaret aynı saati göstermez
    biter: kalan <= 0 || (f.fullAt ?? 0) > son - SAAT ? undefined : f.fullAt,
    artar: f.atReset === undefined ? ((f.fullAt ?? 0) > son - SAAT ? 0 : undefined) : Math.max(0, 100 - f.atReset),
    hizli: f.rate !== undefined,
  }
}

const AY: Readonly<Record<string, readonly string[]>> = {
  tr: ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  de: ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'],
  es: ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'],
  fr: ['janv', 'févr', 'mars', 'avr', 'mai', 'juin', 'juil', 'août', 'sept', 'oct', 'nov', 'déc'],
}
/** '24 Ara 09.00' (bilgisayarın saati). */
export function tarihSaat(at: number): string {
  const d = yerel(at)
  const saat = istanbul(at).text.slice(0, 5)

  return `${d.getUTCDate()} ${(AY[getLang()] ?? (AY.tr as readonly string[]))[d.getUTCMonth()]} ${saat}`
}


const GUN: Readonly<Record<Lang, readonly string[]>> = {
  tr: ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'],
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  de: ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'],
  es: ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'],
  fr: ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'],
}
/** Günün kısa adı (bilgisayarın saat dilimi). */
export const gunAdi = (at: number): string => GUN[dil()][yerel(at).getUTCDay()] as string
/** 'Cum 09.00'. */
export const gunSaat = (at: number): string => `${gunAdi(at)} ${istanbul(at).text.slice(0, 5)}`

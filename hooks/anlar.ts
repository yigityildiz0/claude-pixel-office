// İşten doğan kısa anlar: kırmızı test yeşile döner, plan biter, yayın çıkar, hak yenilenir, bağlam özetlenir, ekip
// kalabalıklaşır. Yeni bir şey yoklanmaz: ofisin zaten tuttuğu değerlerin iki kare arasındaki farkına bakılır. Seni
// bekleyen biri ya da kilit varken kutlama yapılmaz, sonraya da kalmaz.
import type { Turn, Usage, Worker } from '../types'
import { durumOf, kilitOf } from './kisi'

export type AnAdi = 'zil' | 'plan' | 'roket' | 'koli' | 'su' | 'kalabalik'
export type An = { ad: AnAdi; at: number; sure: number; kim?: string; sayi?: number }
export type AnBellek = {
  sohbet: number | undefined
  bakildi: number
  hak: Readonly<Record<string, { pct: number; son: number }>>
  plan?: { done: number; total: number }
  ozet: boolean
  esik: number
  /** oynatılmış işaretler: kişi ve an */
  gorulen: ReadonlySet<string>
  suren: readonly An[]
}

export const AN_SURESI: Readonly<Record<AnAdi, number>> = { zil: 3000, plan: 3600, roket: 3600, koli: 9000, su: 4000, kalabalik: 5000 }
export const ESIKLER = [10, 50, 100] as const
/** Bu kadardır bakılmamışsa (panel kapalıydı) arada olanlar kutlanmaz. */
const ARA_MS = 3 * 60_000
/** Bu kadar eski işaret artık haber değildir. */
const TAZE_MS = 45_000
const EN_COK = 3

/** Kişinin son izlerinde: kırılan testin ardından geçen test, tamamlanan yayın. */
export function izAnlari(w: Pick<Worker, 'trail'>): { ad: 'zil' | 'roket'; t: number }[] {
  const out: { ad: 'zil' | 'roket'; t: number }[] = []
  let kirmizi = false
  for (const m of w.trail ?? []) {
    if (m.f && m.id === 'test-tube') kirmizi = true
    else if (m.s === 'ok') { if (kirmizi) out.push({ ad: 'zil', t: m.t }); kirmizi = false } else if (m.s === 'yayin') out.push({ ad: 'roket', t: m.t })
  }

  return out
}

const haklar = (u: Usage): AnBellek['hak'] => Object.fromEntries(u.limits.map(l => [l.kind, { pct: l.pct, son: l.resetsAt ? Date.parse(l.resetsAt) : NaN }]))
/** Pencere yenilendi: yenilenme anı ileri gitti ve kullanım düştü. */
const yenilendi = (once: AnBellek['hak'], simdi: AnBellek['hak']): boolean => Object.entries(simdi).some(([k, s]) => { const o = once[k]; return o !== undefined && s.son - o.son > 30 * 60_000 && o.pct - s.pct >= 5 })

/** Yeni kareye bakar: süren anlar ve bir sonrakine kalan bellek. Aynı değerlerle yeniden çağrılınca yeni an doğmaz. */
export function anlariIsle(b: AnBellek | undefined, s: { workers: readonly Worker[]; usage: Usage; turn: Turn }, sohbet: number | undefined, now: number): AnBellek {
  const boss = s.workers.find(w => w.id === 'boss')
  const ilk = !b || b.sohbet !== sohbet || now - b.bakildi > ARA_MS || now < b.bakildi - 2000
  const odada = s.workers.filter(w => w.id !== 'boss' && w.endedAt === undefined && w.activity !== 'leaving').length
  const plan = s.turn.plan ?? boss?.plan
  const ozet = boss?.activity === 'compacting'
  const izler = s.workers.flatMap(w => izAnlari(w).map(q => ({ ...q, kim: w.id, ad2: `${w.id}:${q.t}` })))
  const esik = ESIKLER.filter(e => odada >= e).pop() ?? 0
  const yeni: An[] = []
  const ekle = (ad: AnAdi, o: Partial<An> = {}): void => void yeni.push({ ad, at: now + 300, sure: AN_SURESI[ad], ...o })
  const susar = kilitOf(s.workers, now) !== undefined || s.workers.some(w => durumOf(w, now) === 'bekliyor')
  if (!ilk && !susar) {
    for (const q of izler) if (!b.gorulen.has(q.ad2) && now - q.t < TAZE_MS) ekle(q.ad, { kim: q.kim })
    if (plan && b.plan && plan.total > 1 && plan.done >= plan.total && b.plan.done < b.plan.total) ekle('plan')
    if (yenilendi(b.hak, haklar(s.usage))) ekle('koli')
    if (b.ozet && !ozet && s.usage.ctxPct === undefined) ekle('su')
    if (esik > b.esik) ekle('kalabalik', { sayi: esik })
  }

  return {
    sohbet, bakildi: now, hak: s.usage.limits.length ? haklar(s.usage) : (b?.hak ?? {}), ...(plan ? { plan: { done: plan.done, total: plan.total } } : {}), ozet,
    esik: Math.max(ilk ? 0 : b.esik, esik),
    gorulen: new Set(izler.map(q => q.ad2)),
    // sürmekte olan kutlama da susar
    suren: [...(ilk || susar ? [] : b.suren.filter(a => now < a.at + a.sure)), ...yeni].slice(-EN_COK),
  }
}

// Küçük olayların seçimi: kahve, esneme, sohbet, kedi, yağmur, kuş, kâğıt uçak, robot süpürge. İki dakikalık her
// dilimde duvar saatinden iki olay seçilir ve her biri kendi dakikasında bir kez oynar; bakışmalar aralara dağılır.
// Animasyonlar bir kez çalışır: arada yeniden çizim gerekmez. Çizimleri oda-canli.ts'te, gezintiler oda-yol.ts'te.
import type { Worker } from '../types'
import { deneyen, durumOf } from './kisi'

export type OlayAdi = 'kahve' | 'esneme' | 'sohbet' | 'kedi' | 'yagmur' | 'kus' | 'ucak' | 'supurge' | 'ufo' | 'basket' | 'cali' | 'donus'
export type Olay = { ad: OlayAdi; at: number; sure: number; kim?: string; kim2?: string }
/** Yan yana iki kişinin kısa bakışması; `sol` soldaki. */
export type Bakisma = { at: number; sure: number; sol: string; sag: string }

export const DILIM_MS = 120_000
const DAKIKA = 60_000
const SECMELER: readonly OlayAdi[] = ['kahve', 'kedi', 'kus', 'sohbet', 'esneme', 'ucak', 'yagmur', 'supurge']
const KISILI: ReadonlySet<OlayAdi> = new Set(['kahve', 'esneme', 'sohbet'])
const SURE: Readonly<Record<OlayAdi, number>> = { kahve: 16_000, esneme: 5_000, sohbet: 12_000, kedi: 24_000, yagmur: 30_000, kus: 13_000, ucak: 5_000, supurge: 22_000, ufo: 20_000, basket: 9_000, cali: 11_000, donus: 4_200 }
const karma = (n: number): number => {
  let x = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d)
  x = Math.imul(x ^ (x >>> 12), 0x297a2d39)

  return (x ^ (x >>> 15)) >>> 0
}
/** Olay dilimi: değişince resim bir kez yenilenir. */
export const dilimOf = (now: number): number => Math.floor(now / DILIM_MS)

/** Yılbaşı haftası: duvarda ışıklar, yağmur yerine kar. */
export const yilbasi = (ay: number, gun: number): boolean => (ay === 12 && gun >= 24) || (ay === 1 && gun <= 2)

/** Yerinde oturan kişilerden, masaları yan yana olanlar (soldan sağa). */
export type Komsular = readonly (readonly [string, string])[]

/** Bu dilimin olayları. Kişi isteyen olay, uygun kişi yoksa ortam olayına döner. */
export function olaylar(workers: readonly Worker[], yerinde: (id: string) => boolean, komsu: Komsular, now: number, saat: { h: number; m: number }): Olay[] {
  const d = dilimOf(now)
  // gece yarısı ziyaretçisi
  if (saat.h === 0 && saat.m < 10) return [{ ad: 'ufo', at: d * DILIM_MS + 10_000, sure: SURE.ufo }]
  const out: Olay[] = []
  // boş oda: patron oyalanır, uzun süre sessizse çalı topu geçer
  const patron = workers.find(w => w.id === 'boss')
  if (patron && workers.every(w => w.id === 'boss' || w.activity === 'leaving') && durumOf(patron, now) === 'bosta') {
    const ortam = (['kedi', 'kus', 'yagmur', 'supurge'] as const)[karma(d * 7 + 1) % 4]!
    const oyun = now - patron.since > 20 * DAKIKA && d % 3 === 0 ? 'cali' : d % 2 ? 'donus' : 'basket'
    return [
      { ad: ortam, at: d * DILIM_MS + 8000, sure: SURE[ortam] },
      { ad: oyun, at: d * DILIM_MS + 50_000 + (karma(d * 4) % 12_000), sure: SURE[oyun], ...(oyun === 'donus' ? { kim: 'boss' } : {}) },
    ]
  }
  const odada = workers.filter(w => w.id !== 'boss' && w.activity !== 'leaving' && !w.stopped && yerinde(w.id))
  const bos = odada.filter(w => ['bosta', 'bitti'].includes(durumOf(w, now)))
  const is = new Set(odada.filter(w => durumOf(w, now) === 'calisiyor').map(w => w.id))
  const uzun = odada.filter(w => is.has(w.id) && now - w.joinedAt > 3 * DAKIKA)
  const ciftler = komsu.filter(([a, b]) => is.has(a) && is.has(b))
  const kullanilan = new Set<OlayAdi>()
  for (let i = 0; i < 2; i++) {
    const at = d * DILIM_MS + i * DAKIKA + 8000 + (karma(d * 4 + i) % 12_000)
    let ad = SECMELER[karma(d * 7 + i * 3 + 1) % SECMELER.length] as OlayAdi
    const olmaz = (x: OlayAdi): boolean => kullanilan.has(x) || (KISILI.has(x) && [...kullanilan].some(y => KISILI.has(y)))
    for (let q = 0; olmaz(ad) && q < SECMELER.length; q++) ad = SECMELER[(SECMELER.indexOf(ad) + 1) % SECMELER.length] as OlayAdi
    const sira = <T,>(l: readonly T[]): T | undefined => l[karma(d * 13 + i) % Math.max(1, l.length)]
    let kim: string | undefined
    let kim2: string | undefined
    // kahveye önce boştakiler gider; kimse boşta değilse uzun süredir çalışan kısa bir mola verir
    if (ad === 'kahve') kim = sira(bos)?.id ?? sira(uzun)?.id
    else if (ad === 'esneme') kim = sira([...bos, ...uzun])?.id
    else if (ad === 'sohbet') [kim, kim2] = sira(ciftler) ?? []
    if (kim === undefined && KISILI.has(ad)) ad = (['kus', 'kedi', 'supurge'] as const).find(x => !kullanilan.has(x)) ?? 'kus'
    kullanilan.add(ad)
    out.push({ ad, at, sure: SURE[ad], ...(kim === undefined ? {} : { kim }), ...(kim2 === undefined ? {} : { kim2 }) })
  }

  return out
}

/** Dilimin bakışmaları: olaylara karışmayan komşular ara ara birbirine döner. */
export function bakismalar(komsu: Komsular, olay: readonly Olay[], now: number): Bakisma[] {
  const d = dilimOf(now)
  const mesgul = new Set(olay.flatMap(o => [o.kim, o.kim2]))
  const l = komsu.filter(([a, b]) => !mesgul.has(a) && !mesgul.has(b))
  const out: Bakisma[] = []
  for (let i = 0; i < Math.min(4, l.length); i++) {
    const [sol, sag] = l[karma(d * 31 + i * 5) % l.length]!
    if (out.some(q => q.sol === sol || q.sag === sag || q.sol === sag || q.sag === sol)) continue
    out.push({ at: d * DILIM_MS + 4000 + i * 29_000 + (karma(d * 17 + i) % 9000), sure: 1750, sol, sag })
  }
  return out
}

export type DurumSahnesi = 'takilan' | 'deneyen' | 'biten' | 'iptal'
/** Kişinin masasındaki hâl: kırmızı ışık, dönen ok, tik ya da toplanmış koli. */
export function sahneOf(w: Worker, now: number): DurumSahnesi | undefined {
  if (w.stopped) return 'iptal'
  const d = durumOf(w, now)
  if (d === 'bitti') return w.activity === 'leaving' ? undefined : 'biten'
  if (d !== 'takildi') return undefined

  return deneyen(w, now) ? 'deneyen' : 'takilan'
}

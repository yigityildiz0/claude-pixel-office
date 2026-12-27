// Dokunma: kime ya da neye dokunuldu, ne diyecek, ne kadar sürecek. Saf hesap; çizimi yama.ts, düğmeleri panel.tsx yapar.
// Hiçbiri modele gitmez. Modele giden tek şey "Daha hızlı ol de" düğmesidir (hizlan).
import type { EngineInterface } from 'claude-code'
import { atom, read, update } from 'claude-code'
import type { Dokunma, TepkiDurumu, Worker } from '../types'
import type { TurAdi } from './turler'
import { sec } from './dil'
import { DURUM } from './durum'
import { durumOf } from './kisi'
import { FILM_MS, type OzelAn, ozelAn } from './esya-hareket'
import { ESYA_KIRBAC, ESYA_ORTAK, ESYA_SOZU, HAVALI, ISTIFA, KIRBAC_SOZU, OZEL_SOZ, PES, type Ruh, SOZ, type Soz, TACIM, TUR_SOZU } from './sozler'

const tepkiA = atom({ plugin: 'piksel-ofis', key: 'tepki' } as const, DURUM.tepki.ilk, DURUM.tepki.sekil)

export type EsyaAdi = keyof typeof ESYA_SOZU
export const TEPKI_MS: Readonly<Record<Dokunma['tur'], number>> = { soz: FILM_MS, kirbac: 6000, esya: FILM_MS }
/** Bu kadar arayla gelen dokunuşlar art arda sayılır. */
const ARDARDA_MS = 4000

/** Kişinin şu anki hâli: sözü bundan seçilir. */
export const ruhOf = (w: Worker, now: number): Ruh => {
  const d = durumOf(w, now)

  return w.id === 'boss' && d !== 'bekliyor' && d !== 'takildi' ? 'patron' : d
}

/** Bir hedefin söyleyebilecekleri: hâlinin sözleri ve maskotunun kendi sözü. */
export function sozlerOf(ruh: Ruh, tur: TurAdi, vurus: Dokunma['tur']): readonly Soz[] {
  if (vurus === 'kirbac') return KIRBAC_SOZU[ruh]

  return ruh === 'bekliyor' || ruh === 'takildi' ? SOZ[ruh] : [...SOZ[ruh], TUR_SOZU[tur]]
}

/** Sözü akılda tutulan hedef sayısı. */
const EN_COK_SOZ = 200
/** Süren tepki. Mod yeniden yüklenince kapatan zamanlayıcı kaybolur: süresini dolduran ya da saati ileride kalan gösterilmez. */
export const surenTepki = (s: TepkiDurumu, now: number): Dokunma | undefined => (s.son && now - s.son.at < TEPKI_MS[s.son.tur] + 500 && now - s.son.at > -2000 ? s.son : undefined)

/** Dokunuşun sonucu: aynı hedef art arda aynı sözü söylemez. */
export function dokun(s: TepkiDurumu, d: { hedef: string; tur: Dokunma['tur']; adet: number; now: number }): TepkiDurumu {
  const { hedef, tur, now } = d
  const adet = Math.max(1, d.adet)
  const anahtar = `${tur}:${hedef}`
  const son = s.soz?.[anahtar]
  const adim = adet > 1 ? 1 + (Math.imul(Math.floor(now / 7) + (s.say ?? 0) * 31, 2654435761) >>> 0) % (adet - 1) : 0
  const n = s.son && s.son.hedef === hedef && s.son.tur === tur && now - s.son.at < ARDARDA_MS ? s.son.n + 1 : 1
  // kişinin son sözü karakterinin kendi sözüdür: her üçüncü dokunuşta sıra ona gelir
  const kendi = tur === 'soz' && n % 3 === 0 && son !== adet - 1
  const no = kendi ? adet - 1 : son === undefined ? (Math.floor(now / 1000) + hedef.length) % adet : (son + adim) % adet

  // en yeni dokunuş sonda durur; gün boyu gelip geçenlerin kaydı birikmez
  const { [anahtar]: _eski, ...kalan } = s.soz ?? {}
  const soz = Object.fromEntries([...Object.entries(kalan).slice(1 - EN_COK_SOZ), [anahtar, no]])

  return { ...s, say: (s.say ?? 0) + 1, soz, son: { hedef, tur, no, at: now, n } }
}

/** Patronun tacı bu dokunuşta düşer. */
export const TAC_N = 4
/** Söylenecek söz; gizli sürprizler sayıya bakar (listesi .plan klasöründe). */
export function sozOf(d: Dokunma, ruh: Ruh, tur: TurAdi): Soz {
  if (d.tur === 'kirbac' && d.n >= 5 && d.n % 5 === 0) return ISTIFA
  if (d.tur === 'soz' && ruh === 'patron' && d.n >= 7 && d.n % 7 === 0) return PES
  if (d.tur === 'soz' && ruh === 'patron' && d.n % 7 === TAC_N) return TACIM
  const l = sozlerOf(ruh, tur, d.tur)

  return l[d.no % l.length] as Soz
}
export const havali = (d: Pick<Dokunma, 'hedef' | 'n'>): boolean => d.hedef.startsWith('esya:kedi') && d.n % 3 === 0
/** Karakterin kendi hareketi: kendi sözünü söylerken. */
export const kendiSozu = (s: Soz, tur: TurAdi): boolean => s === TUR_SOZU[tur]
export const esyaSozu = (d: Dokunma): readonly string[] => {
  const ad = d.hedef.slice(5).split('#')[0] as EsyaAdi
  const l: readonly (typeof ESYA_ORTAK)[number][] = d.tur === 'kirbac' ? [ESYA_KIRBAC[ad]!, ...ESYA_ORTAK] : ESYA_SOZU[ad]
  const o: OzelAn | undefined = ozelAn(ad, d.n)
  const b = havali(d) ? HAVALI : o ? OZEL_SOZ[o] : l[d.no % l.length]

  return b ? [sec(...b)] : []
}

/** Dokunulunca: durum yazılır, süresi dolunca kendiliğinden kalkar. */
export async function dokunus($: EngineInterface, hedef: string, tur: Dokunma['tur'], adet: number, gorulen?: (d: Dokunma) => void): Promise<void> {
  const now = await $.clock.now()
  let son: Dokunma | undefined
  await update($, tepkiA, s => {
    const y = dokun(s, { hedef, tur, adet, now })
    son = y.son

    return y
  })
  if (son) gorulen?.(son)
  void $.clock.after(TEPKI_MS[tur], () => void update($, tepkiA, s => (s.son?.at === now ? { ...s, son: undefined } : s)).catch(() => undefined))
}
/** Kırbacı alır ya da yerine bırakır. */
export async function kirbacDegis($: EngineInterface): Promise<void> {
  await update($, tepkiA, s => ({ ...s, kirbac: s.kirbac ? undefined : (1 as const), son: undefined }))
}

// ——— Daha hızlı ol de ————————————————————————————————————————

/** Dakikada en çok bir kez. */
export const HIZLAN_ARA = 60_000
export const hizSozu = (): string =>
  sec(
    'Daha hızlı ilerle: gereksiz adımı atla.',
    'Move faster: skip any unnecessary step.',
    'Mach schneller: Lass unnötige Schritte weg.',
    'Avanza más rápido: sáltate los pasos innecesarios.',
    'Avance plus vite : saute les étapes inutiles.',
  )
export const hizKalan = (s: TepkiDurumu, now: number): number => (s.hizlan && s.hizlan.at - now < 2000 ? Math.max(0, Math.ceil((s.hizlan.at + HIZLAN_ARA - now) / 1000)) : 0)

/**
 * Sohbete senin ağzından tek cümle iletir; motor almazsa mesaj kutusuna koyar, sen gönderirsin. Hız kipine
 * dokunmaz: yalnız sözdür, ayar değildir.
 */
export async function hizlandir($: EngineInterface): Promise<void> {
  const now = await $.clock.now()
  if (hizKalan(await read($, tepkiA), now) > 0) return
  const yaz = (nasil: 'gidiyor' | 'gitti' | 'kutuda' | 'olmadi'): Promise<unknown> => update($, tepkiA, s => ({ ...s, hizlan: { at: now, nasil } }))
  // önce kilit: çift tıklama ikinci bir mesaj üretmez
  await yaz('gidiyor')
  const text = hizSozu()
  const gitti = await $.prompt
    .submit({ text, asUser: true, wait: false })
    .then(r => r.drop === undefined)
    .catch(() => false)
  if (gitti) {
    await yaz('gitti')
    await dokunus($, 'kisi:boss', 'kirbac', KIRBAC_SOZU.patron.length)

    return
  }
  const kutuda = await $.prompt
    .fill({ text })
    .then(r => r.isFilled)
    .catch(() => false)
  await yaz(kutuda ? 'kutuda' : 'olmadi')
}

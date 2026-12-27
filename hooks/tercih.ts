// Ayarlar'daki seçimlerin kalıcı kopyası: dil ve hareket. Atom sohbetindir ve yeni sohbette ilk değerine
// döner; seçim bilgisayarındır, eklentinin deposunda durur ve her sohbetin açılışında geri gelir.
import { atom, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'
import type { UiPrefs } from '../types'
import { DILLER, type Lang, dilOf, setLang } from './dil'
import { DURUM } from './durum'
import { al, yaz } from './kalici'

const prefsA = atom({ plugin: 'piksel-ofis', key: 'prefs' } as const, DURUM.prefs.ilk, DURUM.prefs.sekil)

const TERCIH_KEY = 'tercih'
export type Tercih = Pick<UiPrefs, 'lang' | 'motion'>

/** Depodan geleni süzer: tanınmayan alan ve değer yok sayılır. */
export function tercihOf(v: unknown): Partial<Tercih> {
  const o = (typeof v === 'object' && v !== null ? v : {}) as Record<string, unknown>

  return {
    ...(DILLER.includes(o.lang as Lang) ? { lang: o.lang as Lang } : {}),
    ...(typeof o.motion === 'boolean' ? { motion: o.motion } : {}),
  }
}

/** Seçilmemiş dil: Claude'un dil ayarı, uygulamanın dili, sistemin dili; ilk tanınan. `uygulama` masaüstü uygulamasının dilidir. */
async function ilkDil($: EngineInterface, uygulama: () => Promise<unknown>): Promise<Lang | undefined> {
  return (
    dilOf(await $.settings.read({ key: 'language' }).catch(() => undefined)) ??
    dilOf(await uygulama().catch(() => undefined)) ??
    dilOf((await $.env.get('LC_ALL').catch(() => undefined)) || (await $.env.get('LANG').catch(() => undefined)))
  )
}

/** Sohbet açılırken: kayıtlı seçim bu sohbetinkinin yerine geçer; dil seçilmemişse uygulamanınki kullanılır (kaydedilmez). */
export async function loadTercih($: EngineInterface, uygulama: () => Promise<unknown>): Promise<void> {
  const held = tercihOf(await al($, TERCIH_KEY))
  const lang = held.lang ?? (await ilkDil($, uygulama))
  const yeni = lang ? { ...held, lang } : held
  if (Object.keys(yeni).length === 0) return
  if (lang) setLang(lang)
  await update($, prefsA, p => ({ ...p, ...yeni }))
}

/** Ayarlar'da değişen seçim: önce bu sohbete, sonra depoya yazılır (öteki alanlar yerinde kalır). */
export async function saveTercih($: EngineInterface, change: (p: UiPrefs) => Partial<Tercih>): Promise<void> {
  let part: Partial<Tercih> = {}
  await update($, prefsA, p => {
    part = change(p)

    return { ...p, ...part }
  })
  await yaz($, TERCIH_KEY, { ...tercihOf(await al($, TERCIH_KEY)), ...part })
}

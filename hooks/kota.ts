// Kullanım hakkı (rate limit) pencereleri: planın şekli yanıttan algılanır, sabit plana bağlanmaz.
//
// - 'five_hour' → 5 saatlik pencere ('5s'); Ultra'da yanıtta yoktur ve o zaman HİÇBİR yerde görünmez.
//   Plan değişip yanıtta yeniden belirirse kendiliğinden geri gelir.
// - 'seven_day' → haftalık pencere ('hafta'): bütün modeller.
// - 'seven_day_<ad>' / "Weekly · <Ad>" → model başına haftalık alt sayaç ('alt:<ad>'), adı genel kuralla
//   okunur ('seven_day_fable' → "Haftalık · Fable"). Yeni bir alt sayaç kod değişmeden görünür.
// - 'spend_limit' → harcama; tanınmayan tür adıyla gösterilir.
//
// Tahmin burada değil: `logic.ts` `forecast()` kendi hızını hesaplar; kota-bandi çalışıyorsa onun paylaşılan
// `kota-tahmin.json` hızını kullanır (bant ve ofis aynı pencere için aynı şeyi söylesin).
import type { LimitReading } from '../types'
import { dil, t } from './dil'

export type Pencere = '5s' | 'hafta' | 'alt' | 'harcama' | 'diger'
export type PencereBilgisi = { pencere: Pencere; alt?: string; ms?: number }

const SAAT = 3_600_000
const HAFTA_MS = 7 * 24 * SAAT

const HAFTA_ON = /^(?:seven[_ -]?day|weekly|week|7[_ -]?d(?:ay)?|hafta(?:lık)?)$/
const HAFTA_ALT = /^(?:seven[_ -]?day|weekly|week|7[_ -]?d(?:ay)?|hafta(?:lık)?)[\s_·:.\-–—]+(.+)$/

/** Bir alt sayaç adını güvenli biçime getirir ('Fable' → 'fable'); olmazsa undefined. */
function altAdi(raw: string): string | undefined {
  const s = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
  if (!s || s.length > 24) return undefined
  if (/^(all|all_models|tum|tum_modeller|tüm)$/.test(s)) return undefined

  return s
}

/** Bir rate-limit türünün penceresi. Ad listesi tutulmaz: kalıptan okunur. */
export function pencereOf(kind: string): PencereBilgisi {
  const k = String(kind ?? '')
    .trim()
    .toLowerCase()
  if (/^(five[_ -]?hour|5[_ -]?h(our)?|5s|session)$/.test(k)) return { pencere: '5s', ms: 5 * SAAT }
  if (HAFTA_ON.test(k)) return { pencere: 'hafta', ms: HAFTA_MS }
  if (k.startsWith('alt:')) {
    const a = altAdi(k.slice(4))
    return a ? { pencere: 'alt', alt: a, ms: HAFTA_MS } : { pencere: 'hafta', ms: HAFTA_MS }
  }
  const sub = HAFTA_ALT.exec(k)
  if (sub) {
    const a = altAdi(sub[1] as string)
    return a ? { pencere: 'alt', alt: a, ms: HAFTA_MS } : { pencere: 'hafta', ms: HAFTA_MS }
  }
  if (/^spend/.test(k)) return { pencere: 'harcama' }

  return { pencere: 'diger' }
}

/** Kullanılan yüzdeden kalan hak (0–100): her yüzeyde kota KALAN olarak okunur. */
export const kalanPct = (used: number): number => Math.max(0, Math.min(100, 100 - (Number.isFinite(used) ? used : 0)))

/** Pencerenin uzunluğu (ms); bilinmeyende haftalık sayılır (tahmin için). */
export const pencereMs = (kind: string): number => pencereOf(kind).ms ?? HAFTA_MS

const cap = (w: string): string => w.charAt(0).toUpperCase() + w.slice(1)
/** 'oauth_apps' → 'Oauth Apps'. */
export const altGoster = (alt: string): string => alt.split('_').filter(Boolean).map(cap).join(' ')

/** Bir limitin adı: "5 saat", "Haftalık", "Haftalık · Fable", "Harcama" (EN: "5-hour", "Weekly", …). */
export function limitLabel(kind: string): string {
  const p = pencereOf(kind)
  switch (p.pencere) {
    case '5s':
      return t('5 saat')
    case 'hafta':
      return t('Haftalık')
    case 'alt':
      return t('Haftalık · {m}', { m: altGoster(p.alt as string) })
    case 'harcama':
      return t('Harcama')
    default:
      return String(kind).replace(/_/g, ' ')
  }
}

/** Bataryanın hücre etiketi: '5S' / 'HAFTA' / 'FABLE' (EN: '5H' / 'WEEK' / 'FABLE'). */
export function limitHucre(kind: string): string {
  const p = pencereOf(kind)
  const en = dil() === 'en'
  if (p.pencere === '5s') return en ? '5H' : '5S'
  if (p.pencere === 'hafta') return en ? 'WEEK' : 'HAFTA'
  if (p.pencere === 'alt') return altGoster(p.alt as string).toLocaleUpperCase(en ? 'en-US' : 'tr-TR').slice(0, 8)
  if (p.pencere === 'harcama') return en ? 'SPEND' : 'HARCAMA'

  return String(kind).slice(0, 6).toUpperCase()
}

/** Kısa etiket (bir hücreye sığan): '5S' / 'H' / 'F' (EN '5H' / 'W' / 'F'). */
export function limitKisa(kind: string): string {
  const p = pencereOf(kind)
  const en = dil() === 'en'
  if (p.pencere === '5s') return en ? '5H' : '5S'
  if (p.pencere === 'hafta') return en ? 'W' : 'H'
  if (p.pencere === 'alt') return altGoster(p.alt as string).charAt(0).toUpperCase()

  return String(kind).charAt(0).toUpperCase()
}

/** Cetvel anahtarı: five_hour → '5s', seven_day → 'hafta', seven_day_fable → 'alt:fable'. */
export function cetvelAnahtari(kind: string): string | undefined {
  const p = pencereOf(kind)
  if (p.pencere === '5s') return '5s'
  if (p.pencere === 'hafta') return 'hafta'
  if (p.pencere === 'alt') return `alt:${p.alt}`

  return undefined
}

export type PlanSekli = {
  /** yanıtta en az bir pencere var (abonelik); yoksa plan bilinmiyor */
  known: boolean
  /** 5 saatlik pencere: yalnız yanıtta varsa */
  five?: LimitReading
  /** haftalık, bütün modeller */
  week?: LimitReading
  /** model başına haftalık alt sayaçlar (Fable …), adlarıyla */
  subs: Array<LimitReading & { alt: string }>
  spend?: LimitReading
  others: LimitReading[]
}

/** Yanıttaki pencerelerden planın şekli. */
export function planSekli(limits: readonly LimitReading[] | undefined): PlanSekli {
  const out: PlanSekli = { known: false, subs: [], others: [] }
  for (const l of limits ?? []) {
    if (!l || typeof l.kind !== 'string' || typeof l.pct !== 'number' || !Number.isFinite(l.pct)) continue
    out.known = true
    const p = pencereOf(l.kind)
    if (p.pencere === '5s' && !out.five) out.five = l
    else if (p.pencere === 'hafta' && !out.week) out.week = l
    else if (p.pencere === 'alt' && p.alt) {
      if (!out.subs.some(s => s.alt === p.alt)) out.subs.push({ ...l, alt: p.alt })
    } else if (p.pencere === 'harcama' && !out.spend) out.spend = l
    else out.others.push(l)
  }

  return out
}

/** Bütün modelleri bağlayan pencereler (kilit, yorgunluk): 5 saat (varsa) ve haftalık. */
export const genelPencereler = (p: PlanSekli): LimitReading[] => [p.five, p.week].filter((l): l is LimitReading => l !== undefined)

/** En kısa bağlayıcı pencere: 5 saat varsa o, yoksa haftalık, yoksa ilk alt sayaç. */
export const kisaPencere = (p: PlanSekli): LimitReading | undefined => p.five ?? p.week ?? p.subs[0]

/**
 * Model dışı alt sayaçlar (uygulama, ortak çalışma, ek kullanım…): adı tek parça bir model adı gibi
 * okunmayan ya da bu sözcüklerden biri olan sayaç bir modelin değildir. Liste model adı tutmaz; yalnız
 * bir modelin adı OLAMAYACAK genel sözcükleri ayıklar.
 */
const MODEL_DISI = /^(?:oauth|apps?|api|cowork|extra|credits?|usage|spend|cost|code|web|desktop|mobile|team|org|all)$/

/** 'fable' → model sayacı; 'oauth_apps' → değil. */
export const modelSayaciMi = (alt: string): boolean => /^[a-z]+(?:_?\d+(?:_\d+)*)?$/.test(alt) && !MODEL_DISI.test(alt.replace(/_?\d.*$/, ''))

/** Model sayaçlarından en çok kullanılanı (eşitlikte yanıttaki ilk); yoksa undefined. */
export function enDoluModelSayaci(p: PlanSekli): (LimitReading & { alt: string }) | undefined {
  let best: (LimitReading & { alt: string }) | undefined
  for (const s of p.subs) if (modelSayaciMi(s.alt) && (best === undefined || s.pct > best.pct)) best = s

  return best
}

/**
 * Bataryanın hücreleri (en çok iki): Max'te 5S + HAFTA, Ultra'da HAFTA + (varsa) en çok kullanılan model
 * sayacı. Model dışı sayaçlar (oauth_apps…) bataryaya girmez.
 */
export function pilHucreleri(p: PlanSekli): LimitReading[] {
  const all: LimitReading[] = [p.five, p.week, enDoluModelSayaci(p)].filter((l): l is LimitReading => l !== undefined)

  return all.slice(0, 2)
}

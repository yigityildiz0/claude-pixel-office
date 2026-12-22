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
import { t } from './dil'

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

/**
 * Model dışı alt sayaçlar (uygulama, ortak çalışma, ek kullanım…): adı tek parça bir model adı gibi
 * okunmayan ya da bu sözcüklerden biri olan sayaç bir modelin değildir. Liste model adı tutmaz; yalnız
 * bir modelin adı OLAMAYACAK genel sözcükleri ayıklar.
 */
const MODEL_DISI = /^(?:oauth|apps?|api|cowork|extra|credits?|usage|spend|cost|code|web|desktop|mobile|team|org|all)$/

/** 'fable' → model sayacı; 'oauth_apps' → değil. */
export const modelSayaciMi = (alt: string): boolean => /^[a-z]+(?:_?\d+(?:_\d+)*)?$/.test(alt) && !MODEL_DISI.test(alt.replace(/_?\d.*$/, ''))


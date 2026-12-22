// Claude API liste fiyatları: TEK YER. "API'den alsaydın" karşılığı bu tablodan hesaplanır (abonelikte ödenen gerçek
// ücret değildir). Kaynak: https://platform.claude.com/docs/en/about-claude/pricing, doğrulama tarihi 2026-12-22.
// Birim: USD / 1 milyon token. Sütunlar: giriş, 5 dk önbellek yazma, 1 saat önbellek yazma, önbellek okuma, çıkış.
// Fiyat değişirse yalnız bu dosya değişir (tests/ofis.test.tsx fiyat testi tarihi ve değerleri sabitler).

export type Price = { in: number; w5: number; w1: number; r: number; out: number }

export const PRICE_SOURCE = 'platform.claude.com/docs/en/about-claude/pricing'
export const PRICE_DATE = '2026-12-22'

const P = (inp: number, w5: number, w1: number, r: number, out: number): Price => ({ in: inp, w5, w1, r, out })

/** Anahtar: '<aile>-<sürüm>'; Haiku 5.5 için istemi 100 bin tokenı aşan istek '<anahtar>:uzun'. */
export const PRICES: Readonly<Record<string, Price>> = {
  'fable-5.2': P(8, 10, 16, 0.2, 40),
  'fable-5.1': P(10, 12.5, 20, 0.25, 50),
  'fable-5': P(10, 12.5, 20, 1, 50),
  'mythos-5.2': P(8, 10, 16, 0.2, 40),
  'mythos-5.1': P(10, 12.5, 20, 0.25, 50),
  'mythos-5': P(10, 12.5, 20, 1, 50),
  'opus-5.6': P(4, 5, 8, 0.2, 20),
  'opus-5.5': P(4, 5, 8, 0.2, 20),
  'opus-5': P(5, 6.25, 10, 0.5, 25),
  'opus-4.8': P(5, 6.25, 10, 0.5, 25),
  'opus-4.7': P(5, 6.25, 10, 0.5, 25),
  'opus-4.6': P(5, 6.25, 10, 0.5, 25),
  'opus-4.5': P(5, 6.25, 10, 0.5, 25),
  'opus-4.1': P(15, 18.75, 30, 1.5, 75),
  'opus-4': P(15, 18.75, 30, 1.5, 75),
  'sonnet-5.6': P(2, 2.5, 4, 0.1, 10),
  'sonnet-5.5': P(2, 2.5, 4, 0.1, 10),
  'sonnet-5': P(2, 2.5, 4, 0.2, 10),
  'sonnet-4.6': P(3, 3.75, 6, 0.3, 15),
  'sonnet-4.5': P(3, 3.75, 6, 0.3, 15),
  'sonnet-4': P(3, 3.75, 6, 0.3, 15),
  'haiku-5.5': P(0.1, 0.125, 0.2, 0.01, 0.5),
  'haiku-5.5:uzun': P(0.5, 0.625, 1, 0.05, 2.5),
  'haiku-4.5': P(1, 1.25, 2, 0.1, 5),
}

export type ModelKey = { family: string; version: string }

/** 'claude-opus-5-5-20251101' → { opus, 5.5 }; 'claude-3-5-sonnet' → { sonnet, 3.5 }; tanınmayan: undefined. */
export function parseModel(id: string): ModelKey | undefined {
  const m = id.toLowerCase().replace(/\[[^\]]*\]$/, '').replace(/-\d{8}$/, '').replace(/@.*$/, '')
  const fam = /(opus|sonnet|haiku|fable|mythos)/.exec(m)
  if (!fam) return undefined
  const family = fam[1] as string
  const after = new RegExp(`${family}[-_ ]?v?(\\d{1,2})(?:[-.](\\d{1,2}))?(?!\\d)`).exec(m)
  const before = /(\d{1,2})[-.](\d{1,2})[-_ ]?(?:opus|sonnet|haiku|fable|mythos)/.exec(m) ?? /claude[-_ ](\d{1,2})[-_ ](?:opus|sonnet|haiku|fable|mythos)/.exec(m)
  const hit = after ?? before
  if (!hit) return { family, version: '' }

  return { family, version: hit[2] !== undefined ? `${hit[1]}.${hit[2]}` : (hit[1] as string) }
}

const vnum = (v: string): number => {
  const [a, b] = v.split('.')

  return Number(a) * 100 + Number(b ?? 0)
}

/**
 * The price of a model id and whether it is only an estimate. A known family and version is exact; a version the
 * table does not have yet takes the nearest version below it (else the newest) of that family, marked estimated; an
 * unknown family has no price (undefined).
 */
export function priceOf(id: string, long = false): { price: Price; exact: boolean } | undefined {
  const k = parseModel(id)
  if (!k) return undefined
  const pick = (key: string): Price | undefined => (long ? PRICES[`${key}:uzun`] : undefined) ?? PRICES[key]
  const exact = k.version ? pick(`${k.family}-${k.version}`) : undefined
  if (exact) return { price: exact, exact: true }
  const own = Object.keys(PRICES)
    .filter(key => key.startsWith(`${k.family}-`) && !key.endsWith(':uzun'))
    .map(key => ({ key, v: vnum(key.slice(k.family.length + 1)) }))
    .sort((a, b) => a.v - b.v)
  if (own.length === 0) return undefined
  const want = k.version ? vnum(k.version) : Infinity
  const below = own.filter(x => x.v <= want)
  const near = (below.length > 0 ? below[below.length - 1] : own[own.length - 1]) as { key: string }
  const price = pick(near.key)

  return price ? { price, exact: false } : undefined
}

export type Tokens = { i: number; o: number; w5: number; w1: number; r: number }

/** The API-list cost in USD of these tokens at that price. */
export const costOf = (t: Tokens, p: Price): number => (t.i * p.in + t.o * p.out + t.w5 * p.w5 + t.w1 * p.w1 + t.r * p.r) / 1_000_000

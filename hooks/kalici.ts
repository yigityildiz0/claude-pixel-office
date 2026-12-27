// Eklentinin deposu motorun yazdığı tek bir JSON dosyasıdır ve yarım kalan bir yazım onu bozabilir: o andan sonra her
// `$.store` çağrısı hata verir ve hiçbir seçim saklanmaz. Sohbet açılırken dosyaya bakılır; bozuksa kopyası kenara
// konur, baştaki sağlam bölümü kurtarılıp dosya yeniden yazılır. O da olmazsa seçim `yedek` klasöründe durur ve depo
// düzelince oraya geçer. Yalnız adı bu eklentinin olan dosyalara dokunulur.
import type { EngineInterface } from 'claude-code'

type $ = EngineInterface
type Kayit = Record<string, unknown>
const DEPO_DOSYASI = /^piksel-ofis_.+\.json$/
/** Yedeği tutulan seçimler. */
const ONEMLI = ['tercih', 'surprizler'] as const
/** Bu kadar yeni bir dosya, başka bir sohbetin yarım yazımı olabilir. */
const DURULMA_MS = 2000

/** Metnin başındaki tam JSON nesnesi: arkasında artık kalmışsa da okunur. Nesne yoksa boş. */
export function bastakiNesne(metin: string): Kayit | undefined {
  const bas = metin.indexOf('{')
  if (bas < 0 || metin.slice(0, bas).trim() !== '') return undefined
  let derin = 0
  let yazida = false
  for (let i = bas; i < metin.length; i++) {
    const c = metin[i]
    if (yazida) {
      if (c === '\\') i++
      else if (c === '"') yazida = false
    } else if (c === '"') yazida = true
    else if (c === '{') derin++
    else if (c === '}' && --derin === 0) {
      try {
        return JSON.parse(metin.slice(bas, i + 1)) as Kayit
      } catch {
        return undefined
      }
    }
  }

  return undefined
}
const saglam = (metin: string): boolean => {
  try {
    const v = JSON.parse(metin) as unknown

    return typeof v === 'object' && v !== null && !Array.isArray(v)
  } catch {
    return false
  }
}
/** 2.x'in gün gün tuttuğu maliyet kayıtları (`gun:`) artık okunmaz. */
const eskisiz = (o: Kayit): Kayit => Object.fromEntries(Object.entries(o).filter(([k]) => !k.startsWith('gun:')))

async function kok($: $): Promise<string | undefined> {
  const ev = (await $.env.get('USERPROFILE').catch(() => undefined)) ?? (await $.env.get('HOME').catch(() => undefined))
  const dir = (await $.env.get('CLAUDE_CONFIG_DIR').catch(() => undefined)) ?? (ev ? `${ev}/.claude` : undefined)

  return dir && `${dir.replace(/\\/g, '/').replace(/\/$/, '')}/plugins`
}
const yedekYolu = (k: string, ad: string): string => `${k}/data/piksel-ofis/yedek/${ad}.json`
async function yedekOku($: $, ad: string): Promise<unknown> {
  try {
    return (JSON.parse(String(await $.fs.read(yedekYolu((await kok($)) ?? '', ad)))) as { v?: unknown } | null)?.v
  } catch {
    return undefined
  }
}

/**
 * Bozuk depoyu onarır, eskimiş kayıtları aynı yazımda atar ve yedekteki seçimleri depoya taşır. Yazım, dosya bakılan
 * hâlindeyken geçer (`ifVersion`): birlikte açılan sohbetlerden biri onarır. `sonra`: dosya yeni yazılmış, birazdan
 * yeniden bakılmalı.
 */
export async function onar($: $, now: number): Promise<'tamam' | 'sonra'> {
  const k = await kok($)
  if (!k) return 'tamam'
  let sonuc: 'tamam' | 'sonra' = 'tamam'
  for (const f of await $.fs.list(`${k}/store`).catch(() => [])) {
    if (f.kind !== 'file' || f.isLink || !DEPO_DOSYASI.test(f.name)) continue
    try {
      const yol = `${k}/store/${f.name}`
      const { version, mtimeMs } = await $.fs.stat(yol)
      const metin = String(await $.fs.read(yol))
      const iyi = saglam(metin)
      if (version === undefined || (iyi && !/"gun:/.test(metin))) continue
      if (Math.abs(now - mtimeMs) < DURULMA_MS) {
        sonuc = 'sonra'
        continue
      }
      if (!iyi) await $.fs.write(`${k}/data/piksel-ofis/bozuk/${f.name}.${Math.round(mtimeMs)}`, metin)
      const { isSet } = await $.fs.write(yol, JSON.stringify(eskisiz(bastakiNesne(metin) ?? {}), null, 2), { ifVersion: version })
      if (!isSet) sonuc = 'sonra'
    } catch {
      // kilitli ya da reddedildi: sıradaki açılış yeniden dener
    }
  }
  for (const ad of ONEMLI) {
    const v = await yedekOku($, ad)
    if (v === undefined) continue
    try {
      const held = await $.store.get(ad)
      await $.store.set(ad, (Array.isArray(v) && Array.isArray(held) ? [...new Set([...held, ...v])] : v) as never)
      await $.fs.write(yedekYolu(k, ad), '')
    } catch {
      // depo hâlâ yazılamıyor: yedek yerinde kalır
    }
  }

  return sonuc
}

/** Saklanan seçim: depo okunamıyorsa yedeği. */
export async function al($: $, ad: (typeof ONEMLI)[number]): Promise<unknown> {
  return $.store.get(ad).catch(() => yedekOku($, ad))
}

/** Seçimi saklar. Depo almazsa bir kez onarıp yeniden dener; o da olmazsa yedeğe yazar. */
export async function yaz($: $, ad: (typeof ONEMLI)[number], v: unknown): Promise<void> {
  const koy = (): Promise<boolean> => $.store.set(ad, v as never).then(() => true, () => false)
  if (await koy()) return
  await onar($, await $.clock.now())
  if (await koy()) return
  const k = await kok($)
  if (k) await $.fs.write(yedekYolu(k, ad), JSON.stringify({ v })).catch(() => undefined)
}

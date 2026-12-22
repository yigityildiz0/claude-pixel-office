// Masa: oda ajanla kalır, masadaki eşya o an yaptığı işe göre değişir. Her iş dört parçadan kurulur (mobilya,
// ekran, üstteki eşya, renk); hangi eşyanın seçildiği ve kişisel köşe (bitki, kupa, poster) kimlikten türetilir.
import type { Worker } from '../types'

// ——— iş ————————————————————————————————————————————————————

export type Is =
  | 'kod'
  | 'okuma'
  | 'arama'
  | 'web'
  | 'test'
  | 'komut'
  | 'inceleme'
  | 'tasarim'
  | 'yazi'
  | 'plan'
  | 'gorsel'
  | 'ses'
  | 'video'
  | 'ise-alma'
  | 'veri'
  | 'mesaj'
export const ISLER: readonly Is[] = ['kod', 'okuma', 'arama', 'web', 'test', 'komut', 'inceleme', 'tasarim', 'yazi', 'plan', 'gorsel', 'ses', 'video', 'ise-alma', 'veri', 'mesaj']

const SES = /\.(mp3|wav|m4a|ogg|flac)$/i,
  VIDEO = /\.(mp4|mov|webm|mkv|gif)$/i,
  GORSEL = /\.(png|jpe?g|webp|psd|avif|ico)$/i,
  TASARIM = /\.(css|scss|svg|fig|less)$/i,
  YAZI = /\.(md|mdx|txt|rst|docx?|pdf|odt|tex|pptx?)$/i,
  VERI = /\.(csv|xlsx?|sqlite|db|parquet|jsonl)$/i
/** Çalıştığı dosyanın türü işi söyler; söylemiyorsa boş. */
const dosyaIsi = (ad: string): Is | undefined =>
  SES.test(ad) ? 'ses' : VIDEO.test(ad) ? 'video' : GORSEL.test(ad) ? 'gorsel' : TASARIM.test(ad) ? 'tasarim' : VERI.test(ad) ? 'veri' : YAZI.test(ad) ? 'yazi' : undefined

const TEST = /\b(test|jest|vitest|pytest|spec|playwright|tsc|lint)\b/i,
  MEDYA_KOMUT: ReadonlyArray<readonly [RegExp, Is]> = [
    [/ffmpeg|remotion|video|render/i, 'video'],
    [/whisper|tts|ses|audio|voice/i, 'ses'],
    [/comfy|imagemagick|magick|resim|image/i, 'gorsel'],
    [/sql|duckdb|pandas|veri|data/i, 'veri'],
  ]

/** Görev adından iş: ajan daha bir araca dokunmadan masası buna göre kurulur (`.plan/v4-gorev-sozlugu.md`). */
const GOREV_ISI: ReadonlyArray<readonly [Is, RegExp]> = [
  ['test', /\btest|birim sına|regresyon|ölçüm|benchmark/],
  ['video', /video|kurgu|montaj|animasyon|film/],
  ['ses', /\bses\b|seslendir|podcast|müzik|audio|dublaj/],
  ['gorsel', /görsel üret|resim|fotoğraf|\bimage|illüstrasyon|kapak/],
  ['tasarim', /tasarım|arayüz|design|\bui\b|\bux\b|logo|ikon|tema/],
  ['inceleme', /incele|review|denet|audit|eleştir|kontrol|doğrula|verify/],
  ['web', /\bweb\b|internet|site|tarayıcı|kaynak tara|literatür/],
  ['arama', /ara\b|bul\b|tara|keşf|explore|search|find|teşhis|debug|hata/],
  ['plan', /plan|yol haritası|mimari|strateji|roadmap/],
  ['veri', /veri|tablo|istatistik|analiz|data|maliyet|kota/],
  ['yazi', /yazı|metin|çevir|rapor|belge|doküman|readme|makale|özet/],
  ['mesaj', /mesaj|bildir|haber|ilet/],
  ['okuma', /oku|çalış|öğren|read/],
  ['kod', /kod|yaz|düzelt|uygula|ekle|geliştir|fix|build|implement|refactor/],
]
export function gorevIsi(gorev: string | undefined): Is | undefined {
  const s = (gorev ?? '').replace(/[İI]/g, 'i').toLowerCase()
  if (!s || /önceden başlamış|^dış görev$/.test(s)) return undefined

  return GOREV_ISI.find(([, r]) => r.test(s))?.[0]
}

/** O anki iş; düşünme gibi işi söylemeyen anlarda boş (masa olduğu gibi kalır). */
export function isOf(w: Pick<Worker, 'activity' | 'screen' | 'duty' | 'tool'>): Is | undefined {
  const ad = w.screen?.label ?? ''
  switch (w.activity) {
    case 'writing':
      return dosyaIsi(ad) ?? 'kod'
    case 'reading':
      return w.screen?.kind === 'search' || /^(Grep|Glob)$/.test(w.tool ?? '') ? 'arama' : w.duty === 'critic' ? 'inceleme' : (dosyaIsi(ad) ?? 'okuma')
    case 'running':
      return TEST.test(ad) ? 'test' : (MEDYA_KOMUT.find(([r]) => r.test(ad))?.[1] ?? 'komut')
    case 'web':
      return 'web'
    case 'planning':
      return 'plan'
    case 'delegating':
      return w.screen?.kind === 'wait' ? undefined : 'ise-alma'
    case 'messaging':
      return 'mesaj'
    default:
      return undefined
  }
}
const GOREV_VARSAYILAN: Readonly<Record<NonNullable<Worker['duty']>, Is>> = { builder: 'kod', explorer: 'okuma', evaluator: 'test', critic: 'inceleme', planner: 'plan', general: 'kod' }
/** İlk masa: görev adından, yoksa rolden. */
export const ilkIs = (w: Pick<Worker, 'task' | 'duty'>): Is => gorevIsi(w.task) ?? GOREV_VARSAYILAN[w.duty ?? 'general']

export type MasaDurumu = NonNullable<Worker['masa']>
/** Yeni iş bu kadar sürerse masa değişir (ya da art arda iki kez gelirse). */
export const MASA_MS = 8000
/**
 * Masanın titremeyen işi: ilk masa görevden kurulur; başka bir iş en az 8 sn sürerse ya da art arda iki çağrıda
 * gelirse masa ona geçer. Değişmeyen durum aynı nesneyi döndürür.
 */
export function masaIlerlet(w: Pick<Worker, 'task' | 'duty' | 'activity' | 'screen' | 'tool' | 'tools' | 'masa'>, now: number): MasaDurumu {
  const cur = w.masa ?? { is: ilkIs(w), at: now }
  const is = isOf(w)
  if (is === undefined) return cur
  if (is === cur.is) return cur.sonraki ? { is: cur.is, at: cur.at } : cur
  if (cur.sonraki !== is) return { is: cur.is, at: cur.at, sonraki: is, gorulme: now, cagri: w.tools }
  if (now - (cur.gorulme ?? now) >= MASA_MS || w.tools > (cur.cagri ?? w.tools)) return { is, at: now }

  return cur
}
export const masaIsi = (w: Pick<Worker, 'task' | 'duty' | 'masa'>): Is => (w.masa?.is as Is | undefined) ?? ilkIs(w)

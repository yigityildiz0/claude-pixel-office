// Panelin resmi: odayı panelin piksel boyunda çizdirir, okunur metnini yazar.
import type { MascotKind, Turn, Usage, Worker } from '../types'
import { L, pct, sec, t, tx } from './dil'
import { type YaziKutusu, capFps, phaseLock } from './hareket'
import { adOf, durumOf, istek, kilitOf, ozetOf, satir } from './kisi'
import { MASCOT_INFO, disAd, forecast, mascotFor } from './logic'
import type { Forecast, Sample } from './logic'
import { type Canli, type OdaSahne, odaSvg } from './oda-ciz'
import type { OdaPlan } from './oda-plan'
import { hakYazisi, sahneOf } from './oda-sahne'
import { type OdaBellek, ilerlet } from './oda-yol'
import { claudePctOf } from './shared'

export { enDarPencere, hakYazisi } from './oda-sahne'

let TEMA: 'dark' | 'light' = 'dark'
/** Bundan sonrakini uygulamanın temasıyla çizer. */
export function useHudTheme(theme: 'dark' | 'light'): void {
  TEMA = theme
}

/** Resmin öğe tavanı (en kalabalık ofiste). */
export const SVG_NODES = 2_400

export type HudInput = {
  workers: readonly Worker[]
  usage: Usage
  turn: Turn
  now: number
  motion: boolean
  /** resmin eni (px) */
  width: number
  /** panelde resme kalan boy (px); oda sığmazsa resim uzar */
  fill?: number
  /** kim nerede, kim yolda; verilmezse herkes yerinde */
  bellek?: OdaBellek
  /** masasındaki araç bu karede değişenler */
  kurulan?: ReadonlySet<string>
  /** bu dilimin küçük olayları ve kişilerin o süredeki hâli */
  olaylar?: Canli['olaylar']
  ozel?: Canli['ozel']
  gun?: Canli['gun']
  kar?: boolean
  anlar?: Canli['anlar']
}

/** Bir pencerenin kullanımı ve bu hızla ne olacağı. */
export function limitForecast(usage: Usage, kind: string, now: number): { pct: number; f: Forecast } | undefined {
  const l = usage.limits.find(x => x.kind === kind)

  return l && { pct: l.pct, f: forecast(kind, l.pct, l.resetsAt, (usage.samples?.[kind] ?? []) as Sample[], now) }
}

export const baglamYazisi = (usage: Usage): string => (usage.ctxPct === undefined ? '' : `${t('Bağlam')} ${pct(usage.ctxPct)}${claudeTag(usage)}`)

/** Panelin son satırı: bağlam, kalan hak ve odada görünmeyen arka plan işleri (ajanların, dış çalıştırmaların masası vardır). */
export function altYazisi(s: { usage: Usage; turn: Turn; workers: readonly Worker[] }, now?: number): string {
  const disari = s.workers.filter(w => w.kind === 'external' && w.taskId !== undefined && w.endedAt === undefined).length
  const n = Math.max(0, (s.turn.bg?.shell ?? 0) - disari) + (s.turn.bg?.monitor ?? 0)
  const arka = n === 0 ? '' : sec(`arka planda ${n} iş`, `${n} background ${n === 1 ? 'job' : 'jobs'}`, `${n} im Hintergrund`, `${n} en segundo plano`, `${n} en arrière-plan`)

  return [baglamYazisi(s.usage), hakYazisi(s.usage, now), arka].filter(Boolean).join(' · ')
}

/** Platformun cümledeki adı (model ailesi değil). */
export const kindName = (kind: MascotKind): string => (kind === 'gpt' ? 'Codex' : MASCOT_INFO[kind].label)

/** Resmin okunur metni: özet, kim ne yapıyor, seni bekleyen, bağlam ve hak. */
export function altMetni(input: Pick<HudInput, 'workers' | 'usage' | 'now'>): string {
  const { workers, usage, now } = input
  const o = ozetOf(workers, now)
  const kilit = kilitOf(workers, now)
  const boss = workers.find(w => w.id === 'boss')
  const ekip = workers.filter(w => w.id !== 'boss' && w.activity !== 'leaving')
  // platformu bilinmeyen, sağlayıcısının adıyla sayılır
  const platform = (w: Worker): string => { const k = mascotFor(w, false); return k === 'harici' && !w.via && !w.platform ? L(disAd(w)) : L(kindName(k)) }
  const say = new Map<string, number>()
  for (const w of ekip) if (w.endedAt === undefined) say.set(platform(w), (say.get(platform(w)) ?? 0) + 1)
  const parca = [
    tx('Claude Ofis', 'Claude Office'),
    kilit?.neden ?? '',
    ozetYazisi(o),
    ...o.bekleyen.map(w => `${adOf(w)}: ${istek(w)}`),
    boss && durumOf(boss, now) !== 'bekliyor' ? `${adOf(boss)}: ${satir(boss, now)}` : '',
    ...ekip
      .filter(w => durumOf(w, now) !== 'bekliyor')
      .slice(0, 12)
      .map(w => `${adOf(w)}: ${satir(w, now)}`),
    say.size > 0 ? `${tx('Ekip', 'Team')}: ${[...say].map(([k, n]) => `${n} ${k}`).join(', ')}` : '',
    baglamYazisi(usage),
    hakYazisi(usage, now),
  ]

  return `${parca.filter(Boolean).join('. ')}.`
}

/** '5 çalışıyor · 1 takıldı · 1 seni bekliyor · 1 bitti'; sıfır olan yazılmaz, parçalar satır sonunda bölünmez. */
export function ozetParcalari(o: ReturnType<typeof ozetOf>): Array<{ tur: 'calisan' | 'takilan' | 'bekleyen' | 'bosta' | 'biten'; yazi: string }> {
  const s = [
    { tur: 'bekleyen' as const, n: o.bekleyen.length, yazi: t('seni bekliyor') },
    { tur: 'takilan' as const, n: o.takilan, yazi: t('takıldı') },
    { tur: 'calisan' as const, n: o.calisan, yazi: tx('çalışıyor', 'working') },
    { tur: 'bosta' as const, n: o.bosta, yazi: tx('boşta', 'idle') },
    { tur: 'biten' as const, n: o.biten, yazi: tx('bitti', 'done') },
  ]

  return s.filter(x => x.n > 0).map(x => ({ tur: x.tur, yazi: `${x.n} ${x.yazi}`.replace(/ /g, '\u00a0') }))
}
export const ozetYazisi = (o: ReturnType<typeof ozetOf>): string =>
  ozetParcalari(o)
    .map(x => x.yazi.replace(/\u00a0/g, ' '))
    .join(' · ')

export type Hud = { svg: string; alt: string; width: number; height: number; yazilar: YaziKutusu[]; plan: OdaPlan }

/** Panelin resme ayırdığı boy, odanın kurulabildiği sınırlarda. */
const sayi = (v: number | undefined, yoksa: number): number => (v !== undefined && Number.isFinite(v) ? v : yoksa)
/** Sayı olmayan boy varsayılana düşer: yerleşim araması NaN ile hiç bitmezdi. */
export const resimBoyu = (width: number, fill?: number): { W: number; H: number } => ({ W: Math.round(Math.max(236, Math.min(3200, sayi(width, 440)))), H: Math.round(Math.max(200, Math.min(4000, sayi(fill, 560)))) })
/** Sahne: ana resim, dokunma yaması ve resmin imzası aynı değerlerden kurulur. */
export const hamSahne = (i: Pick<HudInput, 'workers' | 'usage' | 'turn' | 'now' | 'width' | 'fill'>) => sahneOf({ workers: i.workers, usage: i.usage, turn: i.turn, now: i.now, ...resimBoyu(i.width, i.fill), tema: TEMA })
export type HamSahne = ReturnType<typeof hamSahne>

/** Motorun kabul ettiği en uzun resim kaynağı; aşan resmi reddeder ve panel boş kalırdı. */
export const EN_UZUN = 131_072

/** Ayrıntıyı odaSvg kısar; yine sığmazsa hareket bırakılır: bilgi hiçbir kalabalıkta eksilmez. */
export function hudSvg(input: HudInput, ham: HamSahne = hamSahne(input)): Hud {
  const { gelenler, ...oda } = ham
  const b = input.bellek ?? ilerlet(undefined, oda, gelenler, input.now, false)
  const sahne: OdaSahne = { ...oda, kisiler: gelenler }
  const canli = input.motion ? { now: input.now, bellek: b, kurulan: input.kurulan, olaylar: input.olaylar, ozel: input.ozel, gun: input.gun ?? (input.kar ? ('yilbasi' as const) : undefined), anlar: input.anlar } : undefined
  let r = odaSvg({ ...sahne, canli }, b.plan)
  if (canli && r.svg.length >= EN_UZUN - 4000) r = odaSvg(sahne, b.plan)

  // döngüler duvar saatinden sürer (phaseLock); hiçbiri resmi saniyede ~30'dan sık çizdirmez (capFps)
  return { svg: canli ? capFps(phaseLock(r.svg, input.now)) : r.svg, alt: altMetni(input), width: r.width, height: r.height, yazilar: r.yazilar, plan: b.plan }
}

// —— Sayaçlar: bağlamın dökümü ——

const CATEGORY_TR: Record<string, string> = {
  'System prompt': 'Sistem istemi',
  'System tools': 'Sistem araçları',
  'MCP tools': 'MCP araçları',
  'Custom agents': 'Özel ajanlar',
  'Memory files': 'Bellek dosyaları',
  Messages: 'Mesajlar',
  Skills: 'Beceriler',
  'Slash commands': 'Komutlar',
}

/** Döküm çubuğunun renkleri, sırayla. */
export const KATEGORI_RENGI = ['#D97757', '#5FA8C4', '#A99BD0', '#8FBF7B', '#C9B25E', '#C77F9E', '#7F93B8', '#9A8F80'] as const

export function categoryName(name: string): string {
  return CATEGORY_TR[name] ?? name
}

/** ' · Claude'da %62': the second figure Claude's own bar reads (its compaction window is the smaller one), else ''. */
export function claudeTag(u: Pick<Usage, 'ctxTokens' | 'ctxWindow' | 'ctxClaudeWindow'>): string {
  const p = claudePctOf(u.ctxTokens, u.ctxWindow, u.ctxClaudeWindow)

  return p === undefined ? '' : ` · ${t("Claude'da {p}", { p: pct(p) })}`
}

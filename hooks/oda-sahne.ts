// Motorun durumu → odanın sahnesi: kim, ne yapıyor, hangi karakter; duvardaki sözler ve ışık. Çizim yoktur.
import type { MascotKind, Turn, Usage, Worker } from '../types'
import { activeLoop, actView, globalLoopOf, hareketOf } from './activities'
import { ARRIVAL_WINDOW_MS } from './bekleyis'
import { pct, sec, t } from './dil'
import { type Hafta, TASARRUF, gunAdi, gunSaat, haftaOf } from './hafta'
import { type Durum as KisiDurumu, adOf, deneyen, durumOf, istekKisa, kilitOf, kisaSoz, uyur } from './kisi'
import { genelPencereler, kalanPct, planSekli } from './kota'
import { istanbul, limitLabel, mascotFor } from './logic'
import { masaIsi } from './masa'
import { modelMaskotu } from './model'
import type { MaskotAdi } from './maskot-ortak'
import type { OdaSahne } from './oda-ciz'
import type { Durum } from './oda-plan'
import { type Evre, type Tema, evreOf } from './oda-renk'
import type { OdaGelen } from './oda-yol'
import type { Hal } from './turler'

/** Bütün işi bitiren ekip bu kadar kutlar. */
export const KUTLAMA_MS = 4000
/** Yeni gelenin masası bu sürede kişisel eşyayla dolar. */
export const YERLESME_MS = 180_000
/** Duvar saati ve haftanın "şimdi"si bu aralıkla ilerler: resim her dakika yenilenmez. */
export const SAAT_ADIMI = 5 * 60_000

// ---------------------------------------------------------------- hak
/** Bütün modelleri bağlayan pencerelerden en az hakkı kalan (model sayaçları sayılmaz). `now` verilirse yenilenme anı geçmiş ölçüm sayılmaz: o hak yenilenmiştir. */
export function enDarPencere(usage: Pick<Usage, 'limits'>, now?: number): { kind: string; kalan: number; resetsAt?: string } | undefined {
  const l = genelPencereler(planSekli(usage.limits)).filter(q => now === undefined || !q.resetsAt || !(Date.parse(q.resetsAt) <= now)).sort((a, b) => b.pct - a.pct)[0]

  return l && { kind: l.kind, kalan: kalanPct(l.pct), resetsAt: l.resetsAt }
}
/** 'Haftalık hak %38 kaldı'; ölçüm yoksa boş. */
export function hakYazisi(usage: Pick<Usage, 'limits'>, now?: number): string {
  const d = enDarPencere(usage, now)
  if (!d) return ''
  const ad = d.kind === planSekli(usage.limits).five?.kind ? sec('5 saatlik', '5-hour', '5-Std.', '5 h', '5 h') : limitLabel(d.kind)

  return sec(`${ad} hak ${pct(d.kalan)} kaldı`, `${ad} limit ${pct(d.kalan)} left`, `${ad}: noch ${pct(d.kalan)}`, `${ad}: queda ${pct(d.kalan)}`, `${ad} : reste ${pct(d.kalan)}`)
}
/** Erzak rafının altındaki söz, uzundan kısaya. */
export function hakSozleri(usage: Pick<Usage, 'limits'>, now: number): string[] {
  const d = enDarPencere(usage, now)
  if (!d) return [sec('Hak henüz ölçülmedi', 'Allowance not measured yet', 'Kontingent noch unbekannt', 'Cupo aún sin medir', 'Quota pas encore mesuré'), sec('Hak ölçülmedi', 'No limit data', 'Limit unbekannt', 'Cupo sin medir', 'Quota inconnu')]
  const p = pct(d.kalan)
  if (d.kalan <= 0) {
    const son = d.resetsAt ? Date.parse(d.resetsAt) : NaN
    const biten = sec('Hak bitti', 'Limit used up', 'Limit erreicht', 'Cupo agotado', 'Quota épuisé')
    if (!Number.isFinite(son) || son <= now) return [biten]
    const g = gunSaat(son)
    return [sec(`Hak bitti, ${g} yenilenir`, `Used up, resets ${g}`, `Verbraucht, neu ${g}`, `Agotado, vuelve ${g}`, `Épuisé, retour ${g}`), sec(`Yeni hak ${g}`, `Resets ${g}`, `Neu ${g}`, `Vuelve ${g}`, `Retour ${g}`), biten]
  }
  const bes = d.kind === planSekli(usage.limits).five?.kind

  return [
    hakYazisi(usage, now),
    bes ? sec(`5 saatlik hak ${p}`, `5-hour left ${p}`, `5-Std.-Rest ${p}`, `5 h: queda ${p}`, `5 h : reste ${p}`) : sec(`Haftalık hak ${p}`, `Weekly left ${p}`, `Wochenrest ${p}`, `Semana: ${p}`, `Semaine : ${p}`),
    sec(`Hak ${p}`, `Left ${p}`, `Rest ${p}`, `Queda ${p}`, `Reste ${p}`),
  ]
}

// ---------------------------------------------------------------- hafta çizelgesi
type Uclu = readonly [string, string, string]
const yuvarla = (at: number, ms: number): number => Math.round(at / ms) * ms
/** Çizelgenin altı: şimdi, bu hızla biteceği an, yenilenme. Uzundan kısaya; veri azsa bunu söyler. */
export function haftaSozleri(h: Hafta | undefined): Uclu[] {
  if (!h) {
    const s = sec('Haftalık ölçüm yok', 'No weekly data yet', 'Keine Wochendaten', 'Sin datos semanales', 'Pas de données hebdo')
    return [['', s, ''], ['', sec('Ölçüm yok', 'No data', 'Keine Daten', 'Sin datos', 'Pas de données'), '']]
  }
  const simdi = sec('Şimdi', 'Now', 'Jetzt', 'Ahora', 'Ici')
  const yg = gunSaat(h.son)
  const yen = sec(`${yg} yenilenir`, `Resets ${yg}`, `Neu ${yg}`, `Vuelve ${yg}`, `Retour ${yg}`)
  const yenK = sec(`${gunAdi(h.son)} yenilenir`, `Resets ${gunAdi(h.son)}`, `Neu ${gunAdi(h.son)}`, `Vuelve ${gunAdi(h.son)}`, `Retour ${gunAdi(h.son)}`)
  let uzun: string
  let orta: string
  let kisa: string
  if (h.kalan <= 0) uzun = orta = kisa = sec('Hak bitti', 'Used up', 'Verbraucht', 'Agotado', 'Épuisé')
  else if (h.biter !== undefined) {
    const b = gunSaat(yuvarla(h.biter, 15 * 60_000))
    const bg = gunAdi(h.biter)
    uzun = sec(`Bu hızla ${b} biter`, `At this pace out ${b}`, `So leer ${b}`, `Así se agota ${b}`, `Épuisé ${b} à ce rythme`)
    orta = sec(`${b} biter`, `Out ${b}`, `Leer ${b}`, `Fin ${b}`, `Fin ${b}`)
    kisa = sec(`${bg} biter`, `Out ${bg}`, `Leer ${bg}`, `Fin ${bg}`, `Fin ${bg}`)
  } else if (!h.hizli) {
    uzun = sec('Tahmin için veri az', 'Too little data to forecast', 'Zu wenig Daten für Prognose', 'Pocos datos para prever', 'Trop peu de données')
    orta = kisa = sec('Veri az', 'Few data', 'Wenig Daten', 'Pocos datos', 'Peu de données')
  } else {
    const a = pct(Math.round(h.artar ?? 0))
    uzun = sec(`Bu hızla yeter, ${a} artar`, `Enough, ${a} to spare`, `Reicht, ${a} übrig`, `Alcanza, sobra ${a}`, `Suffit, reste ${a}`)
    orta = kisa = sec('Hak yeter', 'Enough', 'Reicht', 'Alcanza', 'Suffit')
  }

  return [[simdi, uzun, yen], [simdi, orta, yen], [simdi, kisa, yenK], ['', kisa, yenK]]
}

// ---------------------------------------------------------------- karakter
const DUNYA: ReadonlySet<MaskotAdi> = new Set(['deepseek', 'glm', 'qwen', 'kimi', 'grok', 'llama'])
const TUR_MASKOTU: Readonly<Partial<Record<MascotKind, MaskotAdi>>> = { boss: 'claude', claude: 'claude', gpt: 'codex', agy: 'yildiz', harici: 'gezegen' }
/**
 * Kişinin karakteri. Kendi platformu olan (Codex, Antigravity, Harici) o platformundur; Claude'un oturumunda başka
 * bir model çalışıyorsa modelin kendi karakteri görünür. Tanınmayan her model robottur: yeni ad için kod değişmez.
 */
export function maskotOf(w: Worker, patron = w.id === 'boss'): MaskotAdi {
  const tur = mascotFor(w, patron)
  if (tur === 'diger') return modelMaskotu(w.model || w.guess)
  // platformu belli olan onun karakteridir; belli değilse modelin kendi karakteri konuşur
  if (tur === 'claude' || tur === 'boss' || (tur === 'harici' && !w.via && !w.platform)) {
    const m = modelMaskotu(w.model || w.guess)
    if (DUNYA.has(m)) return m
  }

  return TUR_MASKOTU[tur] ?? 'robot'
}

// ---------------------------------------------------------------- kişiler
const DURUM: Readonly<Record<KisiDurumu, Durum>> = { calisiyor: 'calisiyor', bekliyor: 'bekliyor', takildi: 'takildi', bosta: 'bos', bitti: 'bitti' }
export const odaDurumu = (w: Worker, now: number): Durum => {
  const d = durumOf(w, now)
  return d === 'calisiyor' && w.activity === 'thinking' ? 'dusunuyor' : DURUM[d]
}
type Dongu = ReturnType<typeof globalLoopOf>
const ELDE: ReadonlySet<string> = new Set(['yaz', 'calistir', 'oku', 'ara'])
/**
 * Kişinin odadaki hâli. Tanınan olay ve uzun süren hâller (sonsuz döngü, kota kilidi, ses vermeyen ajan…) duruşunda
 * görünür; iki araç arasındaki kısa düşünme işini elinden bırakmaz; okuyan ve arayan masasında da okur.
 */
function halOf(w: Worker, now: number, kilit: boolean, globalLoop: Dongu): { durum: Durum; hal?: Hal } {
  let durum = odaDurumu(w, now)
  if (kilit && uyur(w, now)) return { durum, hal: { h: 'uyu' } }
  const v = actView(w, { now, isBoss: w.id === 'boss', teamBusy: 0, criticBusy: false, globalLoop })
  const { h } = hareketOf(w, v, now)
  if (v.ev) return { durum, hal: { h, t0: v.ev.at, t1: v.ev.until } }
  if (v.main && (activeLoop(w.act, now)?.id === v.main.id || globalLoop?.id === v.main.id)) return { durum, hal: { h } }
  if (durum === 'dusunuyor' && v.main && ELDE.has(h)) durum = 'calisiyor'

  return durum === 'calisiyor' && (h === 'oku' || h === 'ara') ? { durum, hal: { h } } : { durum }
}
/** On dakikada ilk fincan, yirmide ikinci, kırkta üçüncü. */
const fincanOf = (yas: number): { fincan?: 1 | 2 | 3 } => (yas >= 40 * 60_000 ? { fincan: 3 } : yas >= 20 * 60_000 ? { fincan: 2 } : yas >= 10 * 60_000 ? { fincan: 1 } : {})
const gelen = (w: Worker, now: number, kilit: boolean, globalLoop: Dongu): OdaGelen => {
  const { durum, hal } = halOf(w, now, kilit, globalLoop)
  // saat geri alındıysa geliş anı ileride kalır: o kişi yeni sayılmaz
  const yas = now - w.joinedAt < -5000 ? YERLESME_MS : now - w.joinedAt
  return {
    id: w.id, n: w.n, ad: adOf(w), maskot: maskotOf(w), durum, arac: masaIsi(w),
    is: durum === 'bekliyor' ? istekKisa(w) : kisaSoz(w, now),
    ...(w.stopped ? { ek: 'iptal' as const } : durum === 'takildi' && deneyen(w, now) ? { ek: 'deneyen' as const } : {}),
    ...(durum === 'bos' ? { bosta: true } : {}),
    ...(hal ? { hal } : {}),
    ...(w.act?.loops?.some(l => l.id === 'hata-serisi' || l.id === 'sonsuz-dongu') ? { ordek: true as const } : {}),
    ...(durum === 'calisiyor' || durum === 'dusunuyor' ? fincanOf(yas) : {}),
    ...(yas < YERLESME_MS ? { kidem: yas < YERLESME_MS / 3 ? (0 as const) : (1 as const) } : {}),
    ...(yas < ARRIVAL_WINDOW_MS ? { yeni: true } : {}),
  }
}

const EVRE_ADI = (e: Evre): string => (e === 'gunduz' ? sec('Gündüz', 'Day', 'Tag', 'Día', 'Jour') : e === 'aksam' ? sec('Akşam', 'Evening', 'Abend', 'Tarde', 'Soir') : e === 'gece' ? sec('Gece', 'Night', 'Nacht', 'Noche', 'Nuit') : sec('Şafak', 'Dawn', 'Früh', 'Alba', 'Aube'))

export type SahneGirdisi = { workers: readonly Worker[]; usage: Usage; turn: Turn; now: number; W: number; H: number; tema: Tema }
export type HamSahne = Omit<OdaSahne, 'kisiler' | 'kap'> & { gelenler: OdaGelen[] }

/** Motorun verisinden sahne; ajan hiç yokken de tamdır. */
export function sahneOf(g: SahneGirdisi): HamSahne {
  const { workers, usage, turn, now } = g
  const boss = workers.find(w => w.id === 'boss')
  const h = haftaOf(usage, now)
  const dar = enDarPencere(usage, now)
  const kalan = dar?.kalan ?? 100
  const kilit = kilitOf(workers, now) !== undefined
  const bitti = kilit || (dar !== undefined && kalan <= 0)
  const son = dar?.resetsAt ? Date.parse(dar.resetsAt) : NaN
  const s = istanbul(Math.floor(now / SAAT_ADIMI) * SAAT_ADIMI)
  const p = turn.plan ?? boss?.plan
  // adımı olmayan plan plan değildir
  const plan = p && p.total > 0 ? p : undefined
  // Claude'un kilidi dış çalıştırmayı durdurmaz
  const globalLoop = kilit ? undefined : globalLoopOf(workers, now)
  const patronHali = boss && halOf(boss, now, kilit, globalLoop)
  const pay = (at: number): number => (h ? Math.max(0, Math.min(1, (at - h.bas) / (h.son - h.bas))) : 0)

  return {
    W: g.W, H: g.H, tema: g.tema,
    hak: bitti ? 'bitti' : kalan < TASARRUF ? 'kisik' : 'normal',
    saat: { h: s.h, m: s.m },
    baglam: Math.round(usage.ctxPct ?? 0),
    ...(boss?.activity === 'compacting' ? { ozetleniyor: true } : {}),
    kalan: Math.round(kalan),
    ...(plan ? { plan: { done: plan.done, total: plan.total } } : {}),
    simdi: pay(Math.floor(now / SAAT_ADIMI) * SAAT_ADIMI),
    ...(h?.biter !== undefined && h.kalan > 0 ? { biter: pay(yuvarla(h.biter, 15 * 60_000)) } : {}),
    olculdu: h !== undefined,
    ...(turn.doneAt !== undefined && now >= turn.doneAt && now - turn.doneAt < KUTLAMA_MS ? { kutla: turn.doneAt } : {}),
    patron: {
      ad: boss ? adOf(boss) : 'Claude',
      is: boss ? (odaDurumu(boss, now) === 'bekliyor' ? istekKisa(boss) : kisaSoz(boss, now)) : sec('boşta', 'idle', 'frei', 'libre', 'libre'),
      maskot: boss ? maskotOf(boss, true) : 'claude',
      durum: 'bos',
      ...patronHali,
    },
    gelenler: workers.filter(w => w.id !== 'boss' && w.activity !== 'leaving').map(w => gelen(w, now, kilit, globalLoop)),
    yazi: {
      pencere: EVRE_ADI(evreOf(s.h)),
      saat: `${String(s.h).padStart(2, '0')}:${String(s.m).padStart(2, '0')}`,
      baglam: usage.ctxPct === undefined ? sec('Bağlam ölçülmedi', 'Context unknown', 'Kontext unbekannt', 'Contexto sin dato', 'Contexte inconnu') : `${t('Bağlam')} ${pct(usage.ctxPct)}`,
      hak: hakSozleri(usage, now),
      ...(plan ? { plan: sec(`${plan.done}/${plan.total} adım bitti`, `${plan.done}/${plan.total} steps done`, `${plan.done}/${plan.total} Schritte`, `${plan.done}/${plan.total} pasos`, `${plan.done}/${plan.total} étapes`) } : {}),
      hafta: haftaSozleri(h),
      gunler: h ? Array.from({ length: 7 }, (_, i) => gunAdi(h.bas + (i + 0.5) * 86_400_000)) : [],
      kapida: sec('danışmada', 'at the desk', 'am Empfang', 'en recepción', 'à l’accueil'),
      bekleyenYok: sec('Bekleyen yok', 'No one waiting', 'Niemand wartet', 'Nadie espera', 'File vide'),
      bosMasa: sec('boş masa', 'free desk', 'freier Tisch', 'mesa libre', 'poste libre'),
      ...(bitti && Number.isFinite(son) && son > now ? { kapi: [sec('Açılış', 'Opens', 'Öffnet', 'Abre', 'Ouvre'), gunSaat(son)] as const } : {}),
    },
  }
}

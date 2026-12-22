// Panelin son karesi ve düzeni (modül belleği). Durumu durum.ts'ten okur, resmi hud.ts'e çizdirir. Resim yalnız
// kalıcı hâli değişince yenilenir: her yenileme görüntüyü baştan yükletir, sık yenilenen panel titrer.
import type { EngineInterface } from 'claude-code'
import { atom, read, update } from 'claude-code'
import type { Costs, Turn, Usage, Worker } from '../types'
import { getLang, setLang } from './dil'
import { bakismalar, dilimOf, olaylar } from './olay'
import { type An, type AnBellek, anlariIsle } from './anlar'
import { gunOf } from './an-ciz'
import { bul } from './defter'
import { DURUM, newsTime } from './durum'
import { type Gosteri, gosteriEkibi, gosteriTuru, gosteriYazisi, surenGosteri } from './gosteri'
import { type HamSahne, type Hud, altYazisi, hamSahne, hudSvg, useHudTheme } from './hud'
import { durumOf, kilitli, listeImzasi, sadeAdlar } from './kisi'
import { istanbul, yerel } from './logic'
import { masaIsi } from './masa'
import { UFUK_MS } from './oda-ciz'
import { KUTLAMA_MS } from './oda-sahne'
import { ozelHaller } from './oda-canli'
import { GERI_MS, type OdaBellek, gezdir, ilerlet, komsular, sonVaris, yoldaMi } from './oda-yol'

const costsA = atom({ plugin: 'piksel-ofis', key: 'costs' } as const, DURUM.costs.ilk, DURUM.costs.sekil)
const frameA = atom({ plugin: 'piksel-ofis', key: 'frame' } as const, DURUM.frame.ilk, DURUM.frame.sekil)
const gosteriA = atom({ plugin: 'piksel-ofis', key: 'gosteri' } as const, DURUM.gosteri.ilk, DURUM.gosteri.sekil)
const prefsA = atom({ plugin: 'piksel-ofis', key: 'prefs' } as const, DURUM.prefs.ilk, DURUM.prefs.sekil)
const turnA = atom({ plugin: 'piksel-ofis', key: 'turn' } as const, DURUM.turn.ilk, DURUM.turn.sekil)
const usageA = atom({ plugin: 'piksel-ofis', key: 'usage' } as const, DURUM.usage.ilk, DURUM.usage.sekil)
const workersA = atom({ plugin: 'piksel-ofis', key: 'workers' } as const, DURUM.workers.ilk, DURUM.workers.sekil)

type $ = EngineInterface

/** Kareler arası en az süre; haberde (görev, rapor, mesaj) daha kısa. */
const FRAME_MS = 8000
const URGENT_MS = 2500
/** Durum aynıyken kalıcı resim bu aralıkta bir yeniden denetlenir (gök ve dakikalar ilerler). */
const CHECK_MS = 15_000
/** Kimse çalışmıyorken denetim bu aralıkta: resim ancak bu dilimde bir yenilenir. */
const SAKIN_DILIM = 5 * 60_000
const DK = 60_000

/** `gosteri` varsa ekip ve tur uydurmadır (yalnız çizimde); kullanım ve maliyet hep gerçektir. */
export type Snap = { workers: Worker[]; usage: Usage; turn: Turn; costs: Costs; gosteri?: Gosteri }
export type Boy = { width: number; fill: number; theme: 'dark' | 'light'; motion: boolean }
type Size = Boy & { key: string }

let snap: Snap | undefined
let size: Size | undefined
/** `bitis`: resimdeki yürüyüşlerin bittiği an; o andan sonra yerleşmiş resim konur, eskisi bir daha yüklenmez */
/** `cizildi`: resmin çizildiği an (animasyonları oradan başlar); `at`: verisinin anı */
let frame: { key: string; liste: string; hud: Hud; at: number; cizildi: number; size: string; bitis?: number; sohbet?: number } | undefined
/** Panelin bildirdiği, henüz uyulmayan daha büyük boy ve ne zamandır öyle olduğu. */
let istenen: { width: number; fill: number; at: number } | undefined
/** Büyüyen panel bu kadar durulunca oda yeni boya oturur. */
const DURDU_MS = 3000
/** Çizici, panelin kapandığını anladı: açılınca arada olanlar yürüyüşle oynatılmaz. */
let kapandi = false
/** Bellekteki odanın sohbeti: her sohbetin patronu kendi anında gelir. */
let sohbet: number | undefined
const sohbetOf = (s: Snap): number | undefined => (s.gosteri ? -s.gosteri.bas : undefined) ?? s.workers.find(w => w.id === 'boss')?.joinedAt
const boyda = (b: Boy): Size => ({ width: b.width, fill: b.fill, theme: b.theme, motion: b.motion, key: `${b.width}x${b.fill}:${b.theme}:${b.motion}:${getLang()}` })
/** kim hangi masada, kim yolda */
let bellek: OdaBellek | undefined
/** son karede her masanın gösterdiği iş */
const masalar = new Map<string, string>()
let checked: { sig: string; key: string } | undefined
/** Yeni kare duyuruldu, henüz çizen olmadı: bu kadar sürede kimse istemezse panel kapalıdır, çizim durur. */
const BAKAN_YOK_MS = 20_000
let duyuru: number | undefined
/** Çizilen kare sayısı: panel kapalıyken artmaz (ölçüm). */
let kareler = 0
export const kareSayisi = (): number => kareler

/** Ofiste iş yok: tur kapalı, herkes boşta ya da bitirmiş. */
const issiz = (s: Snap): boolean => !s.turn.active && s.workers.every(w => w.activity === 'idle' || w.activity === 'done')

/** Odanın bu andaki hâli: kim nerede oturur, kim yürür. */
function odaOf(s: Snap, at: Size, now: number): { ham: HamSahne; key: string; b: OdaBellek } {
  useHudTheme(at.theme)
  const ham = hamSahne({ workers: s.workers, usage: s.usage, turn: s.turn, now, width: at.width, fill: at.fill })
  const { gelenler, ...oda } = ham
  if (sohbetOf(s) !== sohbet) {
    // başka sohbet: önceki ekip kapıya yürümez, yerini de devretmez
    sohbet = sohbetOf(s)
    bellek = undefined
    masalar.clear()
    bitirenler.clear()
  }
  an = anlariIsle(an, s, sohbet, now)
  const b = ilerlet(bellek, oda, gelenler, now, at.motion, kapandi)
  kapandi = false
  // kalıcı resmin anahtarı: herkes yerinde, yolda kimse yok; yürüyüşün bitmesi bunu değiştirmez
  const dilim = !at.motion ? '' : issiz(s) ? `s${Math.floor(now / SAKIN_DILIM)}` : dilimOf(now)
  const key = JSON.stringify([dilim, at.motion ? an.suren.map(a => a.ad + a.at) : '', { ...oda, kutla: undefined }, gelenler.map(p => ({ ...p, yeni: undefined })), b.yapi, [...b.kisi].map(([id, y]) => `${id}${y.tur}${y.no}`)])

  return { ham, key, b }
}

/** Çizici en geç bu kadar gecikir: ufuk dolmadan sıradaki yürüyüşler yeni kareye girer. */
const UYANMA_MS = 3000
/** Yürüyüş bitince yerleşmiş resme bu kadar sonra geçilir. */
const YERLES_MS = 400
/** Yürüyüş sürerken bu kadardan eski kare yeniden takılmaz: animasyonu baştan oynar, kişi geriye sıçrardı. */
const TAZE_MS = 250

/** Koli gelir, açılır: masadaki aracın değişmesi. */
export const KURULUM_MS = 900

/** Gösterilen resmin düzeni: dokunma katmanı düğmelerini buna göre koyar. */
let yerlesim: OdaBellek | undefined
export const yerlesimi = (): OdaBellek | undefined => yerlesim

/** İşten doğan anların belleği: iki kare arasındaki fark buradan görülür. */
let an: AnBellek | undefined
/** Az önce bitirenler: masa komşuları alkışlar (bir kez). */
const bitirenler = new Set<string>()
/** Bu dilimin olayları, bakışmaları ve alkışları; kahveye giden gerçekten yürür. */
function kucukAnlar(s: Snap, now: number, b: OdaBellek): { b: OdaBellek; canli: Pick<Parameters<typeof hudSvg>[0], 'olaylar' | 'ozel' | 'gun' | 'anlar'> } {
  const k = komsular(b, now)
  const saat = istanbul(now)
  const l = olaylar(s.workers, id => b.kisi.has(id) && !yoldaMi(b, id, now), k, now, saat)
  for (const o of l) if (o.ad === 'kahve' && o.kim !== undefined && o.at > now) b = gezdir(b, o.kim, o.at)
  const alkis = new Map<string, number>()
  for (const w of s.workers) {
    if (w.activity !== 'done' || w.stopped) { bitirenler.delete(w.id); continue }
    if (bitirenler.has(w.id)) continue
    bitirenler.add(w.id)
    if (now - w.since < 8000) for (const [x, y] of k) if (x === w.id || y === w.id) alkis.set(x === w.id ? y : x, now + 400)
  }
  // plan bitti, ekip kalabalıklaştı: yerinde çalışan herkes sevinir
  const suren: readonly An[] = an?.suren ?? []
  for (const a of suren) if (a.ad === 'plan' || a.ad === 'kalabalik') for (const w of s.workers) if (!alkis.has(w.id) && durumOf(w, now) === 'calisiyor') alkis.set(w.id, a.at)
  for (const id of bitirenler) if (!s.workers.some(w => w.id === id)) bitirenler.delete(id)
  const t = istanbulGun(now)

  return { b, canli: { olaylar: l, ozel: ozelHaller(l, bakismalar(k, l, now), alkis, now), gun: gunOf(t, getLang()), anlar: suren } }
}

/** Bugün: ay, gün, haftanın günü (1 pazartesi) ve saat. */
const istanbulGun = (now: number) => { const t = yerel(now); return { ay: t.getUTCMonth() + 1, gun: t.getUTCDate(), hafta: t.getUTCDay() || 7, h: istanbul(now).h } }

/** Oynayan resim: yeri değişen yürür. */
function drawLive(s: Snap, at: Size, now: number, o: { ham: HamSahne; b: OdaBellek }): { hud: Hud; bitis?: number } {
  const l = at.motion ? kucukAnlar(s, now, o.b) : undefined
  const b = (bellek = yerlesim = l?.b ?? o.b)
  // masası değişen: koli bir kez görünür (ilk karede ve yoldakinde görünmez)
  const kurulan = new Set<string>()
  for (const w of s.workers) {
    const is = masaIsi(w)
    if (at.motion && masalar.has(w.id) && masalar.get(w.id) !== is && !((b.kisi.get(w.id)?.yol?.length ?? 0) > 0)) kurulan.add(w.id)
    masalar.set(w.id, is)
  }
  for (const id of masalar.keys()) if (!s.workers.some(w => w.id === id)) masalar.delete(id)
  const kutla = o.ham.kutla === undefined ? 0 : o.ham.kutla + KUTLAMA_MS
  // resim yalnız ufka kadarını taşır: sırası daha sonra gelenler için yenilenir
  const varis = at.motion ? Math.min(sonVaris(b, now) ?? 0, now + UFUK_MS - UYANMA_MS) : 0
  const anBiter = at.motion && l ? Math.max(0, ...(l.canli.anlar ?? []).map(a => a.at + a.sure)) : 0
  const bitis = Math.max(0, anBiter, varis, at.motion ? kutla : 0, kurulan.size > 0 ? now + KURULUM_MS : 0)
  kareler++

  const hud = hudSvg({ workers: s.workers, usage: s.usage, turn: s.turn, now, motion: at.motion, width: at.width, fill: at.fill, bellek: b, kurulan, ...l?.canli }, o.ham)

  return { hud: s.gosteri ? { ...hud, alt: `${gosteriYazisi()}. ${hud.alt}` } : hud, bitis: bitis > 0 ? bitis : undefined }
}

/** Panelin resim dışındaki bütün sözleri; dakikalar tam dakikada ilerler. */
const sozler = (s: Snap, now: number): string => `${s.gosteri ? 'g' : ''}${altYazisi(s, now)}\n${listeImzasi(s.workers, Math.floor(now / DK) * DK)}`

export async function readSnap($: $): Promise<Snap> {
  const [workers, usage, turn, costs, demo, now] = await Promise.all([read($, workersA), read($, usageA), read($, turnA), read($, costsA), read($, gosteriA), $.clock.now()])
  const gosteri = surenGosteri(demo, workers, now)
  if (gosteri) return { workers: sadeAdlar(gosteriEkibi(gosteri, workers.find(w => w.id === 'boss'), now)), usage, turn: gosteriTuru(gosteri, now), costs, gosteri }
  // süresi doldu ya da gerçek iş başladı: gösteri bir daha dönmez
  if (demo) void update($, gosteriA, g => (g?.bas === demo.bas ? null : g)).catch(() => undefined)

  return { workers: sadeAdlar(kilitli(workers, now)), usage, turn, costs }
}

export async function paint($: $): Promise<void> {
  setLang((await read($, prefsA)).lang)
  // resim isteyen yok (terminal ya da hiç açılmamış panel): çizilecek bir şey de yok
  if (!size) return
  const now = await $.clock.now()
  if (duyuru !== undefined && now - duyuru > BAKAN_YOK_MS) {
    // son kareyi alan yok: panel kapanmış; yeniden açılınca `present` baştan çizer
    size = undefined
    frame = undefined
    duyuru = undefined
    kapandi = true
    return
  }
  if (istenen && now - istenen.at >= DURDU_MS) {
    size = boyda({ ...size, ...istenen })
    istenen = undefined
  }
  snap = await readSnap($)
  // sohbet değişti ya da saat geri alındı: eldeki kare başka bir ânındır, beklenmez
  if (frame && (frame.sohbet !== sohbetOf(snap) || now < frame.at - GERI_MS)) {
    frame = undefined
    duyuru = undefined
  }
  const wait = frame && newsTime() > frame.at ? URGENT_MS : FRAME_MS
  const yerlesti = frame?.bitis !== undefined && now >= frame.bitis + YERLES_MS
  if (frame && !yerlesti && frame.size === size.key && now - frame.at < wait) return
  const sig = `${size.key}|${Math.floor(now / (issiz(snap) ? DK : CHECK_MS))}|${JSON.stringify(snap)}`
  if (frame && !yerlesti && frame.size === size.key && checked?.sig === sig && checked.key === frame.key) return
  const o = odaOf(snap, size, now)
  const { key } = o
  const liste = sozler(snap, now)
  bellek = o.b
  checked = { sig, key }
  if (frame && !yerlesti && frame.size === size.key && frame.key === key) {
    if (frame.liste === liste) return
    // yalnız liste değişti (süre, işin cümlesi): resim aynı kalır, panelin yazıları yenilenir
    frame = { ...frame, liste, at: now }
  } else frame = { key, liste, ...drawLive(snap, size, now, o), at: now, cizildi: now, size: size.key, sohbet }
  duyuru ??= now
  await update($, frameA, n => n + 1)
  // dokunmadan görülenler: çizildiği an deftere geçer
  if (size.motion) {
    if (gunOf(istanbulGun(now), getLang())) void bul($, 'ozelgun', 0).catch(() => undefined)
    const s = istanbul(now)
    if (s.h === 0 && s.m < 10) void bul($, 'ufo', 0).catch(() => undefined)
  }
}

/** Son karenin çizildiği değerler (ilk kareden önce yok). */
export const shownSnap = (): Snap | undefined => (frame ? snap : undefined)

/** İlk bakış canlı değerlerden çizilir: zamanlayıcı kendi okumasını yapana dek bunlar geçerlidir. */
export function keepSnap(live: Snap): void {
  if (!frame) snap = live
}

/** Bu boydaki panelin resmi: son kare, boy ya da görünüş değiştiyse yenisi. */
export async function present($: $, live: Snap, at: Boy): Promise<Hud> {
  // panelin bildirdiği boy çalışırken birkaç sütun oynar: az büyüyen panel eski resmi korur, küçülen hemen
  // yeniden çizilir (büyük resim kenardan taşardı)
  const steady = size && at.width >= size.width && at.fill >= size.fill && at.width - size.width < 40 && at.fill - size.fill < 60
  const width = steady && size ? size.width : at.width
  const fill = steady && size ? size.fill : at.fill
  duyuru = undefined
  const now = await $.clock.now()
  if (width === at.width && fill === at.fill) istenen = undefined
  else if (istenen?.width !== at.width || istenen.fill !== at.fill) istenen = { width: at.width, fill: at.fill, at: now }
  size = boyda({ ...at, width, fill })
  // yürüyüşlü resim yeniden takılırsa (sekme, panel) o anki yerden sürsün; bittiyse yerleşmişi konur
  if (!frame || frame.size !== size.key || (frame.bitis !== undefined && now - frame.cizildi > TAZE_MS)) {
    const o = odaOf(live, size, now)
    // eldeki değerlerle çizildi: bekleyen haber yine ilk karede işlenir
    const veriAt = frame && newsTime() > frame.at ? frame.at : now
    frame = {
      key: o.key,
      liste: sozler(live, now),
      ...drawLive(live, size, now, o),
      at: veriAt,
      cizildi: now,
      size: size.key,
      sohbet,
    }
  }

  return frame.hud
}

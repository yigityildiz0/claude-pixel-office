// Odanın çizimi: plan + ışık → tek SVG. Her eşya ve poz bir kez tanımlanır, <use> ile çoğaltılır.
import { YOL_KAY, isikla, iz, izgara, kutu, yol } from './piksel'
import type { Izgara, Renkler } from './piksel'
import { ESYA, SAPKA, TUVAL } from './maskot-ortak'
import { TEPKI_POZU } from './turler'
import type { Hal } from './turler'
import { dil } from './dil'
import type { MaskotAdi, Poz } from './maskot-ortak'
import { MASKOTLAR } from './maskotlar'
import { ARAC, akvaryum, BALON, MASA_UST, UFAK, ZEMIN, atari, bolme, buzdolabi, cizimMasasi, duvarRafi, erzak, kapiAcik, haftaCizelgesi, kanepe, kanepeSirt, kapi, kitaplik, masa, masaTenisi, mutfak, okumaKoltugu, patronKoltugu, pencere, saat, saksiPencere, sandalye, sarmasik, sebil, sunucu, tablo, testTezgahi, toplanti, yazici, yaziTahtasi } from './oda-esya'
import type { IsAraci, MasaTonu } from './oda-esya'
import { KENAR, PANO_GECIT, kisalt, odaPlan, panoBoy, svgYazi, yaziBoyu, yaziEn } from './oda-plan'
import type { DuvarKalem, Durum, OdaGirdi, OdaPlan } from './oda-plan'
import { GUNES, evreOf, isikOf } from './oda-renk'
import type { Hak, Tema } from './oda-renk'
import type { YaziKutusu } from './hareket'
import { DIZ_MS, baslangici, bitisi, kapiKonum, yerKonum } from './oda-yol'
import type { OdaBellek, Parca } from './oda-yol'
import { canliCiz, kediGezisi, kediYeri } from './oda-canli'
import type { Ozel } from './oda-canli'
import type { Olay } from './olay'
import type { An } from './anlar'
import { FINCAN, ORDEK, SUS } from './an-ciz'
import type { Gun } from './an-ciz'

export type OdaSahne = OdaGirdi & {
  tema: Tema
  hak: Hak
  saat: { h: number; m: number }
  /** Patronun bağlamı özetleniyor. */
  ozetleniyor?: boolean
  baglam: number
  /** Haftalık haktan kalan yüzde. */
  kalan: number
  plan?: { done: number; total: number }
  /** Haftanın geçen payı ve hakkın biteceği pay (0-1); veri azsa yok. */
  simdi: number
  biter?: number
  /** Haftalık sayaç var mı; yoksa çizelge işaretsizdir. */
  olculdu?: boolean
  /** Ekip bütün işi bu anda bitirdi: birlikte sevinir. */
  kutla?: number
  /** Hareket: verilmezse resim durgundur. */
  canli?: Canli
}
export type Canli = {
  now: number
  bellek?: OdaBellek
  /** Masasındaki araç az önce değişen kişiler. */
  kurulan?: ReadonlySet<string>
  olaylar?: readonly Olay[]
  /** Olay, bakışma ve alkış süresince kişilerin hâli. */
  ozel?: ReadonlyMap<string, readonly Ozel[]>
  /** Özel gün: duvarda ve patronun masasında küçük süs. */
  gun?: Gun
  /** İşten doğan kısa anlar. */
  anlar?: readonly An[]
  /** Dokunulan eşya: kendisi kıpırdar (yalnız yamada). */
  oyna?: { ad: string; x: number; css: string }
}

const kac = svgYazi
const SAPKALI: Partial<Record<IsAraci, string>> = { test: 'baret', inceleme: 'dedektif', arama: 'dedektif', tasarim: 'bere', gorsel: 'bere', ses: 'kulaklik', kod: 'kulaklik', web: 'kaptan' }
/** Masanın iki yanındaki ufaklıklar; işe göre anlamlı, kişiye göre değişir. */
const YANI: Record<IsAraci, readonly string[]> = {
  kod: ['ordek', 'kupa', 'bitki', 'lamba'], okuma: ['kitaplar', 'lamba', 'kitaplar', 'kupa'], test: ['kalemlik', 'kaktus', 'kupa', 'lamba'], inceleme: ['kagit', 'lamba', 'kupa', 'kitaplar'],
  web: ['kupa', 'kaktus', 'cerceve', 'bitki'], plan: ['kalemlik', 'kupa', 'kagit', 'bitki'], veri: ['kagit', 'kupa', 'bitki', 'kup'], komut: ['kupa', 'kaktus', 'ordek', 'lamba'],
  tasarim: ['kalemlik', 'bitki', 'kupa', 'cerceve'], yazi: ['kagit', 'kupa', 'lamba', 'kitaplar'], arama: ['kitaplar', 'kupa', 'lamba', 'kagit'], gorsel: ['cerceve', 'kalemlik', 'bitki', 'kupa'],
  video: ['kupa', 'kalemlik', 'kaktus', 'bitki'], 'ise-alma': ['kagit', 'kupa', 'bitki', 'kalemlik'],
  ses: ['kupa', 'kaktus', 'kup', 'bitki'], mesaj: ['kagit', 'kupa', 'bitki', 'kalemlik'],
}
export const pozOf = (d: Durum, a: IsAraci, i: number): Poz =>
  d === 'bekliyor' ? 'el2' : d === 'takildi' ? 'takil' : d === 'bitti' ? 'sevin' : d === 'dusunuyor' ? 'dusun' : d === 'bos' ? (i % 2 ? 'uyu' : 'kahve') : a === 'okuma' || a === 'arama' || a === 'inceleme' ? 'oku' : a === 'plan' ? 'dusun' : i % 2 ? 'yaz2' : 'yaz1'

// ---------------------------------------------------------------- hareket
/**
 * Bütün döngüler tek ortak saatle, saniyenin çeyreğinde bir ilerler: kaç kişi olursa olsun resim saniyede en çok
 * dört kez yenilenir. Kişiden kişiye çeşit, süreden değil desenden gelir.
 */
const desen = (ad: string, d: string): string => {
  const n = d.length
  const kare = (f: (c: string) => number) => { let o = ''; let son = -1; for (let i = 0; i < n; i++) { const v = f(d[i]!); if (v !== son) o += `${Math.round((i / n) * 1000) / 10}%{opacity:${v}}`; son = v } return o + `to{opacity:${son}}` }
  return `@keyframes ${ad}a{${kare(c => (c === '1' ? 1 : 0))}}@keyframes ${ad}b{${kare(c => (c === '1' ? 0 : 1))}}.${ad}>:first-child{animation:${ad}a ${n / 4}s steps(1) infinite}.${ad}>:last-child{animation:${ad}b ${n / 4}s steps(1) infinite}`
}
/** 1: ilk poz, 0: ikinci poz; her harf çeyrek saniye. */
const DESEN: Readonly<Record<string, string>> = {
  r0: '1011010110111010', r1: '0110101011010111', r2: '1101011101010110', r3: '0101101110101101',
  g0: '1111111111111101', g1: '1111101111111111', g2: '1111111110111111',
  s0: '11001100', s1: '00110011', h: '10', bosal: '11110000',
  u0: '1111111110101000', u1: '1010001111111111',
}
/** Sistemde hareket kapalıysa hiçbir şey oynamaz: herkes yerindedir, iki pozdan yalnız ilki görünür. */
const SAKIN = `@media (prefers-reduced-motion:reduce){*{animation:none!important}}@media (prefers-reduced-motion:reduce){${Object.keys(DESEN).map(a => `.${a}>:last-child`).join()}{opacity:0}}`
const HAREKET_CSS = Object.entries(DESEN).map(([a, q]) => desen(a, q)).join('')
  + '@keyframes nef{0%,to{transform:translateY(0)}50%{transform:translateY(1px)}}.n0{animation:nef 2s steps(1) infinite}.n1{animation:nef 2s -1s steps(1) infinite}'
  + '@keyframes tit{0%{transform:translateX(0)}84%{transform:translateX(1px)}88%{transform:translateX(-1px)}92%{transform:translateX(1px)}96%,to{transform:translateX(0)}}.t{animation:tit 5s steps(1) infinite}'
  + '@keyframes gor{from,to{opacity:1}}@keyframes giz{from,to{opacity:0}}@keyframes git{from{transform:translate(var(--a))}to{transform:translate(var(--b))}}@keyframes kay{from{transform:translate(var(--a))}to{transform:translate(0,0)}}@keyframes damla{from{transform:translateY(-12px)}to{transform:translateY(0)}}'
const sn = (ms: number): string => `${Math.round(ms) / 1000}s`
/** Resim en çok bu kadar ilerisini taşır; sonra başlayan yürüyüş bir sonraki resimdedir. */
export const UFUK_MS = 9000
const kisiNo = (id: string): number => { let h = 7; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0; return h % 997 }
/** Oturanın iki pozu ve ritmi. */
const ritimOf = (d: Durum, a: IsAraci, no: number, koltuk: boolean): { a: Poz; b?: Poz; r: string } => {
  if (d === 'bekliyor') return { a: 'el1', b: 'el2', r: 's' + (no % 2) }
  if (d === 'takildi') return { a: 'takil', r: 't' }
  if (d === 'bitti') return { a: 'sevin', b: 'dur', r: 's' + (no % 2) }
  if (d === 'dusunuyor') return { a: 'dusun', r: 'n' + (no % 2) }
  if (d === 'bos') return koltuk ? { a: no % 2 ? 'uyu' : 'kahve', r: 'n' + (no % 2) } : { a: 'dur', b: 'kirp', r: 'g' + (no % 3) }
  // iş değişince duruş da değişir: okuyan okur, arayan bakıp yazar, denetleyen ve planlayan durup düşünür
  if (a === 'okuma') return { a: 'oku', r: 'n' + (no % 2) }
  if (a === 'arama') return { a: 'oku', b: 'yaz1', r: 'u' + (no % 2) }
  if (a === 'inceleme') return { a: 'oku', b: 'dusun', r: 'u' + (no % 2) }
  if (a === 'plan') return { a: 'dusun', b: 'yaz1', r: 'u' + (no % 2) }
  return { a: 'yaz1', b: 'yaz2', r: 'r' + (no % 4) }
}

export type OdaResim = { svg: string; width: number; height: number; plan: OdaPlan; yazilar: YaziKutusu[] }
/** Panelin resim sınırı 131.072 karakter; hareket ve tepki payı bırakılır. */
export const BUTCE = 122000
/** Ayrıntı düzeyi 2 → 0: sınıra yaklaşan kalabalıkta önce masa üstü ufaklıklar, sonra şapkalar, en son masadaki poz çeşidi bırakılır (durumu rozet söyler). */
export const odaSvg = (g: OdaSahne, plan: OdaPlan = odaPlan(g)): OdaResim => {
  const ad = `${g.W}x${g.H}:${plan.yerler.length}`
  // sığmadığı bilinen ayrıntı yeniden denenmez
  let bas = duzey?.ad === ad && --duzey.say > 0 ? duzey.i : 0
  for (; bas < 3; bas++) {
    const q = odaCiz(g, plan, (2 - bas) as 0 | 1 | 2)
    if (q.svg.length <= BUTCE) { if (duzey?.ad !== ad || duzey.say <= 0 || duzey.i !== bas) duzey = { ad, i: bas, say: 30 }; return q }
  }
  duzey = { ad, i: 3, say: 30 }
  return odaCiz(g, plan, 0, true)
}
/** Odanın bir parçası, aynı çizimden: kişinin tepkisi resmin üstüne bununla konur. `ek` px ölçüsündedir. */
export const odaYama = (g: OdaSahne, plan: OdaPlan, kirp: Kutu, ek: string): string => odaCiz(g, plan, (duzey ? Math.max(0, 2 - duzey.i) : 2) as 0 | 1 | 2, (duzey?.i ?? 0) > 2, kirp, ek).svg
export type Kutu = { x: number; y: number; w: number; h: number }
let duzey: { ad: string; i: number; say: number } | undefined
/** Eşya ve pozların çizgileri ışığa göre saklanır: her karede yeniden hesaplanmaz. */
const CIZGI = new Map<string, { w: number; h: number; d: string }>()
const cizgiOf = (ad: string, yap: () => Izgara, renk: Renkler) => {
  let v = CIZGI.get(ad)
  if (!v) {
    if (CIZGI.size > 900) CIZGI.clear()
    const q = yap()
    v = { w: q.w, h: q.h, d: yol(q, renk) }
    CIZGI.set(ad, v)
  }
  return v
}
/** Işığa ve ölçüye bağlı her şey bir kez kurulur (renkler, zemin deseni); eskiyen atılır. */
const SAKLI = new Map<string, unknown>()
const sakli = <X,>(ad: string, yap: () => X): X => {
  let v = SAKLI.get(ad) as X | undefined
  if (v === undefined) {
    if (SAKLI.size > 120) SAKLI.clear()
    SAKLI.set(ad, (v = yap()))
  }
  return v
}
const odaCiz = (g: OdaSahne, tam: OdaPlan, ayrinti: 0 | 1 | 2, tekPoz = false, kirp?: Kutu, ek = ''): OdaResim => {
  // yama yalnız kendi çevresindeki eşyayı çizer
  const yakin = (x: number, y0: number, w: number, y1: number): boolean => !kirp || (x < kirp.x + kirp.w + 30 && x + w > kirp.x - 30 && y0 < kirp.y + kirp.h + 20 && y1 > kirp.y - 20)
  const L: OdaPlan = kirp ? { ...tam, yerler: tam.yerler.filter((q, i) => i === 0 || yakin(q.x, q.y - 40, q.w, q.y + 40)), esyalar: tam.esyalar.filter(e => yakin(e.x, e.y - e.h, e.w, e.y)), halilar: tam.halilar.filter(q => yakin(q.x, q.y, q.w, q.y + q.h)) } : tam
  const { k, w, h, on } = L
  const evre = evreOf(g.saat.h)
  const isikAdi = `${evre}|${g.tema}|${g.hak}|`
  const I = sakli('i' + isikAdi, () => isikOf(evre, g.tema, g.hak))
  const O = I.oda
  const bina = evre === 'gunduz' ? '#8FB6C9' : evre === 'gece' ? '#0E1330' : evre === 'aksam' ? '#4A3560' : '#8E86B0'
  const esya: Renkler = sakli('e' + isikAdi, () => ({ ...I.esya, '!': I.gok[0], '"': I.gok[1], $: I.gok[2], '%': evre === 'gunduz' ? '#F6FCFF' : evre === 'aksam' ? '#F2A08A' : '#FFE3DA', '&': bina, q: '#FF4D4D', j: '#2FB564' }))

  // ---------------------------------------------------------------- tanımlar
  const defs: string[] = []
  const kimlik = new Map<string, { id: string; w: number; h: number }>()
  const tanim = (ad: string, yap: () => Izgara, renk: Renkler = esya, ozAd?: string) => {
    let v = kimlik.get(ad)
    if (!v) {
      const q = cizgiOf(isikAdi + ad, yap, renk)
      v = { id: ozAd ?? 'a' + kimlik.size.toString(36), w: q.w, h: q.h }
      kimlik.set(ad, v)
      defs.push(`<g id="${v.id}" transform="${YOL_KAY}">${q.d}</g>`)
    }
    return v
  }
  type P = { z: number; s: string }
  const parca: P[] = []
  const golge: string[] = []
  const isik: string[] = []
  const ust: string[] = []
  // bir masanın bütün parçaları tek takımdır: birlikte örter, birlikte kayar
  let takim: P[] | undefined
  /** Son çizilen masa şu an yer değiştiriyor ya da yeni kuruldu. */
  let kaydi = false
  const ekle = (z: number, q: string) => { (takim ?? parca).push({ z, s: q }) }
  const koy = (ad: string, yap: () => Izgara, x: number, y: number, z: number, renk?: Renkler) => {
    const v = tanim(ad, yap, renk)
    ekle(z, `<use href="#${v.id}" x="${x}" y="${y}"/>`)
    return v
  }
  const C = g.canli
  const B = C?.bellek
  const now = C?.now ?? 0
  const kayma = B?.dizildi && now < B.dizildi.at + DIZ_MS ? B.dizildi : undefined
  const takimla = (ad: string, x: number, y: number, z: number, yap: () => void) => {
    const l: P[] = (takim = [])
    yap()
    takim = undefined
    l.sort((a, b) => a.z - b.z)
    const ic = l.map(q => q.s).join('')
    const o = kayma?.eski.get(ad)
    kaydi = !!kayma && (!o || o[0] !== x || o[1] !== y)
    parca.push({ z, s: o && kaydi ? `<g style="--a:${o[0] - x}px,${o[1] - y}px;animation:kay ${sn(DIZ_MS)} ${sn(kayma!.at - now)} steps(18) both">${ic}</g>` : ic })
  }
  /** [t0, t1) arasında görünür / görünmez. */
  const gorun = (ic: string, t0: number, t1: number): string => (t1 <= now ? '' : `<g opacity="0" style="animation:gor ${sn(t1 - t0)} ${sn(t0 - now)}">${ic}</g>`)
  const gizle = (ic: string, t0: number, t1: number): string => (t1 <= now || !ic ? ic : `<g style="animation:giz ${sn(t1 - t0)} ${sn(t0 - now)}">${ic}</g>`)
  const golgeKoy = (x: number, y: number, gw: number, gh: number) => golge.push(`M${x} ${y}h${gw}v${gh}h-${gw}z`)
  const renkOf = (m: MaskotAdi): Renkler => sakli('f' + isikAdi + m, () => Object.fromEntries(Object.entries(MASKOTLAR[m].renk).map(([a, b]) => [a, isikla(b, I.figur)])))
  const figur = (m: MaskotAdi, p: Poz, x: number, y: number) => { const v = tanim(`f${m}${p}`, () => MASKOTLAR[m].ciz(p), renkOf(m), `${m}-${p}`); return `<use href="#${v.id}" x="${x}" y="${y}"/>` }
  /** Yürüyen: yolun her düz parçası kendi derinliğinde bir takımdır. */
  const yuruyen = (m: MaskotAdi, l: readonly Parca[], hepsi = false) => {
    for (const q of l) {
      if (q.t1 <= now || (!hepsi && q.t0 > now + UFUK_MS)) continue
      const [p1, p2] = q.molada ? (['kahve', 'kahve'] as const) : q.yon === 'on' || (q.yon === 'sol' && MASKOTLAR[m].yazili) ? (['on1', 'on2'] as const) : q.yon === 'arka' ? (['arka1', 'arka2'] as const) : (['yan1', 'yan2'] as const)
      const sol = p1 === 'yan1' && q.yon === 'sol'
      const ic = p1 === p2 ? figur(m, p1, -TUVAL / 2, -35) : `<g class="h"${sol ? ' transform="scale(-1 1)"' : ''}>${figur(m, p1, -TUVAL / 2, -35)}${figur(m, p2, -TUVAL / 2, -35)}</g>`
      const s = q.t1 - q.t0
      const n = Math.max(1, Math.min(Math.round(Math.abs(q.x1 - q.x0) + Math.abs(q.y1 - q.y0)), Math.round(s * 0.03)))
      const T = `${sn(s + 20)} ${sn(q.t0 - now)}`
      parca.push({ z: q.z, s: `<g opacity="0" style="--a:${Math.round(q.x0)}px,${Math.round(q.y0)}px;--b:${Math.round(q.x1)}px,${Math.round(q.y1)}px;animation:gor ${T},git ${T} steps(${n}) both">${ic}</g>` })
    }
  }
  const havuz = (cx: number, cy: number) => { if (I.lamba) isik.push(`<use href="#hz" x="${cx}" y="${cy}"/>`) }

  // ---------------------------------------------------------------- yazılar (ekran pikseli)
  const yazilar: string[] = []
  /** Yeri değişen masanın ve duvarın yazısı: eşya kayarken saklanır, varınca belirir. */
  const kayanYazi: string[] = []
  const kutular: YaziKutusu[] = []
  const BOY: Record<string, number> = {}
  const kutula = (x: number, y0: number, t: string, c: string, yer: 0 | 0.5 | 1) => { const y = Math.round(y0); const b = BOY[c]!; const e = yaziEn(t, b, c === 'a' || c === 'k' || c[0] === 'd' || c === 'l'); kutular.push({ x: x - e * yer, y: y - b * 0.76, w: e, h: b, s: t }) }
  const [bAd, bIs, bDuvar] = yaziBoyu(k)
  Object.assign(BOY, { a: bAd, k: bAd, ai: bIs, ki: bIs, d: bDuvar, dr: bDuvar, l: bDuvar, g: 9 })
  const yaz = (x: number, y: number, s: string, c: string, orta = false) => { kutula(x, y, s, c, orta ? 0.5 : 0); yazilar.push(`<text x="${Math.round(x)}" y="${Math.round(y)}" class="${c}${orta ? ' o' : ''}">${kac(s)}</text>`) }
  /** Duvar saatinin altı: gerçek saat. Dakikalar resmin içinde ilerler, yeni resim istemez. */
  const saatYaz = (x: number, y: number) => {
    const m0 = Math.floor(now / 60_000) * 60_000
    const d0 = g.saat.h * 60 + g.saat.m + (Math.floor(now / 60_000) % 5)
    kutula(x, y, '00:00', 'd', 0.5)
    for (let j = 0; j < 8; j++) {
      const d = (d0 + j) % 1440
      const t = `<text x="${Math.round(x)}" y="${Math.round(y)}" class="d o">${String(Math.floor(d / 60)).padStart(2, '0')}:${String(d % 60).padStart(2, '0')}</text>`
      yazilar.push(j ? gorun(t, m0 + j * 60_000, m0 + (j < 7 ? j + 1 : 60) * 60_000) : gizle(t, m0 + 60_000, m0 + 3_600_000))
    }
  }
  const levha = (x: number, y: number, ew: number, ad: string, is: string | undefined, c: 'a' | 'k') => {
    if (!L.etiket) return
    const en = ew * k - 8
    const sx = x * k + (ew * k) / 2
    const oy = (y + MASA_UST + 1) * k
    const oh = on * k
    const once = yazilar.length
    if (L.etiket === 2 && is) {
      // iki satır arası, harflerin kuyruğu değmeyecek kadar
      const ara = Math.ceil(bAd * 0.24 + bIs * 0.76)
      const y1 = Math.round(oy + oh / 2 - 1.5 - (ara - bIs - 0.5) / 2)
      yaz(sx, y1, kisalt(ad, bAd, en, true), c, true)
      yaz(sx, y1 + ara, kisalt(is, bIs, en + 5), c + 'i', true)
    } else yaz(sx, oy + oh / 2 + bAd * 0.36, kisalt(ad, bAd, en, true), c, true)
    if (kaydi) kayanYazi.push(...yazilar.splice(once))
  }

  // ---------------------------------------------------------------- zemin
  const arka: string[] = []
  arka.push(`<rect width="${w}" height="${h}" fill="url(#ze)"/>`)
  for (const q of L.halilar) {
    const [a, b] = O.hali[q.renk % O.hali.length]!
    if (q.tur === 'karo') arka.push(`<rect x="${q.x}" y="${q.y}" width="${q.w}" height="${q.h}" fill="${O.derz}"/><rect x="${q.x + 1}" y="${q.y + 1}" width="${q.w - 2}" height="${q.h - 2}" fill="url(#ka)"/>`)
    else if (q.tur === 'minder') arka.push(`<rect x="${q.x}" y="${q.y}" width="${q.w}" height="${q.h}" fill="${I.esya.S}"/><rect x="${q.x + 1}" y="${q.y + 1}" width="${q.w - 2}" height="${q.h - 2}" fill="url(#mi)"/>`)
    else {
      const [c, d] = q.tur === 'kapi' ? [I.esya.a!, I.esya.A!] : [a, b]
      arka.push(`<path fill="${d}" d="M${q.x + 1} ${q.y}h${q.w - 2}v1h1v${q.h - 2}h-1v1h-${q.w - 2}v-1h-1v-${q.h - 2}h1z"/><rect x="${q.x + 1}" y="${q.y + 1}" width="${q.w - 2}" height="${q.h - 2}" fill="${c}"/><rect x="${q.x + 2.5}" y="${q.y + 2.5}" width="${q.w - 5}" height="${q.h - 5}" fill="none" stroke="${d}"/>`)
      if (ayrinti) arka.push(`<rect x="${q.x + 4}" y="${q.y + 4}" width="${q.w - 8}" height="${q.h - 8}" fill="url(#de)"/>`)
      // püsküller
      arka.push(`<path stroke="${c}" stroke-dasharray="1" d="M${q.x - 0.5} ${q.y + 2}v${q.h - 4}M${q.x + q.w + 0.5} ${q.y + 2}v${q.h - 4}"/>`)
    }
  }

  // ---------------------------------------------------------------- duvar
  const duvar: string[] = []
  const dado = L.nesneH + 5
  duvar.push(`<rect width="${w}" height="${L.duvarH}" fill="${O.duvar}"/><rect y="4" width="${w}" height="${dado - 4}" fill="url(#du)"/>`)
  duvar.push(`<rect width="${w}" height="3" fill="${O.duvarUst}"/><rect y="3" width="${w}" height="1" fill="${O.cizgi}"/><rect y="4" width="${w}" height="2" fill="${O.golge}" opacity=".16"/>`)
  duvar.push(`<rect y="${dado}" width="${w}" height="1" fill="${O.cizgi}" opacity=".55"/><rect y="${dado + 1}" width="${w}" height="${L.yaziH}" fill="${O.yaziPano}"/><rect y="${dado + 1 + L.yaziH}" width="${w}" height="1" fill="${I.esya[3]}"/><rect y="${dado + 2 + L.yaziH}" width="${w}" height="1" fill="${O.cizgi}"/>`)
  const isinlar: string[] = []
  const cizH = (boy: number) => Math.min(k === 1 ? 36 : 30, boy - 3)
  const cizY = (y0: number, boy: number) => y0 + 2 + Math.max(0, Math.floor((boy - 3 - cizH(boy)) / 2))
  const kalemCiz = (q: DuvarKalem, y0: number, boy: number, yer: string[]) => {
    // y0: nesnelerin üst sınırı, boy: nesne alanı
    const ek = (ad: string, yap: () => Izgara, x: number, y: number) => { const v = tanim(ad, yap); yer.push(`<use href="#${v.id}" x="${x}" y="${y}"/>`); return v }
    const ox = (en: number) => q.x + Math.round((q.w - en) / 2)
    const alt = y0 + boy
    const ey = (alt + 1) * k + (L.yaziH * k) / 2 + bDuvar * 0.36
    if (q.tur === 'pencere') {
      const ph = boy - 5
      ek(`pn${q.w},${ph},${q.no}`, () => pencere(q.w, ph, evre, q.no + 1), q.x, y0 + 3)
      if (q.no % 2 === 0) ek('sp', () => saksiPencere, q.x + 4, y0 + 3 + ph - 8)
      if (I.gunes) isinlar.push(`<use href="#is" x="${q.x + 2}" y="${L.duvarH}"/>`)
    } else if (q.tur === 'tahta') ek(`yt${q.w},${boy},${g.plan?.done ?? 0}/${g.plan?.total ?? 0}`, () => yaziTahtasi(q.w, boy - 4, g.plan?.done ?? 0, g.plan?.total ?? 0), q.x, y0 + 3)
    else if (q.tur === 'cizelge') ek(`hc${q.w},${cizH(boy)},${k},${g.olculdu === false ? 'yok' : Math.round(g.simdi * (q.w - 13))},${g.biter === undefined ? '' : Math.round(g.biter * (q.w - 13))}`, () => haftaCizelgesi(q.w, cizH(boy), g.olculdu === false ? -1 : g.simdi, g.biter, ((q.w - 13) / 7) * k >= 21 ? 4 + Math.ceil(10 / k) : 4), q.x, cizY(y0, boy))
    else if (q.tur === 'saat') ek(`st${g.saat.h}:${g.saat.m}`, () => saat(g.saat.h, g.saat.m), ox(15), y0 + 4 + Math.floor((boy - 22) / 2))
    else if (q.tur === 'sebil') {
      // bağlam özetlenirken su boşalıp dolar
      if (g.ozetleniyor && C) yer.push('<g class="bosal"><g>')
      ek(`sb${g.baglam}`, () => sebil(g.baglam), ox(16), alt - 24)
      if (g.ozetleniyor && C) { yer.push('</g><g>'); ek(`sb${g.baglam >> 2}`, () => sebil(g.baglam >> 2), ox(16), alt - 24); yer.push('</g></g>') }
    }
    else if (q.tur === 'erzak') ek(`er${g.kalan}`, () => erzak(g.kalan), ox(42), y0 + Math.max(2, Math.floor((boy - 25) / 2)))
    else if (q.tur === 'tablo') ek('tb' + (q.no % 2), () => tablo(q.no), q.x, y0 + 5 + Math.floor((boy - 20) / 2))
    else if (q.tur === 'raf') ek('rf', duvarRafi, q.x, y0 + 5 + Math.floor((boy - 20) / 2))
    else if (q.tur === 'sarmasik') ek('sm', sarmasik, q.x, y0 + 4)
    else if (q.tur === 'kapi') ek(`kp${boy}`, () => kapi(boy + L.yaziH + 1), q.x, y0 + 2)
    // (levhaya sığmayan zaman hak rafının altında zaten yazar)
    if (q.tur === 'kapi' && g.yazi.kapi?.every(t => yaziEn(t, bDuvar, true) <= 28 * k - 2)) {
      // hak bitti: kapıda yenilenme günü ve saati
      const lh = Math.ceil((bDuvar * 2 + 9) / k)
      const ly = y0 + 8
      yer.push(`<rect x="${q.x - 1}" y="${ly}" width="30" height="${lh}" fill="${O.cizgi}"/><rect x="${q.x}" y="${ly + 1}" width="28" height="${lh - 2}" fill="#FFE2A6"/>`)
      g.yazi.kapi.forEach((t, i) => yaz((q.x + 14) * k, ly * k + (lh * k) / 2 + (i ? bDuvar : -2), t, 'l', true))
    }
    if (q.tur === 'cizelge') {
      // gün adları: sütun yeterince genişse
      const sut = ((q.w - 13) / 7) * k
      const by = cizY(y0, boy)
      if (sut >= 21) g.yazi.gunler.forEach((t, i) => { kutula((q.x + 5) * k + sut * (i + 0.5), by * k + 4 * k + 9, t, 'g', 0.5); yazilar.push(`<text x="${Math.round((q.x + 5) * k + sut * (i + 0.5))}" y="${by * k + 4 * k + 9}" class="g o">${kac(t)}</text>`) })
    }
    const s = q.yazi
    if (q.tur === 'saat' && C) saatYaz((q.x + q.w / 2) * k, ey)
    else if (s.length === 1) yaz((q.x + q.w / 2) * k, ey, s[0]!, 'd', true)
    else if (s.length === 3) {
      const a = (q.x + 1) * k
      const b = (q.x + q.w - 1) * k
      // her söz kendi işaretinin altındadır; ikisi birbirine değecekse önce bayrağınki, sonra iğneninki kayar
      const X = (t: number): number => (q.x + 5.5 + Math.round(t * (q.w - 13))) * k
      const igne = X(g.olculdu === false ? 0 : g.simdi)
      const dene = (u: readonly string[]) => {
        const [e1, e2, e3] = u.map(t => yaziEn(t, bDuvar, true)) as [number, number, number]
        const sag = b - e3 - 8 - e2 / 2
        const bayrak = Math.max(a + e2 / 2, Math.min(sag, g.biter === undefined ? (igne + X(1)) / 2 : X(g.biter)))
        const x1 = Math.max(a + e1 / 2, igne)
        const x2 = Math.min(sag, Math.max(bayrak, u[0] ? x1 + e1 / 2 + 8 + e2 / 2 : 0))
        const x0 = Math.min(x1, u[1] ? x2 - e2 / 2 - 8 - e1 / 2 : b - e3 - 8 - e1 / 2)
        return { u, x2, x0, sigar: !!u[0] && x0 - e1 / 2 >= a - 0.5 && Math.abs(x0 - igne) <= e1 / 2 + 2 }
      }
      const y = dene(s)
      if (y.sigar) yaz(y.x0, ey, y.u[0]!, 'd', true)
      else if (g.yazi.hafta[0]?.[0]) {
        const simdi = g.yazi.hafta[0][0]
        // altında yer yok: söz çizelgenin içinde, iğnenin hemen yanında durur (başka günün altında yanlış okunurdu)
        const e = yaziEn(simdi, bDuvar, true)
        const cy = (cizY(y0, boy) + cizH(boy) - 11) * k - 1
        const engel = g.biter !== undefined && g.biter < 1 ? X(g.biter) : X(1)
        const sagda = igne + 5 * k + e <= engel - 2
        // alçak çizelgede gün adlarına değecekse yazılmaz: iğne kendini anlatır
        const bos = ((q.w - 13) / 7) * k < 21 || cy - bDuvar * 0.8 >= cizY(y0, boy) * k + 4 * k + 11
        if (bos && (sagda || igne - 5 * k - e >= (q.x + 3) * k)) yaz(sagda ? igne + 5 * k + e / 2 : igne - 5 * k - e / 2, cy, simdi, 'g', true)
      }
      if (y.u[1]) yaz(y.x2, ey, y.u[1], g.biter !== undefined && g.biter < 1 ? 'dr' : 'd', true)
      kutula(b, ey, y.u[2]!, 'd', 1)
      yazilar.push(`<text x="${b}" y="${Math.round(ey * 10) / 10}" class="d dy" text-anchor="end">${kac(y.u[2]!)}</text>`)
    }
  }
  for (const q of L.duvar) kalemCiz(q, 5, L.nesneH, duvar)
  if (kayma && !kayma.duvar) kayanYazi.push(...yazilar.splice(0))
  if (L.pano) {
    // dar panelde ikinci pano: alçak, ayaklı bölme
    const y = L.pano.y
    const boy = panoBoy(k)
    const s: string[] = []
    const ph = boy + L.yaziH + 5
    s.push(`<rect x="${KENAR + 1}" y="${y}" width="${w - 2 * KENAR - 2 - PANO_GECIT}" height="${ph}" fill="${O.cizgi}"/><rect x="${KENAR + 2}" y="${y + 1}" width="${w - 2 * KENAR - 4 - PANO_GECIT}" height="2" fill="${I.esya[1]}"/><rect x="${KENAR + 2}" y="${y + 3}" width="${w - 2 * KENAR - 4 - PANO_GECIT}" height="${boy - 1}" fill="${O.duvarAlt}"/><rect x="${KENAR + 2}" y="${y + boy + 3}" width="${w - 2 * KENAR - 4 - PANO_GECIT}" height="${L.yaziH}" fill="${O.yaziPano}"/>`)
    for (const q of L.pano.kalemler) kalemCiz(q, y + 2, boy, s)
    parca.push({ z: y + ph, s: s.join('') })
    golgeKoy(KENAR + 3, y + ph - 1, w - 2 * KENAR - 4 - PANO_GECIT, 4)
  }

  // ---------------------------------------------------------------- eşya
  const ESYA_YAP: Record<string, () => Izgara> = {
    mutfak60: () => mutfak(60), mutfak46: () => mutfak(46), buzdolabi, kitaplik46: () => kitaplik(46, 35), okumaKoltugu, sunucu2: () => sunucu(2), testTezgahi, cizimMasasi, masaTenisi, akvaryum, toplanti62: () => toplanti(62), atari, yazici,
    ['bolme' + on]: () => bolme(MASA_UST + on + 10),
  }
  for (const e of L.esyalar) {
    const ead = e.ad === 'bolme' ? 'bolme' + on : e.ad
    const yap = ESYA_YAP[ead] ?? (() => ZEMIN[e.ad]!)
    const oy = g.canli?.oyna
    const oynar = oy !== undefined && oy.ad === e.ad && oy.x === e.x
    const v = oynar ? tanim(ead, yap) : koy(ead, yap, e.x, e.y - e.h, e.y)
    if (oynar) ekle(e.y, `<g style="${oy.css}"><use href="#${v.id}" x="${e.x}" y="${e.y - e.h}"/></g>`)
    if (['devetabani', 'pasakilici', 'fikus', 'lambader', 'armut', 'supurge'].includes(e.ad)) golgeKoy(e.x + Math.round(v.w * 0.3), e.y - 3, Math.round(v.w * 0.6), 4)
    else golgeKoy(e.x + 1, e.y - 4, v.w + 1, 6)
    if (e.ad === 'lambader') havuz(e.x + 7, e.y)
    if (e.ad === 'bolme') koy('bitki', () => UFAK.bitki!, e.x, e.y - e.h - 5, e.y + 0.1)
  }

  // ---------------------------------------------------------------- kişiler
  /** Yerine varana dek görünmez; kutlamada sevinir. */
  type Gorunum = { gizli?: readonly [number, number]; no: number; kutla?: boolean; ozel?: readonly Ozel[] }
  const kisiCiz = (m: MaskotAdi, p0: Poz, d: Durum, x: number, y: number, o: { sapka?: string; koltuk?: boolean; z?: number; arac?: IsAraci; ek?: 'iptal' | 'deneyen'; hal?: Hal } & Partial<Gorunum> = {}) => {
    // x,y: masanın arka kenarının ortası; çok kalabalıkta poz çeşidi azalır, durum pozları kalır
    const { sapka, koltuk = false, z = y, no = 0 } = o
    const durus = tekPoz && !koltuk ? 'yaz1' : ayrinti ? p0 : p0 === 'yaz2' || p0 === 'oku' || p0 === 'dusun' ? 'yaz1' : p0 === 'kahve' ? 'uyu' : p0
    const fx = x - TUVAL / 2
    const cl = m === 'claude'
    const yeri = (q: Poz) => y - (koltuk ? 28 : cl && q !== 'sevin' ? 32 : 29)
    const M = MASKOTLAR[m]
    const ciz = (q: Poz, sapkali = true): string => {
      const fy = yeri(q)
      let ic = figur(m, q, fx, fy)
      if (sapka && sapkali) {
        const kay = q === 'sevin' ? (cl ? -5 : -3) : q === 'yaz1' || q === 'yaz2' ? (cl ? 0 : 1) : q === 'uyu' ? 3 : 0
        const s = SAPKA[sapka] ?? SUS[sapka]!
        ic += `<use href="#${tanim('s' + sapka, () => s, sapkaRenk).id}" x="${x - Math.floor(s.w / 2)}" y="${fy + M.tepe + kay - s.h + (sapka === 'kulaklik' ? 9 : 1)}"/>`
      }
      return ic
    }
    const sinyal = o.hal && TEPKI_POZU[o.hal.h]
    // duran resimde olayın kendisi de duruştur
    const surekli = sinyal && (!C || o.hal?.t1 === undefined) ? { a: sinyal[0], ...(sinyal[1] === sinyal[0] ? {} : { b: sinyal[1] }), r: sinyal[1] === sinyal[0] ? 'n' + (no % 2) : sinyal[2] === 'h' ? 'h' : sinyal[2].charAt(0) + (no % 2) } : undefined
    const r = !C ? undefined : surekli ?? (ayrinti > 0 ? ritimOf(d, o.arac ?? 'kod', no, koltuk) : undefined)
    const p = surekli?.a ?? durus
    const ozel = [...(C && sinyal && o.hal?.t1 !== undefined ? [{ t0: o.hal.t0 ?? now, t1: o.hal.t1, a: sinyal[0], b: sinyal[1] }] : []), ...(o.ozel ?? [])]
    let ic = !r ? ciz(p) : r.b && ayrinti > 1 ? `<g class="${r.r}"><g>${ciz(r.a)}</g><g>${ciz(r.b)}</g></g>` : `<g class="${r.b ? 'n' + (no % 2) : r.r}">${ciz(p)}</g>`
    const kutla = o.kutla && g.kutla !== undefined && C && now < g.kutla + 4000
    if (kutla) ic = gizle(ic, g.kutla!, g.kutla! + 4000) + gorun(`<g class="s${no % 2}"><g>${ciz('sevin')}</g><g>${ciz('dur')}</g></g>`, g.kutla!, g.kutla! + 4000)
    let rozetsiz: [number, number] | undefined
    for (const q of ozel as readonly Ozel[]) {
      if (q.t1 <= now) continue
      const poz = q.ayna && M.yazili ? 'dur' : q.a
      const tek = (v: Poz) => (q.ayna && poz === q.a ? `<g transform="translate(${2 * x} 0) scale(-1 1)">${figur(m, v, fx, yeri(v))}</g>` : ciz(v, !q.sapkasiz))
      const govde = q.b ? `<g class="s${no % 2}"><g>${tek(poz)}</g><g>${tek(q.b)}</g></g>` : tek(poz)
      ic = gizle(ic, q.t0, q.t1) + gorun(q.css ? `<g style="${q.css}">${govde}</g>` : govde, q.t0, q.t1)
      rozetsiz = [Math.min(rozetsiz?.[0] ?? q.t0, q.t0), Math.max(rozetsiz?.[1] ?? 0, q.t1)]
      if (q.rozet) { const v = tanim('b' + q.rozet, () => BALON[q.rozet!], I.rozet); ust.push(gorun(`<use href="#${v.id}" x="${fx + (q.ayna ? -2 : 25)}" y="${yeri('dur') + (cl ? 4 : -1)}"/>`, q.t0, q.t1)) }
    }
    ekle(z, o.gizli ? gizle(ic, o.gizli[0], o.gizli[1]) : ic)
    // hâlini söyleyen rozet
    const uyuyor = (r?.a ?? p) === 'uyu'
    const a = uyuyor ? undefined : d === 'takildi' && o.ek === 'deneyen' ? 'deneyen' : d === 'bekliyor' || d === 'takildi' || d === 'bitti' || d === 'dusunuyor' ? d : undefined
    const fy = yeri(p)
    let ro = ''
    if (uyuyor) ro = `<use href="#${tanim('buyku', () => BALON.uyku, I.rozet).id}" x="${fx + 27}" y="${fy + (cl ? 8 : 0)}"/>`
    else if (a) ro = `<use href="#${tanim('b' + a, () => BALON[a], I.rozet).id}" x="${fx + (d === 'bitti' ? (cl ? 32 : 28) : cl ? 25 : 26)}" y="${fy + (d === 'bitti' ? (cl ? 2 : -3) : cl ? (sapka ? 2 : 4) : -1)}"/>`
    if (ro) { if (r) ro = `<g class="n${(no + 1) % 2}">${ro}</g>`; if (rozetsiz) ro = gizle(ro, rozetsiz[0], rozetsiz[1]); ust.push(o.gizli ? gizle(ro, o.gizli[0], o.gizli[1]) : ro) }
  }
  const sapkaRenk: Renkler = {}
  for (const [a, b] of Object.entries(ESYA)) sapkaRenk[a] = isikla(b, I.figur)
  const buyukSapka = ayrinti > 0
  for (const b of L.bankolar) {
    const dolu = L.yerler.some(q => q.tur === 'banko' && q.kisi)
    const ton: MasaTonu = dolu ? 'bekliyor' : 'ceviz'
    koy(`bk${b.w},${b.n},${on}${ton}`, () => {
      const q = masa(b.w, on, ton)
      for (let i = 1; i < b.n; i++) kutu(q, i * (b.w / b.n), MASA_UST + 1, 1, on, '3')
      return q
    }, b.x, b.y, b.y + MASA_UST + on + 2)
    golgeKoy(b.x + 1, b.y + MASA_UST + on - 2, b.w + 1, 6)
    // danışma zili ve saksı
    koy('zil', () => izgara(`
...k...
..kyk..
.kyyYk.
kyWyyYk
kkkkkkk`), b.x + 3, b.y + 1, b.y + MASA_UST + on + 2.2)
    koy('bitki', () => UFAK.bitki!, b.x + b.w - 10, b.y - 1, b.y + MASA_UST + on + 2.2)
    if (!dolu) levha(b.x, b.y, b.w, g.yazi.bekleyenYok, undefined, 'a')
    // kapı önü paspası
    havuz(b.x + b.w / 2, b.y + 6)
  }
  /** Yola çıkan yerinde görünmez, varınca belirir; henüz sırası gelmeyen eski yerinde durur. */
  const yolu = (id: string): readonly [number, number] | undefined => { const y = B?.kisi.get(id); const t = bitisi(y?.yol); return t > now ? [y!.gezi ? Math.min(baslangici(y!.yol), now) + Math.max(0, baslangici(y!.yol) - now) : now - 50, t] : undefined }
  /** Patron kapıdan yeni gireni el sallayarak karşılar. */
  const selam: Ozel[] = []
  if (B && g.patron.durum !== 'bekliyor') for (const y of B.kisi.values()) {
    const t = baslangici(y.yol)
    if (y.yol && !y.eski && t > now - 2500 && t < now + UFUK_MS && !selam.some(q => t < q.t1)) selam.push({ t0: t + 300, t1: t + 2300, a: 'el1', b: 'el2' })
  }
  for (const q of L.yerler) {
    const cx = q.x + Math.floor(q.w / 2)
    const taban = q.y + MASA_UST + on + 2
    const p = q.kisi
    kaydi = false
    if (q.tur === 'patron') {
      takimla('p', q.x, q.y, taban, () => {
        const pd = g.patron.durum
        koy('pk', patronKoltugu, cx - 22, q.y - 28, q.y - 0.2)
        kisiCiz(g.patron.maskot, pd === 'bos' ? 'kahve' : pozOf(pd, 'kod', 0), pd, cx, q.y, { sapka: pd === 'bos' && g.saat.h < 6 ? 'takke' : 'tac', no: 0, kutla: true, hal: g.patron.hal, ozel: C?.ozel?.get('boss') ?? selam, ...(pd === 'bos' ? { arac: 'okuma' as const } : {}) })
        koy(`pm${q.w},${on}`, () => masa(q.w, on, 'patron'), q.x, q.y, taban)
        koy('akod', () => ARAC.kod!, cx - 9, q.y - 2, taban + 0.1)
        koy('lamba', () => UFAK.lamba!, q.x + 3, q.y - 4, taban + 0.1)
        koy('kup', () => UFAK.kup!, q.x + q.w - 10, q.y, taban + 0.1)
        koy('kagit', () => UFAK.kagit!, q.x + q.w - 20, q.y + 1, taban + 0.1)
      })
      golgeKoy(q.x + 1, taban - 4, q.w + 1, 6)
      levha(q.x, q.y, q.w, g.patron.ad, g.patron.is, 'a')
      havuz(cx, q.y + 4)
      continue
    }
    if (q.tur === 'banko') { if (p) { kisiCiz(p.maskot, 'el2', 'bekliyor', cx, q.y, { no: kisiNo(p.id), gizli: yolu(p.id) }); levha(q.x, q.y, q.w, p.ad, p.is, 'k') } continue }
    if (q.tur === 'kanepe') {
      if (p) {
        const no = kisiNo(p.id)
        kisiCiz(p.maskot, no % 2 ? 'uyu' : 'kahve', 'bos', cx, q.y, { koltuk: true, z: taban, no, hal: p.hal, gizli: yolu(p.id), kutla: true, ozel: C?.ozel?.get(p.id) })
        levha(q.x, q.y - 1, q.w, p.ad, p.is, 'a')
      }
      continue
    }
    const bosMu = q.tur === 'bosMasa' || q.tur === 'ayrilmis'
    const iptal = p?.ek === 'iptal'
    const du: Durum | undefined = iptal ? 'bos' : p?.durum
    const ton: MasaTonu = q.tur === 'ayrilmis' || du === 'bekliyor' ? 'bekliyor' : du === 'takildi' ? 'takildi' : du === 'bitti' ? 'bitti' : (['ceviz', 'cam', 'beyaz'] as const)[(q.sira + Math.floor(q.sira / 3)) % 3]!
    if (ton === 'takildi') arka.push(`<use href="#kz" x="${cx}" y="${taban}"/>`)
    takimla('m' + q.sira, q.x, q.y, taban, () => {
      const gizli = p && yolu(p.id)
      const no = p ? kisiNo(p.id) : 0
      if (bosMu || gizli) koy('sd' + (q.sira % 3), () => sandalye((['T', 'M', 'd'] as const)[q.sira % 3]!), cx - 10, q.y - 11, q.y - 0.1)
      if (!bosMu && p && du) kisiCiz(p.maskot, pozOf(du, p.arac, no), du, cx, q.y, { arac: p.arac, ek: p.ek, hal: p.hal, no, gizli, ozel: C?.ozel?.get(p.id), kutla: du !== 'takildi' && du !== 'bekliyor', sapka: buyukSapka && p.maskot === 'claude' && du !== 'takildi' && !iptal ? SAPKALI[p.arac] : undefined })
      koy(`m${q.w},${on}${ton}`, () => masa(q.w, on, ton), q.x, q.y, taban)
      if (p) {
        const ar: IsAraci = ayrinti ? p.arac : (['kod', 'web', 'komut'] as const)[no % 3]!
        const a = iptal ? ZEMIN.koli : ARAC[ar]
        if (a) {
          const v = tanim(iptal ? 'koli' : 'a' + ar, () => a)
          const ic = `<use href="#${v.id}" x="${cx - Math.floor(a.w / 2)}" y="${q.y + 9 - a.h}"/>`
          if (C?.kurulan?.has(p.id)) {
            // yeni iş: koli gelir, açılır, içinden yeni araç çıkar
            const ko = ZEMIN.koli!
            ekle(taban + 0.1, gizle(ic, now - 50, now + 900) + gorun(`<use href="#${tanim('koli', () => ko).id}" x="${cx - Math.floor(ko.w / 2)}" y="${q.y + 9 - ko.h}"/>`, now - 50, now + 900))
          } else ekle(taban + 0.1, ic)
        }
        const Y = YANI[p.arac]
        // aynı işi yapanların masası da kişiden kişiye ayrılır
        const i0 = no % 4
        const i1 = (i0 + 1 + (Math.floor(no / 4) % 3)) % 4
        const sol = UFAK[Y[i0]!]!
        const sag = UFAK[Y[i1]!]!
        const yer = Math.floor((q.w - 19) / 2)
        const kc = (u: Izgara) => q.y + 8 - u.h + (u.h < 7 ? -1 : 0)
        if (yer >= 10 && ayrinti > 1 && p.kidem !== 0) {
          if (p.ordek) koy('ordek2', () => ORDEK, q.x + 2 + (yer > 20 ? 4 : 0), kc(ORDEK), taban + 0.1)
          else koy(Y[i0]!, () => sol, q.x + 2 + (yer > 20 ? 6 : 0), kc(sol), taban + 0.1)
          if (p.fincan) { const u = FINCAN(p.fincan); koy('fn' + p.fincan, () => u, q.x + q.w - 13 - (yer > 20 ? 4 : 0), q.y + 7 - u.h, taban + 0.1) } else
          if (sag !== sol && p.kidem === undefined) koy(Y[i1]!, () => sag, q.x + q.w - 2 - sag.w - (yer > 20 ? 6 : 0), kc(sag), taban + 0.1)
          // üst üste takılana lastik ördek, uzun çalışana biriken fincanlar
          if (yer > 26 && p.kidem === undefined && !p.ordek && !p.fincan) { const i2 = (i0 + 2) % 4; const u = UFAK[Y[i2]!]!; if (u !== sol && u !== sag) koy(Y[i2]!, () => u, q.x + 20, kc(u), taban + 0.1) }
        }
      } else {
        if (q.sira % 2) koy('kapali', () => izgara(`
.kkkkkkkkkkkkk.
kssssssssssssSk
kssssssWsssssSk
kSSSSSSSSSSSSSk
.kkkkkkkkkkkkk.`), cx - 7, q.y + 2, taban + 0.1)
        else koy('kitaplar', () => UFAK.kitaplar!, cx - 4, q.y + 1, taban + 0.1)
        koy(q.sira % 3 ? 'bitki' : 'kaktus', () => UFAK[q.sira % 3 ? 'bitki' : 'kaktus']!, q.x + q.w - 11, q.y, taban + 0.1)
      }
    })
    golgeKoy(q.x + 1, taban - 4, q.w + 1, 6)
    if (q.sira % 2 === 0) havuz(cx, q.y + 6)
    if (p) levha(q.x, q.y, q.w, p.ad, q.tur === 'ayrilmis' ? g.yazi.kapida : p.is, ton === 'bekliyor' ? 'k' : 'a')
    else levha(q.x, q.y, q.w, g.yazi.bosMasa, undefined, 'a')
  }
  // ---------------------------------------------------------------- yürüyenler ve kapı
  if (B) {
    const esik = kapiKonum(L)
    const acik: [number, number][] = []
    for (const q of [...B.kisi.values(), ...B.giden.values()]) {
      if (!q.yol || bitisi(q.yol) <= now) continue
      const t0 = baslangici(q.yol)
      if (q.eski && t0 > now && !('gezi' in q && q.gezi)) {
        const c = yerKonum(L, q.eski)
        const koltuk = q.eski.tur === 'koltuk'
        const y = c.y + 2
        parca.push({ z: koltuk ? y + MASA_UST + on + 2 : y, s: gorun(figur(q.maskot, 'dur', c.x - TUVAL / 2, y - (koltuk ? 28 : q.maskot === 'claude' ? 32 : 29)), now - 50, t0) })
      }
      yuruyen(q.maskot, q.yol, 'gezi' in q && q.gezi)
      const a = q.yol[0]!
      const z = q.yol[q.yol.length - 1]!
      if (Math.hypot(a.x0 - esik.x, a.y0 - esik.y) < 2) acik.push([a.t0 - 200, a.t0 + 650])
      if (Math.hypot(z.x1 - esik.x, z.y1 - esik.y) < 2) acik.push([z.t1 - 500, z.t1 + 220])
    }
    const kq = L.duvar.find(q => q.tur === 'kapi')
    acik.sort((a, b) => a[0] - b[0])
    let son: [number, number] | undefined
    const birlesik: [number, number][] = []
    for (const [a, b] of acik) if (son && a <= son[1] + 200) son[1] = Math.max(son[1], b); else birlesik.push((son = [a, b]))
    if (kq) for (const [a, b] of birlesik) if (a < now + UFUK_MS) duvar.push(gorun(`<use href="#${tanim(`ka${L.nesneH + L.yaziH + 1}`, () => kapiAcik(L.nesneH + L.yaziH + 1)).id}" x="${kq.x}" y="7"/>`, a, b))
  }
  for (const q of L.kanepeler) {
    koy('ks' + q.w, () => kanepeSirt(q.w), q.x, q.y - 13, q.y - 0.3)
    koy(`kn${q.w},${on}`, () => kanepe(q.w, on), q.x, q.y, q.y + 9 + on)
    golgeKoy(q.x + 1, q.y + 6 + on, q.w + 1, 6)
  }

  // ---------------------------------------------------------------- kedi ve küçük olaylar
  const ky = kediYeri(L)
  const gezi = C?.olaylar && kediGezisi(C.olaylar, L, now)
  if (ky) {
    const v = tanim(ky.uyur ? 'kediUyku' : 'kediOtur', () => (ky.uyur ? ZEMIN.kediUyku! : ZEMIN.kediOtur!))
    const ic = `<use href="#${v.id}" x="${ky.x}" y="${ky.y - ky.h}"/>`
    parca.push({ z: ky.uyur ? L.kanepeler[0]!.y + 9 + on + 0.1 : ky.y, s: gezi ? gizle(ic, gezi.at, gezi.at + gezi.sure) : ic })
  }
  if (C && ayrinti > 0) canliCiz({ L, now, tanim, gorun, duvar: q => duvar.push(q), parca: (z, q) => parca.push({ z, s: q }), ust: q => ust.push(q) }, C.olaylar ?? [], C.gun, C.anlar)

  // ---------------------------------------------------------------- yan ve alt duvarlar
  const kenar = `<path fill="${O.duvarUst}" d="M0 0h${KENAR - 1}v${h}h-${KENAR - 1}zM${w - KENAR + 1} 0h${KENAR - 1}v${h}h-${KENAR - 1}zM0 ${h - 4}h${w}v4h-${w}z"/><path fill="${O.cizgi}" d="M${KENAR - 1} 3h1v${h - 7}h-1zM${w - KENAR} 3h1v${h - 7}h-1zM${KENAR - 1} ${h - 5}h${w - 2 * KENAR + 2}v1h-${w - 2 * KENAR + 2}z"/>`

  // ---------------------------------------------------------------- desen tanımları
  const D = sakli(`d${isikAdi}${L.duvarH % 32}`, () => {
    // geniş, sakin tahtalar: zemin geride kalır, kişiler öne çıkar
    const zemin = iz(96, 32)
    for (let r = 0; r < 4; r++) {
      kutu(zemin, 0, r * 8, 96, 8, 'abac'[r]!)
      kutu(zemin, 0, r * 8 + 7, 96, 1, 'd')
      kutu(zemin, (r * 41 + 9) % 96, r * 8, 1, 7, 'd')
      for (let q = 0; q < 3; q++) kutu(zemin, (r * 29 + q * 31) % 88, r * 8 + 2 + (q % 3), 5 + (q % 3) * 2, 1, q % 2 ? 'b' : 'c')
    }
    const n = 26
    let isin = ''
    for (let j = 0; j < n; j++) isin += `M${j} ${j * 2}h30v2h-30z`
    const daire = (rx: number, ry: number) => { let d = ''; for (let j = -ry; j < ry; j++) { const e = Math.round(rx * Math.sqrt(Math.max(0, 1 - ((j + 0.5) / ry) ** 2))); if (e > 0) d += `M-${e} ${j}h${e * 2}v1h-${e * 2}z` } return d }
    const isinO = evre === 'gece' ? 0.1 : evre === 'gunduz' ? 0.34 : 0.3
    const lo = Math.round(I.lamba * 100) / 100
    return `<pattern id="ze" width="96" height="32" patternUnits="userSpaceOnUse" y="${L.duvarH % 32}"><g transform="${YOL_KAY}">${yol(zemin, { a: O.zemin, b: O.zemin2, c: O.zemin3, d: O.derz }, '')}</g></pattern>`
      + `<pattern id="ka" width="12" height="12" patternUnits="userSpaceOnUse"><path fill="${O.karo}" d="M0 0h12v12h-12z"/><path fill="${O.karo2}" d="M0 0h6v6h-6zM6 6h6v6h-6z"/></pattern>`
      + `<pattern id="mi" width="6" height="6" patternUnits="userSpaceOnUse"><path fill="${I.esya.d}" d="M0 0h6v6h-6z"/><path fill="${I.esya.D}" d="M0 0h1v1h-1zM3 3h1v1h-1z"/></pattern>`
      + `<pattern id="de" width="12" height="12" patternUnits="userSpaceOnUse"><path fill="#fff" opacity=".2" d="M5 2h2v1h1v2h-1v1h-2v-1h-1v-2h1zM11 9h1v1h-1zM0 8h1v1h-1z"/></pattern>`
      + `<pattern id="du" width="16" height="8" patternUnits="userSpaceOnUse"><path fill="${O.duvarAlt}" d="M0 0h1v8h-1z"/></pattern>`
      + `<path id="is" d="${isin}" fill="${GUNES[evre]}" opacity="${isinO}"/>`
      + `<g id="hz" fill="#FFCF7A"><path d="${daire(52, 26)}" opacity="${0.12 * lo}"/><path d="${daire(38, 19)}" opacity="${0.14 * lo}"/><path d="${daire(24, 12)}" opacity="${0.18 * lo}"/></g>`
      + `<g id="kz" fill="#FF3B3B"><path d="${daire(34, 9)}" opacity=".28"/><path d="${daire(27, 6)}" opacity=".3"/></g>`
  })

  parca.sort((a, b) => a.z - b.z)
  const koyuYazi = I.tema === 'dark' || evre === 'gece' || g.hak === 'bitti'
  const stil = `<style>${C ? HAREKET_CSS + SAKIN : ''}.o{text-anchor:middle}text{font-family:Bahnschrift,'DIN Alternate','Segoe UI Variable Text','Segoe UI',system-ui,sans-serif;font-stretch:87%}.a,.k{font-size:${bAd}px;font-weight:600}.ai,.ki{font-size:${bIs}px}.a{fill:#FFF6E2}.ai{fill:#FFE9C4;opacity:.86}.k,.ki{fill:#2E1B08}.d,.dr{font-size:${bDuvar}px;font-weight:600;fill:${koyuYazi ? '#FFF1D8' : '#4A3630'}}.l{font-size:${bDuvar}px;font-weight:600;fill:#5A2A12}.g{font-size:9.5px;fill:${evre === 'gece' || g.hak === 'bitti' ? '#241B33' : '#6B5A54'}}.dy{fill:${koyuYazi ? '#8FE0A6' : '#1F6E3C'}}.dr{fill:${koyuYazi ? '#FFA79A' : '#B3262F'}}</style>`
  const kat = (s: readonly string[]) => s.join('')
  const golgeYol = golge.length ? `<path fill="${O.golge}" opacity=".24" d="${golge.join('')}"/>` : ''
  const cerceve = kirp ? `width="${kirp.w * k}" height="${kirp.h * k}" viewBox="${kirp.x * k} ${kirp.y * k} ${kirp.w * k} ${kirp.h * k}"` : `width="${L.W}" height="${L.H}" viewBox="0 0 ${L.W} ${L.H}"`
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" lang="${dil()}" ${cerceve}>${stil}<defs>${D}${defs.join('')}</defs><g transform="scale(${k})" shape-rendering="crispEdges">${kat(arka)}${kat(isinlar)}${kat(isik)}${golgeYol}${kat(duvar)}<g fill="${O.golge}"><rect y="${L.duvarH - 1}" width="${w}" height="3" opacity=".2"/><rect y="${L.duvarH + 2}" width="${w}" height="5" opacity=".08"/><path opacity=".09" d="M${KENAR} ${L.duvarH}h4v${h}h-4zM${w - KENAR - 4} ${L.duvarH}h4v${h}h-4z"/></g>${parca.map(q => q.s).join('')}${kenar}${kat(ust)}</g>${kat(yazilar)}${kayanYazi.length ? gorun(kat(kayanYazi), kayma!.at + DIZ_MS - 60, now + 60_000) : ''}${ek}</svg>`
  return { svg, width: L.W, height: L.H, plan: L, yazilar: kutular }
}

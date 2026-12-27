// Dokunma katmanı: odanın üstündeki düğmelerin yerleri ve dokunulan yere konan küçük resim (yama). Ana resim
// dokunuşta yeniden çizilmez: hareketler baştan başlamaz, resim titremez.
import type { Dokunma } from '../types'
import { sec } from './dil'
import { capFps, phaseLock } from './hareket'
import type { YaziKutusu } from './hareket'
import { type HudInput, hamSahne } from './hud'
import { adOf } from './kisi'
import { MASA_UST } from './oda-esya'
import { kediYeri } from './oda-canli'
import type { Ozel } from './oda-canli'
import { odaYama } from './oda-ciz'
import { DUNYA_HAREKET } from './maskot-dunya'
import type { KisiHareketi, Poz } from './maskot-ortak'
import { KADRO_OZEL, MASKOTLAR } from './maskotlar'
import { FILM_CSS, FILM_MS, type Film, esyaFilmi, kisiFilmi } from './esya-hareket'
import { evreOf, isikOf } from './oda-renk'
import { UST, svgYazi, yaziEn } from './oda-plan'
import type { OdaPlan, Yer } from './oda-plan'
import { maskotOf } from './oda-sahne'
import type { OdaBellek } from './oda-yol'
import { yoldaMi } from './oda-yol'
import { ESYA_ORTAK, ESYA_SOZU, type Ruh, TACIM, dilde } from './sozler'
import { esyaSozu, havali, kendiSozu, ruhOf, sozOf, sozlerOf } from './tepki'
import { TEPKI_POZU, type TurAdi, turOf } from './turler'

type Box = { x: number; y: number; w: number; h: number }
type EsyaAdi = keyof typeof ESYA_SOZU
const KISI_HAREKETI: Readonly<Record<TurAdi, KisiHareketi>> = { ...DUNYA_HAREKET, ...KADRO_OZEL.hareket }
/** Dokunulabilir bir yer: ölçüler px, satır satır (yukarıdan aşağı, soldan sağa), hiçbiri kesişmez. */
export type Bolge = Box & { hedef: string; ad: string; kisi?: string; ruh?: Ruh; adet: number }

const ESYA_ADI = (ad: EsyaAdi): string =>
  ({
    mutfak: sec('Mutfak', 'Kitchen', 'Küche', 'Cocina', 'Cuisine'),
    toplanti: sec('Toplantı masası', 'Meeting table', 'Besprechungstisch', 'Mesa de reuniones', 'Table de réunion'),
    arsiv: sec('Kitaplık', 'Bookshelf', 'Bücherregal', 'Estantería', 'Bibliothèque'),
    bahce: sec('Bitki', 'Plant', 'Pflanze', 'Planta', 'Plante'),
    sunucu: sec('Sunucu dolabı', 'Server rack', 'Serverschrank', 'Servidores', 'Baie serveur'),
    oyun: sec('Oyun köşesi', 'Game corner', 'Spielecke', 'Rincón de juegos', 'Coin jeux'),
    kapi: sec('Kapı', 'Door', 'Tür', 'Puerta', 'Porte'),
    bekleyen: sec('Danışma', 'Front desk', 'Empfang', 'Recepción', 'Accueil'),
    yolda: sec('Yolda', 'On the way', 'Unterwegs', 'En camino', 'En chemin'),
    depo: sec('Hak rafı', 'Allowance shelf', 'Kontingentregal', 'Estante del cupo', 'Étagère du quota'),
    su: sec('Bağlam sebili', 'Context cooler', 'Kontextspender', 'Dispensador de contexto', 'Fontaine de contexte'),
    pencere: sec('Pencere', 'Window', 'Fenster', 'Ventana', 'Fenêtre'),
    saat: sec('Duvar saati', 'Wall clock', 'Wanduhr', 'Reloj de pared', 'Horloge'),
    takvim: sec('Hafta çizelgesi', 'Week chart', 'Wochenplan', 'Gráfico semanal', 'Tableau de la semaine'),
    tahta: sec('Plan tahtası', 'Plan board', 'Plantafel', 'Pizarra del plan', 'Tableau du plan'),
    akvaryum: sec('Akvaryum', 'Aquarium', 'Aquarium', 'Acuario', 'Aquarium'),
    koltuk: sec('Koltuk', 'Sofa', 'Sofa', 'Sofá', 'Canapé'),
    kedi: sec('Kedi', 'Cat', 'Katze', 'Gato', 'Chat'),
  })[ad]

const DUVAR: Readonly<Partial<Record<string, EsyaAdi>>> = { pencere: 'pencere', tahta: 'tahta', cizelge: 'takvim', saat: 'saat', sebil: 'su', erzak: 'depo', kapi: 'kapi' }
const YERDE: Readonly<Partial<Record<string, EsyaAdi>>> = {
  mutfak60: 'mutfak', mutfak46: 'mutfak', buzdolabi: 'mutfak', toplanti62: 'toplanti', kitaplik46: 'arsiv', okumaKoltugu: 'koltuk', devetabani: 'bahce', pasakilici: 'bahce', fikus: 'bahce',
  sunucu2: 'sunucu', testTezgahi: 'sunucu', masaTenisi: 'oyun', atari: 'oyun', akvaryum: 'akvaryum', armut: 'koltuk',
}

/** Odanın dokunulabilir yerleri, satır satır. Kırbaç eldeyken de aynı yerler karşılık verir. */
export function bolgeler(b: OdaBellek, i: Pick<HudInput, 'workers' | 'now'>, kirbac: boolean): Bolge[][] {
  const L = b.plan
  const { k } = L
  const on = MASA_UST + L.on + 2
  const kisi = new Map(i.workers.map(w => [w.id, w]))
  type Aday = { x0: number; x1: number; y0: number; y1: number; hedef: string; ad: string; kisi?: string; ruh?: Ruh; adet: number }
  const l: Aday[] = []
  const esya = (ad: EsyaAdi, x: number, w: number, y0: number, y1: number, alt?: number) => { l.push({ x0: x, x1: x + w, y0, y1, hedef: `esya:${ad}#${x}${alt === undefined ? '' : `#${alt}`}`, ad: ESYA_ADI(ad), adet: kirbac ? 1 + ESYA_ORTAK.length : ESYA_SOZU[ad].length }) }
  const oturan = (id: string, q: Yer) => {
    const w = kisi.get(id)
    if (!w) return
    const kutu = { x0: q.x, x1: q.x + q.w, y0: q.y - UST, y1: q.y + on }
    if (id !== 'boss' && yoldaMi(b, id, i.now)) l.push({ ...kutu, hedef: `esya:yolda#${id}`, ad: adOf(w), adet: 2 })
    else l.push({ ...kutu, hedef: `kisi:${id}`, ad: adOf(w), kisi: id, ruh: ruhOf(w, i.now), adet: sozlerOf(ruhOf(w, i.now), turOf(maskotOf(w)), kirbac ? 'kirbac' : 'soz').length })
  }
  for (const q of L.duvar) if (DUVAR[q.tur] && (q.tur !== 'pencere' || q.yazi.length)) esya(DUVAR[q.tur]!, q.x, q.w, 4, L.duvarH)
  for (const q of L.pano?.kalemler ?? []) if (DUVAR[q.tur]) esya(DUVAR[q.tur]!, q.x, q.w, L.pano!.y + 2, L.pano!.y + (k === 1 ? 38 : 29) + L.yaziH + 4)
  const kedi = kediYeri(L)
  for (const q of L.yerler) {
    if (q.tur === 'patron') oturan('boss', q)
    else if (q.kisi && q.tur !== 'ayrilmis') oturan(q.kisi.id, q)
  }
  const danisma = L.bankolar[0]!
  if (!L.yerler.some(q => q.tur === 'banko' && q.kisi)) esya('bekleyen', danisma.x, danisma.w, danisma.y - 6, danisma.y + on)
  if (kedi) esya('kedi', kedi.x, kedi.w, kedi.y - kedi.h, kedi.y)
  for (const e of L.esyalar) if (YERDE[e.ad]) esya(YERDE[e.ad]!, e.x, e.w, e.y - e.h, e.y, e.y)
  // aynı hizadakiler bir satır olur; satırlar ve satırdakiler birbirine girmez
  l.sort((p, q) => p.y1 - q.y1 || p.x0 - q.x0)
  const satirlar: Aday[][] = []
  for (const a of l) {
    const son = satirlar[satirlar.length - 1]
    if (son && a.y1 - Math.min(...son.map(q => q.y1)) < 9) son.push(a)
    else satirlar.push([a])
  }
  for (let i = satirlar.length - 1; i > 0; i--) {
    const ust = satirlar[i - 1]!
    const bu = satirlar[i]!
    const kisiler = bu.filter(q => q.kisi !== undefined)
    if (!kisiler.length || ust.some(a => a.kisi !== undefined || bu.some(q => a.x0 < q.x1 && a.x1 > q.x0))) continue
    if (Math.max(...ust.map(q => q.y1)) > Math.min(...kisiler.map(q => q.y0))) satirlar.splice(i - 1, 2, [...ust, ...bu])
  }
  let alt = 0
  const out: Bolge[][] = []
  for (const s of satirlar) {
    const y0 = Math.max(alt, Math.min(...s.map(q => q.y0)))
    const y1 = Math.max(...s.map(q => q.y1))
    if (y1 - y0 < 6) continue
    let sag = 0
    const sira: Bolge[] = []
    // kişiler önce yer tutar, eşya kalan aralığa girer
    const dolu: Aday[] = []
    for (const a of [...s].sort((p, q) => Number(p.kisi === undefined) - Number(q.kisi === undefined))) if (!dolu.some(q => a.x0 < q.x1 && a.x1 > q.x0)) dolu.push(a)
    for (const a of dolu.sort((p, q) => p.x0 - q.x0)) {
      const x0 = Math.max(sag, a.x0)
      const x1 = Math.min(L.w, a.x1)
      if (x1 - x0 < 5) continue
      sira.push({ x: x0 * k, y: y0 * k, w: (x1 - x0) * k, h: (y1 - y0) * k, hedef: a.hedef, ad: a.ad, adet: a.adet, ...(a.kisi === undefined ? {} : { kisi: a.kisi, ruh: a.ruh }) })
      sag = x1
    }
    if (!sira.length) continue
    out.push(sira)
    alt = y1
  }

  return out
}

const ZEMIN = '#FFFDF6',
  CIZGI = '#2A211A'
const sn = (ms: number): string => `${Math.round(ms) / 1000}s`
const kac = svgYazi
const dik = (x: number, y: number, w: number, h: number, c: string): string => `<path fill="${c}" d="M${x} ${y}h${w}v${h}h-${w}z"/>`

/** Balonun yazı boyu (px). */
const boyOf = (k: number): number => (k >= 4 ? 15 : k === 3 ? 13 : 12)
export type Balon = Box & { sekil: string; kutular: YaziKutusu[] }
/** Konuşma balonu: ucu (ux, uy) noktasında, resmin içinde kalır; uzun söz iki satıra bölünür. Ölçüler px. */
export type Yon = 'ust' | 'alt' | 'sag' | 'sol'
export function balon(soz: string, ux: number, uy: number, W: number, k: number, yon: Yon = 'ust'): Balon {
  const boy = boyOf(k)
  const enCok = Math.min(W - 12, 230)
  const en = (s: string): number => yaziEn(s, boy, true)
  let satir = [soz]
  if (en(soz) > enCok - 16) {
    const p = soz.split(' ')
    let iyi = Infinity
    for (let i = 1; i < p.length; i++) { const a = [p.slice(0, i).join(' '), p.slice(i).join(' ')]; const e = Math.max(...a.map(en)); if (e < iyi) { iyi = e; satir = a } }
  }
  const w = Math.ceil((Math.max(...satir.map(en)) + 16) / k) * k
  const h = Math.ceil((satir.length * (boy + 3) + 9) / k) * k
  const kuyruk = 3 * k
  // yukarıda yer yoksa balon ucun altına iner
  const yanda = yon === 'sag' || yon === 'sol'
  const altta = !yanda && (yon === 'alt' || uy - h - kuyruk < 2)
  const q = k
  const x = yanda ? Math.max(4, Math.min(W - w - 4, yon === 'sag' ? ux + 2 * q : ux - w - 2 * q)) : Math.max(4, Math.min(W - w - 4, Math.round(ux - w / 2)))
  const y = yanda ? Math.max(2, Math.round((uy - h / 2) / k) * k) : altta ? uy + kuyruk : uy - h - kuyruk
  const uc = Math.max(x + 2 * q, Math.min(x + w - 5 * q, Math.round(ux - q)))
  const ty = altta ? y - kuyruk + q : y + h - q
  let s = dik(x + q, y, w - 2 * q, h, CIZGI) + dik(x, y + q, w, h - 2 * q, CIZGI) + dik(x + q, y + q, w - 2 * q, h - 2 * q, ZEMIN)
  const yy = Math.max(y + 2 * q, Math.min(y + h - 5 * q, uy - q))
  s += yanda ? (yon === 'sag' ? dik(x - 2 * q, yy, 3 * q, 3 * q, CIZGI) + dik(x - q, yy + q, 3 * q, q, ZEMIN) : dik(x + w - q, yy, 3 * q, 3 * q, CIZGI) + dik(x + w - 2 * q, yy + q, 3 * q, q, ZEMIN))
    : altta ? dik(uc, ty, 3 * q, 2 * q, CIZGI) + dik(uc + q, ty + q, q, 2 * q, ZEMIN) : dik(uc, ty + q, 3 * q, 2 * q, CIZGI) + dik(uc + q, ty, q, 2 * q, ZEMIN)
  const kutular: YaziKutusu[] = []
  satir.forEach((t, i) => {
    const ty2 = y + 5 + (i + 1) * (boy + 3) - 3
    s += `<text x="${x + w / 2}" y="${ty2}" text-anchor="middle" font-family="Bahnschrift,'DIN Alternate','Segoe UI Variable Text','Segoe UI',system-ui,sans-serif" font-stretch="87%" font-weight="600" font-size="${boy}" fill="${CIZGI}">${kac(t)}</text>`
    kutular.push({ x: x + w / 2 - en(t) / 2, y: ty2 - boy * 0.76, w: en(t), h: boy, s: t })
  })
  return { x: yon === 'sag' ? x - 2 * q : x, y: altta ? y - kuyruk : y, w: w + (yanda ? 2 * q : 0), h: h + (yanda ? 0 : kuyruk), sekil: `<g shape-rendering="crispEdges">${s}</g>`, kutular }
}

const ortusme = (a: Box, b: Box): number => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y))
/** Balonun en az şeyi örttüğü yer. Yukarısı boşsa yukarısı; değilse yan, en son alt. `ben`: konuşanın görünen yeri (px). */
function balonYeri(soz: string, L: OdaPlan, ben: Box, ustUc: number, kendisi?: Yer): Balon {
  const { k } = L
  const cx = ben.x + ben.w / 2
  const orta = Math.round((ben.y + ben.h * 0.45) / k) * k
  // örtülmemesi gerekenler ve ağırlıkları: duvar yazıları, konuşanın yüzü, sonra öteki yüzler ve levhalar
  const yazi = (L.yaziH + 3) * k
  const kacin: [Box, number][] = [
    [{ x: 0, y: L.duvarH * k - yazi, w: L.W, h: yazi }, 6],
    [{ x: 0, y: 0, w: L.W, h: L.duvarH * k - yazi }, 2],
    [ben, 8],
  ]
  if (L.pano) kacin.push([{ x: 0, y: L.pano.y * k, w: L.W, h: ((k === 1 ? 38 : 29) + L.yaziH + 6) * k }, 4])
  for (const q of L.yerler) {
    if (!q.kisi && q.tur !== 'patron') continue
    const x = (q.x + q.w / 2) * k
    if (q !== kendisi) kacin.push([{ x: x - 16 * k, y: (q.y - UST) * k, w: 32 * k, h: UST * k }, 2.5])
    kacin.push([{ x: q.x * k, y: (q.y + MASA_UST) * k, w: q.w * k, h: L.on * k }, 1.5])
  }
  const l: [Balon, number][] = [
    [balon(soz, cx, ustUc, L.W, k), 0],
    [balon(soz, ben.x + ben.w + k, orta, L.W, k, 'sag'), 0.05],
    [balon(soz, ben.x - k, orta, L.W, k, 'sol'), 0.06],
    [balon(soz, cx, ben.y + ben.h, L.W, k, 'alt'), 0.12],
    // masanın altı: yüz de ad da açık kalır
    ...(kendisi ? [[balon(soz, cx, (kendisi.y + MASA_UST + L.on + 2) * k, L.W, k, 'alt'), 0.2] as [Balon, number]] : []),
  ]
  let iyi = l[0]![0]
  let en = Infinity
  for (const [b, p] of l) {
    if (b.y < 0 || b.y + b.h > L.H) continue
    const puan = p + kacin.reduce((t, [q, a]) => t + a * ortusme(b, q), 0) / (b.w * b.h)
    if (puan < en - 1e-6) { en = puan; iyi = b }
  }

  return iyi
}

/** Kırbacın üç karesi: geriye alınır, uzanır, şaklar. Sanat pikseli; (hx, y) değdiği yer. */
function kirbacCiz(hx: number, y: number, now: number, at: number): string {
  const c1 = '#6B3F1F', c2 = '#A8713C', c3 = '#FFD75E', c4 = '#FFF6D0'
  const sag = hx + 24
  const k1 = dik(sag, y - 8, 3, 9, c1) + dik(sag - 4, y - 12, 6, 1, c2) + dik(sag - 7, y - 11, 3, 1, c2) + dik(sag - 8, y - 10, 1, 4, c2)
  let k2 = dik(sag, y, 3, 9, c1)
  for (let x = sag - 1, i = 0; x > hx; x--, i++) k2 += dik(x, y - 1 + [0, -1, -1, 0, 1, 1][i % 6]!, 1, 1, c2)
  const k3 = dik(hx - 1, y - 4, 1, 9, c3) + dik(hx - 5, y, 9, 1, c3) + dik(hx - 3, y - 2, 1, 1, c4) + dik(hx + 1, y - 2, 1, 1, c4) + dik(hx - 3, y + 2, 1, 1, c4) + dik(hx + 1, y + 2, 1, 1, c4) + dik(sag, y + 2, 3, 9, c1)
  const kare = (g: string, t0: number, d: number): string => `<g opacity="0" style="animation:gor ${sn(d)} ${sn(at + t0 - now)}">${g}</g>`

  return kare(k1, 0, 160) + kare(k2, 160, 160) + kare(k3, 320, 300)
}

export type Yama = Box & { svg: string; soz: string; kutular: YaziKutusu[] }
const yerOf = (L: OdaPlan, id: string): Yer | undefined => (id === 'boss' ? L.yerler.find(q => q.tur === 'patron') : L.yerler.find(q => q.kisi?.id === id && q.tur !== 'ayrilmis'))

/** Yolda yürüyenin balonu: onunla birlikte gider, varınca yerinde kalır. */
function yoldaBalon(i: HudInput, b: OdaBellek, id: string, soz: string, at: number, now: number): Yama | undefined {
  const L = b.plan
  const { k } = L
  const yol = b.kisi.get(id)?.yol?.filter(q => q.t1 > now)
  if (!yol?.length) return undefined
  const son = at + 60_000
  const l: { bl: Balon; dx: number; dy: number; t0: number; t1: number }[] = []
  const nokta = (x: number, y: number): Balon => balon(soz, x * k, (y - 38) * k, L.W, k)
  for (const q of yol) {
    const u = q.t1 > q.t0 ? Math.max(0, Math.min(1, (now - q.t0) / (q.t1 - q.t0))) : 0
    const bl = nokta(q.x0 + (q.x1 - q.x0) * u, q.y0 + (q.y1 - q.y0) * u)
    const z = nokta(q.x1, q.y1)
    l.push({ bl, dx: z.x - bl.x, dy: z.y - bl.y, t0: Math.max(now, q.t0), t1: q.t1 })
  }
  const z = yol[yol.length - 1]!
  l.push({ bl: nokta(z.x1, z.y1), dx: 0, dy: 0, t0: z.t1, t1: son })
  const [ilk] = l as [(typeof l)[0]]
  const kutu = l.reduce((a, q) => birlestir(a, { ...q.bl, x: q.bl.x + Math.min(0, q.dx), y: q.bl.y + Math.min(0, q.dy), w: q.bl.w + Math.abs(q.dx), h: q.bl.h + Math.abs(q.dy) }), ilk.bl as Box)
  const ic = !i.motion ? ilk.bl.sekil : l.map(q => { const T = `${sn(q.t1 - q.t0)} ${sn(q.t0 - now)}`; const n = Math.max(1, Math.min(60, Math.round((q.t1 - q.t0) * 0.03))); return `<g opacity="0" style="--a:0px,0px;--b:${q.dx}px,${q.dy}px;animation:gor ${T},git ${T} steps(${n}) both">${q.bl.sekil}</g>` }).join('')

  return { ...kutu, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${kutu.w}" height="${kutu.h}" viewBox="${kutu.x} ${kutu.y} ${kutu.w} ${kutu.h}"><style>${FILM_CSS}</style>${ic}</svg>`, soz, kutular: ilk.bl.kutular }
}

/** Gövdenin hareketi: bir kez oynar, dokunuş anından sayılır. */
const GOVDE: Readonly<Record<NonNullable<KisiHareketi['css']>, (t: string) => string>> = {
  yan: t => `animation:yan .8s steps(1) ${t} 3`,
  hop: t => `animation:hop 1.6s steps(1) ${t} 2`,
  salin: t => `transform-box:fill-box;transform-origin:50% 100%;animation:salin .6s steps(1) ${t} 5`,
  // taş kesilir: rengi gider, kıpırdamaz
  tas: () => 'filter:grayscale(1) brightness(1.08)',
}
const KISI_CSS = '@keyframes yan{0%,to{transform:translateX(0)}12%{transform:translateX(-3px)}25%{transform:translateX(-6px)}37%{transform:translateX(-3px)}50%{transform:translateX(0)}62%{transform:translateX(3px)}75%{transform:translateX(6px)}87%{transform:translateX(3px)}}@keyframes hop{0%,to{transform:translateY(0)}10%{transform:translateY(-3px)}20%{transform:translateY(-6px)}30%{transform:translateY(-9px)}45%{transform:translateY(-10px)}60%{transform:translateY(-9px)}75%{transform:translateY(-6px)}88%{transform:translateY(-3px)}}@keyframes salin{0%,to{transform:rotate(0)}25%{transform:rotate(-5deg)}50%{transform:rotate(0)}75%{transform:rotate(5deg)}}'
/** Karakterin kendi hareketi: poz sırası ve gövde. */
function kendiHareketi(h: KisiHareketi, at: number, now: number, son: number): Ozel[] {
  const css = h.css ? { css: GOVDE[h.css](sn(at - now)) } : {}
  const [a, b] = h.diz as readonly [Poz, Poz?]
  if (h.diz.length < 3) return [{ t0: at, t1: son, a, ...(b ? { b } : {}), ...css }]
  const kac = Math.min(12, Math.floor(FILM_MS / h.ms))

  return Array.from({ length: kac }, (_, i) => ({ t0: at + i * h.ms, t1: at + (i + 1) * h.ms, a: h.diz[i % h.diz.length]!, ...css }))
}

/** Dokunulan yerin karşılığı: kişi hareketi ve sözüyle, eşya oyunu ve sözüyle. `kutla`: yeni bir sürpriz bulundu. Ölçüler ana resmin pikselleridir. */
export function yama(i: HudInput, b: OdaBellek, z: Bolge, d: Dokunma, now: number, kutla = false): Yama {
  const L = b.plan
  const { k } = L
  const zarf = (q: Box, ic: string): string => `<svg xmlns="http://www.w3.org/2000/svg" width="${q.w}" height="${q.h}" viewBox="${q.x} ${q.y} ${q.w} ${q.h}">${ic}</svg>`
  const saat = (s: string): string => capFps(phaseLock(i.motion ? s : s.replace(/infinite/g, '1 paused'), now))
  const w = z.kisi === undefined ? undefined : i.workers.find(x => x.id === z.kisi)
  const q = w && yerOf(L, w.id)
  const { gelenler, ...oda } = hamSahne(i)
  const evre = evreOf(oda.saat.h)
  const isik = isikOf(evre, oda.tema, oda.hak)
  const pxKutu = (f: Film): Box => ({ x: f.kutu.x * k, y: f.kutu.y * k, w: f.kutu.w * k, h: f.kutu.h * k })
  const katman = (ic: string): string => `<g transform="scale(${k})" shape-rendering="crispEdges">${ic}</g>`
  if (!w || !q) {
    const [soz = ''] = esyaSozu(d)
    if (d.hedef.startsWith('esya:yolda#')) { const y = yoldaBalon(i, b, d.hedef.slice(11), soz, d.at, now); if (y) return y }
    const duvarda = z.y < L.duvarH * k && z.y + z.h <= L.duvarH * k + 1
    const film = esyaFilmi({ L, hedef: d.hedef, n: d.n, at: d.at, now, hareket: i.motion, isik, gece: evre === 'gece', saat: oda.saat, kutla, kirbac: d.tur === 'kirbac' })
    // söz oyunun üstüne binmez: yerdeki eşyada kareler balonun altında kalır
    const tepe = film ? Math.max(z.y + 6 - 18 * k, Math.min(z.y + 6, film.kutu.y * k)) : z.y + 6
    const bl = duvarda ? balon(soz, z.x + z.w / 2, z.y + z.h + (d.hedef.startsWith('esya:kapi') ? 9 * k : 0), L.W, k, 'alt') : balonYeri(soz, L, z, tepe)
    // kırbaç eşyanın ortasında şaklar
    const sak = d.tur === 'kirbac' && i.motion ? kirbacCiz(Math.min(L.w - 30, Math.round((z.x + z.w / 2) / k)), Math.round((z.y + z.h / 2) / k), now, d.at) : ''
    // güneş gözlüğü
    const c = havali(d) ? kediYeri(L) : undefined
    const g = c ? (c.uyur ? [c.x + 9, c.y - 6] : [c.x + 1, c.y - 10]) : [0, 0]
    const gozluk = c ? dik(g[0]!, g[1]!, 8, 1, '#15131A') + dik(g[0]!, g[1]! + 1, 3, 1, '#15131A') + dik(g[0]! + 5, g[1]! + 1, 3, 1, '#15131A') + dik(g[0]! + 1, g[1]!, 1, 1, '#7FD6FF') : ''
    let kutu: Box = bl
    if (film) kutu = birlestir(kutu, pxKutu(film))
    if (c) kutu = birlestir(kutu, { x: c.x * k, y: (c.y - c.h) * k, w: c.w * k, h: c.h * k })
    if (sak) kutu = birlestir(kutu, { x: z.x + z.w / 2 - 6 * k, y: z.y + z.h / 2 - 14 * k, w: 36 * k, h: 28 * k })
    kutu = tamKutu(kutu, k, L)
    const ic = (film || gozluk || sak ? katman((film?.svg ?? '') + gozluk + sak) : '') + bl.sekil
    const oyna = film?.oyna
    // eşyanın kendisi kıpırdıyorsa oda yalnız onun çevresinde yeniden çizilir
    let alt = ''
    if (oyna) {
      const q = tamKutu({ x: oyna.yer.x * k, y: oyna.yer.y * k, w: oyna.yer.w * k, h: oyna.yer.h * k }, k, L)
      kutu = birlestir(kutu, q)
      alt = odaYama({ ...oda, kutla: undefined, kisiler: gelenler, canli: { now, bellek: b, oyna } }, L, { x: q.x / k, y: q.y / k, w: q.w / k, h: q.h / k }, '').replace('<svg ', `<svg x="${q.x}" y="${q.y}" `)
    }
    const svg = saat(zarf(kutu, `<style>${FILM_CSS}</style>${alt}${ic}`))

    return { ...kutu, svg, soz, kutular: bl.kutular }
  }
  const tur = turOf(maskotOf(w))
  const s = sozOf(d, ruhOf(w, now), tur)
  const vur = d.tur === 'kirbac'
  const cx = q.x + Math.floor(q.w / 2)
  const [a, a2] = TEPKI_POZU[s.h] ?? ['dur', 'kirp']
  const SON = d.at + 60_000
  const kendi = !vur && kendiSozu(s, tur) ? KISI_HAREKETI[tur] : undefined
  const tac = s === TACIM
  const ozel: Ozel[] = !i.motion
    ? [{ t0: d.at, t1: SON, a: kendi?.diz[0] ?? a, ...(kendi?.css === 'tas' ? { css: GOVDE.tas('') } : {}) }]
    : vur
    ? [{ t0: d.at + 300, t1: d.at + 1200, a: 'irkil' }, { t0: d.at + 1200, t1: SON, a, b: a2 }]
    : tac
      ? [{ t0: d.at, t1: d.at + 350, a: 'el1' }, { t0: d.at + 350, t1: d.at + 2500, a: 'irkil', sapkasiz: true }, { t0: d.at + 2500, t1: SON, a: 'sevin', b: 'dur' }]
      : kendi
        ? kendiHareketi(kendi, d.at, now, SON)
        : [{ t0: d.at, t1: SON, a, b: a2 }]
  const M = MASKOTLAR[maskotOf(w)]
  const bas = q.y - (M === MASKOTLAR.claude ? 32 : 29) + M.tepe
  const film = kisiFilmi({ cx, bas, masa: q.y, ek: i.motion ? kendi?.ek : undefined, tac: tac && i.motion, kutla, at: d.at, now, hareket: i.motion, isik })
  const soz = dilde(s.s)
  const bl = balonYeri(soz, L, { x: (cx - 17) * k, y: (q.y - UST) * k, w: 34 * k, h: UST * k }, (q.y - UST - 6) * k, q)
  const kisiKutu: Box = { x: (q.x - 4) * k, y: (q.y - UST - 10) * k, w: (q.w + 8) * k, h: (UST + 12 + MASA_UST) * k }
  let kutu = birlestir(kisiKutu, bl)
  if (film) kutu = birlestir(kutu, pxKutu(film))
  kutu = tamKutu(kutu, k, L)
  const gec = vur && i.motion ? 420 : 0
  const ek = `<style>${KISI_CSS}</style>` + (film ? katman(film.svg) : '') + (vur && i.motion ? katman(kirbacCiz(cx + 8, q.y - 12, now, d.at)) : '') + (gec ? `<g opacity="0" style="animation:gor 60s ${sn(d.at + gec - now)}">${bl.sekil}</g>` : bl.sekil)
  const canli = { now, bellek: b, ozel: new Map([[w.id, ozel]]) }
  const svg = odaYama({ ...oda, kutla: undefined, kisiler: gelenler, canli }, L, { x: kutu.x / k, y: kutu.y / k, w: kutu.w / k, h: kutu.h / k }, ek)

  return { ...kutu, svg: saat(svg), soz, kutular: bl.kutular }
}
const birlestir = (a: Box, b: Box): Box => { const x = Math.min(a.x, b.x); const y = Math.min(a.y, b.y); return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y } }
/** Kutu sanat pikseline oturur ve resmin içinde kalır. */
const tamKutu = (q: Box, k: number, L: OdaPlan): Box => {
  const x = Math.max(0, Math.floor(q.x / k) * k)
  const y = Math.max(0, Math.floor(q.y / k) * k)
  return { x, y, w: Math.min(L.W, Math.ceil((q.x + q.w) / k) * k) - x, h: Math.min(L.H, Math.ceil((q.y + q.h) / k) * k) - y }
}

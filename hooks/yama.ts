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
import { UST, svgYazi, yaziEn } from './oda-plan'
import type { OdaPlan, Yer } from './oda-plan'
import { maskotOf } from './oda-sahne'
import type { OdaBellek } from './oda-yol'
import { yoldaMi } from './oda-yol'
import { ESYA_SOZU, dilde } from './sozler'
import { esyaSozu, havali, ruhOf, sozOf, sozlerOf } from './tepki'
import { TEPKI_POZU, turOf } from './turler'

type Box = { x: number; y: number; w: number; h: number }
type EsyaAdi = keyof typeof ESYA_SOZU
/** Dokunulabilir bir yer: ölçüler px, satır satır (yukarıdan aşağı, soldan sağa), hiçbiri kesişmez. */
export type Bolge = Box & { hedef: string; ad: string; kisi?: string; adet: number }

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

/** Odanın dokunulabilir yerleri, satır satır. `kirbac` eldeyken yalnız kişiler hedeftir. */
export function bolgeler(b: OdaBellek, i: Pick<HudInput, 'workers' | 'now'>, kirbac: boolean): Bolge[][] {
  const L = b.plan
  const { k } = L
  const on = MASA_UST + L.on + 2
  const kisi = new Map(i.workers.map(w => [w.id, w]))
  type Aday = { x0: number; x1: number; y0: number; y1: number; hedef: string; ad: string; kisi?: string; adet: number }
  const l: Aday[] = []
  const esya = (ad: EsyaAdi, x: number, w: number, y0: number, y1: number) => { if (!kirbac) l.push({ x0: x, x1: x + w, y0, y1, hedef: `esya:${ad}#${x}`, ad: ESYA_ADI(ad), adet: ESYA_SOZU[ad].length }) }
  const oturan = (id: string, q: Yer) => {
    const w = kisi.get(id)
    if (!w) return
    const kutu = { x0: q.x, x1: q.x + q.w, y0: q.y - UST, y1: q.y + on }
    if (id !== 'boss' && yoldaMi(b, id, i.now)) { if (!kirbac) l.push({ ...kutu, hedef: `esya:yolda#${id}`, ad: adOf(w), adet: 2 }) } else l.push({ ...kutu, hedef: `kisi:${id}`, ad: adOf(w), kisi: id, adet: sozlerOf(ruhOf(w, i.now), turOf(maskotOf(w)), kirbac ? 'kirbac' : 'soz').length })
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
  for (const e of L.esyalar) if (YERDE[e.ad]) esya(YERDE[e.ad]!, e.x, e.w, e.y - e.h, e.y)
  // aynı hizadakiler bir satır olur; satırlar ve satırdakiler birbirine girmez
  l.sort((p, q) => p.y1 - q.y1 || p.x0 - q.x0)
  const satirlar: Aday[][] = []
  for (const a of l) {
    const son = satirlar[satirlar.length - 1]
    if (son && a.y1 - Math.min(...son.map(q => q.y1)) < 9) son.push(a)
    else satirlar.push([a])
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
      sira.push({ x: x0 * k, y: y0 * k, w: (x1 - x0) * k, h: (y1 - y0) * k, hedef: a.hedef, ad: a.ad, adet: a.adet, ...(a.kisi === undefined ? {} : { kisi: a.kisi }) })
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
export function balon(soz: string, ux: number, uy: number, W: number, k: number): Balon {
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
  const altta = uy - h - kuyruk < 2
  const x = Math.max(4, Math.min(W - w - 4, Math.round(ux - w / 2)))
  const y = altta ? uy + kuyruk : uy - h - kuyruk
  const q = k
  const uc = Math.max(x + 2 * q, Math.min(x + w - 5 * q, Math.round(ux - q)))
  const ty = altta ? y - kuyruk + q : y + h - q
  let s = dik(x + q, y, w - 2 * q, h, CIZGI) + dik(x, y + q, w, h - 2 * q, CIZGI) + dik(x + q, y + q, w - 2 * q, h - 2 * q, ZEMIN)
  s += altta ? dik(uc, ty, 3 * q, 2 * q, CIZGI) + dik(uc + q, ty + q, q, 2 * q, ZEMIN) : dik(uc, ty + q, 3 * q, 2 * q, CIZGI) + dik(uc + q, ty, q, 2 * q, ZEMIN)
  const kutular: YaziKutusu[] = []
  satir.forEach((t, i) => {
    const ty2 = y + 5 + (i + 1) * (boy + 3) - 3
    s += `<text x="${x + w / 2}" y="${ty2}" text-anchor="middle" font-family="Bahnschrift,'DIN Alternate','Segoe UI Variable Text','Segoe UI',system-ui,sans-serif" font-stretch="87%" font-weight="600" font-size="${boy}" fill="${CIZGI}">${kac(t)}</text>`
    kutular.push({ x: x + w / 2 - en(t) / 2, y: ty2 - boy * 0.76, w: en(t), h: boy, s: t })
  })
  return { x, y: altta ? y - kuyruk : y, w, h: h + kuyruk, sekil: `<g shape-rendering="crispEdges">${s}</g>`, kutular }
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

/** Dokunulan yerin karşılığı: kişi hareketi ve sözüyle, eşya sözüyle. Ölçüler ana resmin pikselleridir. */
export function yama(i: HudInput, b: OdaBellek, z: Bolge, d: Dokunma, now: number): Yama {
  const L = b.plan
  const { k } = L
  const zarf = (q: Box, ic: string): string => `<svg xmlns="http://www.w3.org/2000/svg" width="${q.w}" height="${q.h}" viewBox="${q.x} ${q.y} ${q.w} ${q.h}">${ic}</svg>`
  const w = z.kisi === undefined ? undefined : i.workers.find(x => x.id === z.kisi)
  const q = w && yerOf(L, w.id)
  if (!w || !q) {
    const [soz = ''] = esyaSozu(d)
    const duvarda = z.y < L.duvarH * k && z.y + z.h <= L.duvarH * k + 1
    const bl = balon(soz, z.x + z.w / 2, duvarda ? z.y + z.h * 0.62 : z.y + 6, L.W, k)
    if (!havali(d)) return { ...bl, svg: zarf(bl, bl.sekil), soz, kutular: bl.kutular }
    // güneş gözlüğü
    const c = kediYeri(L)
    const kutu = c ? birlestir(bl, { x: c.x * k, y: (c.y - c.h) * k, w: c.w * k, h: c.h * k }) : bl
    const g = c ? (c.uyur ? [c.x + 9, c.y - 6] : [c.x + 1, c.y - 10]) : [0, 0]
    const gozluk = c ? `<g transform="scale(${k})" shape-rendering="crispEdges">${dik(g[0]!, g[1]!, 8, 1, '#15131A') + dik(g[0]!, g[1]! + 1, 3, 1, '#15131A') + dik(g[0]! + 5, g[1]! + 1, 3, 1, '#15131A') + dik(g[0]! + 1, g[1]!, 1, 1, '#7FD6FF')}</g>` : ''

    return { ...kutu, svg: zarf(kutu, gozluk + bl.sekil), soz, kutular: bl.kutular }
  }
  const s = sozOf(d, ruhOf(w, now), turOf(maskotOf(w)))
  const vur = d.tur === 'kirbac'
  const cx = q.x + Math.floor(q.w / 2)
  const [a, a2] = TEPKI_POZU[s.h] ?? ['dur', 'kirp']
  const SON = d.at + 60_000
  const ozel: Ozel[] = vur ? [{ t0: d.at + 300, t1: d.at + 1200, a: 'takil' }, { t0: d.at + 1200, t1: SON, a, b: a2 }] : [{ t0: d.at, t1: SON, a, b: a2 }]
  const soz = dilde(s.s)
  const bl = balon(soz, cx * k, (q.y - UST - 6) * k, L.W, k)
  const kisiKutu: Box = { x: (q.x - 4) * k, y: (q.y - UST - 10) * k, w: (q.w + 8) * k, h: (UST + 12 + MASA_UST) * k }
  const kutu = tamKutu(birlestir(kisiKutu, bl), k, L)
  const { gelenler, ...oda } = hamSahne(i)
  const gec = vur && i.motion ? 420 : 0
  const ek = (vur && i.motion ? `<g transform="scale(${k})" shape-rendering="crispEdges">${kirbacCiz(cx + 8, q.y - 12, now, d.at)}</g>` : '') + (gec ? `<g opacity="0" style="animation:gor 60s ${sn(d.at + gec - now)}">${bl.sekil}</g>` : bl.sekil)
  const canli = { now, bellek: b, ozel: new Map([[w.id, ozel]]) }
  const svg = odaYama({ ...oda, kutla: undefined, kisiler: gelenler, canli }, L, { x: kutu.x / k, y: kutu.y / k, w: kutu.w / k, h: kutu.h / k }, ek)

  return { ...kutu, svg: capFps(phaseLock(i.motion ? svg : svg.replace(/infinite/g, '1 paused'), now)), soz, kutular: bl.kutular }
}
const birlestir = (a: Box, b: Box): Box => { const x = Math.min(a.x, b.x); const y = Math.min(a.y, b.y); return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y } }
/** Kutu sanat pikseline oturur ve resmin içinde kalır. */
const tamKutu = (q: Box, k: number, L: OdaPlan): Box => {
  const x = Math.max(0, Math.floor(q.x / k) * k)
  const y = Math.max(0, Math.floor(q.y / k) * k)
  return { x, y, w: Math.min(L.W, Math.ceil((q.x + q.w) / k) * k) - x, h: Math.min(L.H, Math.ceil((q.y + q.h) / k) * k) - y }
}

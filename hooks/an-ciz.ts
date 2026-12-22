// İşten doğan anların, boş odanın küçük oyunlarının ve özel günlerin çizimi. Hepsi bir kez oynar; yazıların altında,
// eşyanın üstünde durur ve ana resmin ışığıyla boyanır.
import type { An } from './anlar'
import type { CanliArac } from './oda-canli'
import { MASA_UST, UFAK, ZEMIN, sebil } from './oda-esya'
import type { DuvarKalem, OdaPlan } from './oda-plan'
import { UST, panoBoy } from './oda-plan'
import { kapiKonum } from './oda-yol'
import { yilbasi } from './olay'
import { type Izgara, bas, iz, izgara, nokta } from './piksel'

/** Konfetinin beş karesi: patlar, açılır, düşer, dağılır. */
const KONFETI_W = 48
const KONFETI_Y = 16
export const konfeti = (kare: number, tohum = 0): Izgara => {
  const g = iz(KONFETI_W, 40)
  const t = [0.35, 0.9, 1.5, 2.2, 3][kare] ?? 3
  for (let i = 0; i < 24; i++) {
    if (kare === 4 && i % 2) continue
    const a = ((i * 137 + tohum * 53) % 360) * (Math.PI / 180)
    const v = 3 + ((i * 7 + tohum) % 10)
    const x = Math.round(KONFETI_W / 2 + Math.cos(a) * v * Math.min(t, 1.7))
    const y = Math.round(KONFETI_Y + Math.sin(a) * v * 0.8 * Math.min(t, 1.3) - 3 * t + 1.6 * t * t)
    const c = 'yrNemC'[i % 6]!
    nokta(g, x, y, c)
    // parçalar dönerken bir enine, bir boyuna görünür
    if ((i + kare) % 2) nokta(g, x + 1, y, c)
    else nokta(g, x, y + 1, c)
    if (i % 2 === 0) { nokta(g, x + 1, y, c); nokta(g, x, y + 1, c); nokta(g, x + 1, y + 1, c) }
  }

  return g
}
export const SUS: Readonly<Record<string, Izgara>> = {
  zil1: izgara(`
.....kk....
....kyyk...
...kyWyYk..
..kyWyyYk..
..kyyyyYk..
.kyyyyyYYk.
kyyyyyyYYYk
kkkkkkkkkkk
...kYk.....
....k......`),
  zil2: izgara(`
....kk.....
...kyyk....
..kyWyYk...
..kyWyyYk..
..kyyyyYk..
.kyyyyyYYk.
kyyyyyyYYYk
kkkkkkkkkkk
.....kYk...
......k....`),
  roket: izgara(`
.....k.....
....krk....
...krrRk...
...kWWwk...
...kWNwk...
...kWWwk...
...kWWwk...
..kkWWwkk..
.kwkWWwkwk.
kwwkWWwkwwk
kkkkkkkkkkk`),
  alev1: izgara(`
.yyy.
.yCy.
..C..`),
  alev2: izgara(`
yyyyy
.yCy.
.CrC.
..r..`),
  duman: izgara(`
.ww..
wWWw.
wWWWw
.www.`),
  hak: izgara(`
....kkk..kkk....
...krrrkkrrrk...
....kkrRRrkk....
.kkkkkkrrkkkkkk.
k11111krrk11111k
k11111krrk11111k
kkkkkkkkkkkkkkkk
k22222krrk22223k
k2WWW2krrk22223k
k2WeW2krrk22223k
k2WWW2krrk22223k
k33333kRRk33333k
.kkkkkkkkkkkkkk.`),
  balon: izgara(`
....kkkkk....
..kkrrrrrkk..
.krrWWrrrrrk.
.krWWrrrrrRk.
krrWrrrrrrrRk
krrrrrrrrrrRk
krrrrrrrrrrRk
krrrrrrrrrRRk
.krrrrrrrRRk.
.kRrrrrrRRRk.
..kkRRRRRkk..
....kkkkk....
.....kRk.....
......k......
......k......
.....k.......
......k......
.......k.....
......w......`),
  kagitTop: izgara(`
.kkk.
kWWwk
kWwWk
kwWwk
.kkk.`),
  cali1: izgara(`
...kkkk...
.kk2a2akk.
.k2a.a2.k.
k.2a2a.a2k
k2.a.2a.2k
k.a22.a2.k
.k2.a2a.k.
.kk2.a.kk.
...kkkk...`),
  cali2: izgara(`
..kkkk....
.k2.2.kkk.
k2.a2a.a.k
k.2.a.2a2k
ka.a22.a.k
k.2a.a2.2k
k2a.2a.a2k
.kka2.akk.
...kkkk...`),
  takke: izgara(`
.......KKK...
.....KKNNNKKK
....KNWNNNKWWK
...KNNNNWNKWWK
..KNNWNNNNNKK.
..KNNNNNWNNK..
.KNWNNNNNNNNK.
KWWWWWWWWWWWWK
.KKKKKKKKKKKK.`),
  kabak: izgara(`
.....kk....
....khk....
.kkkkGkkkk.
kCCAkCCkACk
kCCCCCCCCAk
kCkkCCCkkAk
kCCkCkCkCAk
kCCCCCCCCAk
kACkykykkAk
.kAACCCAAk.
..kkkkkkk..`),
  pasta: izgara(`
....k.k.k....
...krkrkrk...
.kkkkkkkkkkk.
k2222222222Ak
kAk2k2k2k2kAk
.kWWWWWWWWWk.
..kwwwwwwvk..
...kkkkkkk...`),
  disko: izgara(`
.....k.....
.....k.....
...kkkkk...
..kSWnSnk..
.kWnSWSNSk.
.knSWnWSnk.
.kSWnSnWNk.
.knSNWSnSk.
..kSnSNSk..
...kkkkk...`),
  balikKagit: izgara(`
..kkkkk...k.
.kNNNNNk.kNk
kNkNnNnNkNNk
kNNNNnNNNNk.
.kNnNNNNkNNk
..kkkkkk..kk`),
}
/** Rakamlar (3×5): balonun üstündeki sayı. */
const RAKAM: Readonly<Record<string, string>> = { 0: 'WWW|W.W|W.W|W.W|WWW', 1: '.W.|WW.|.W.|.W.|WWW', 5: 'WWW|W..|WWW|..W|WWW' }
export const sayiBalonu = (n: number): Izgara => {
  const g = iz(19, 21)
  const b = SUS.balon!
  // geniş balon: ortası iki kez yazılır
  for (let y = 0; y < b.h; y++) for (let x = 0; x < 19; x++) { const c = b.p[y * b.w + (x < 6 ? x : x < 13 ? 6 : x - 6)]!; if (c && (y < 13 || (x > 5 && x < 13))) nokta(g, x, y, y >= 13 && (x < 8 || x > 11) ? '~' : c) }
  const s = String(n)
  ;[...s].forEach((c, i) => bas(g, 10 - Math.ceil((s.length * 4) / 2) + i * 4, 4, (RAKAM[c] ?? '').split('|')))

  return g
}

/** Duvardaki eşyanın yeri: asıl duvarda ya da dar panelin ikinci panosunda. */
export function duvarYeri(L: OdaPlan, tur: DuvarKalem['tur']): { q: DuvarKalem; y0: number; boy: number } | undefined {
  const a = L.duvar.find(q => q.tur === tur)
  if (a) return { q: a, y0: 5, boy: L.nesneH }
  const p = L.pano?.kalemler.find(q => q.tur === tur)

  return p && { q: p, y0: L.pano!.y + 2, boy: panoBoy(L.k) }
}

const use = (id: string, x: number, y: number): string => `<use href="#${id}" x="${Math.round(x)}" y="${Math.round(y)}"/>`
type Gecis = (ic: string, x0: number, y0: number, x1: number, y1: number, t0: number, sure: number, now: number) => string

/** (cx, cy) noktasında `at` anında patlayan konfeti. */
export function konfetiAt(o: Pick<CanliArac, 'tanim' | 'gorun'>, cx: number, cy: number, at: number, tohum = 0): string {
  let s = ''
  for (let i = 0; i < 5; i++) { const v = o.tanim(`kf${tohum % 3},${i}`, () => konfeti(i, tohum % 3)); s += o.gorun(use(v.id, cx - KONFETI_W / 2, cy - KONFETI_Y), at + i * 170, at + (i + 1) * 170) }

  return s
}

export function anCiz(o: CanliArac, l: readonly An[], gecis: Gecis): void {
  const { L, now, tanim, gorun } = o
  const t = (ad: string) => tanim('su' + ad, () => SUS[ad]!)
  const p = L.yerler[0]!
  const pcx = p.x + Math.floor(p.w / 2)
  /** kişinin masasının ortası; yoksa patronun masası */
  const masa = (kim?: string) => L.yerler.find(q => q.tur === 'masa' && q.kisi?.id === kim) ?? p
  for (const e of l) {
    if (now >= e.at + e.sure) continue
    const { at } = e
    if (e.ad === 'zil') {
      const q = masa(e.kim)
      const cx = q.x + Math.floor(q.w / 2)
      const x = Math.max(6, q.x + 1)
      const y = q.y - 6
      let s = ''
      for (let i = 0; i < 8; i++) s += gorun(use(t(i % 2 ? 'zil2' : 'zil1').id, x, y), at + i * 220, at + (i + 1) * 220)
      o.ust(s + konfetiAt(o, cx, q.y - 14, at + 200, 0) + konfetiAt(o, cx + 6, q.y - 18, at + 1100, 1))
    } else if (e.ad === 'plan') {
      const orta = L.yerler.filter(q => q.tur === 'masa' && q.kisi)
      const uc = [p, orta[0], orta[orta.length - 1]].filter((q, i, d) => q && d.indexOf(q) === i)
      o.ust(uc.map((q, i) => konfetiAt(o, q!.x + q!.w / 2, q!.y - 16, at + i * 350, i) + konfetiAt(o, q!.x + q!.w / 2 + 5, q!.y - 20, at + 1500 + i * 350, i + 1)).join(''))
    } else if (e.ad === 'roket') {
      const q = masa(e.kim)
      const x0 = q.x + q.w - 14
      const y0 = q.y - 9
      const c = L.duvar.find(d => d.tur === 'pencere')
      const cx = c ? c.x + Math.floor(c.w / 2) - 5 : x0
      const cy = c ? 12 : -14
      const r = use(t('roket').id, 0, 0)
      const ates = `<g class="h">${use(t('alev1').id, 3, 11)}${use(t('alev2').id, 3, 11)}</g>`
      let duman = ''
      for (let i = 0; i < 4; i++) duman += gorun(use(t('duman').id, x0 + 3 + ((cx - x0) * i) / 4, y0 + 8 + ((cy - y0) * i) / 4), at + 900 + i * 260, at + 1700 + i * 260)
      // masada bekler, ateşlenir, pencereden çıkar
      o.ust(gorun(use(t('roket').id, x0, y0), at, at + 700) + duman + gecis(r + ates, x0, y0, cx, cy, at + 700, 1300, now))
      if (c) o.duvar(`<svg x="${c.x + 3}" y="8" width="${c.w - 6}" height="${Math.max(8, L.nesneH - 10)}">${gecis(`<g transform="scale(.6)">${r}${ates}</g>`, cx - c.x, 6, cx - c.x + 7, -16, at + 2000, 1400, now)}</svg>`)
    } else if (e.ad === 'koli') {
      const k = kapiKonum(L)
      const x = Math.max(6, Math.min(L.w - 24, k.x - 26))
      const y = L.duvarH + 4
      const v = use(t('hak').id, 0, 0)
      o.ust(gecis(v, x, y - 22, x, y, at, 350, now) + gorun(use(t('hak').id, x, y - 2), at + 350, at + 470) + gorun(use(t('hak').id, x, y), at + 470, at + e.sure) + konfetiAt(o, x + 8, y, at + 420, 2))
    } else if (e.ad === 'su') {
      const d = duvarYeri(L, 'sebil')
      if (!d) continue
      const x = d.q.x + Math.round((d.q.w - 16) / 2)
      const y = d.y0 + d.boy - 24
      let s = ''
      // boşalan sebil dolar, içinde kabarcıklar yükselir
      for (let i = 0; i < 6; i++) { const v = tanim('sb' + (i + 1) * 16, () => sebil((i + 1) * 16)); s += gorun(use(v.id, x, y), at + i * 300, at + (i + 1) * 300) }
      const son = tanim('sb84', () => sebil(84))
      s += gorun(use(son.id, x, y), at + 1800, at + e.sure)
      for (let i = 0; i < 5; i++) s += gecis('<path fill="#E4F7FF" d="M0 0h2v2h-2z"/>', x + 5 + ((i * 3) % 6), y + 9, x + 5 + ((i * 3) % 6), y + 3, at + 1700 + i * 420, 420, now)
      o.duvar(s)
    } else if (e.ad === 'kalabalik') {
      const b = tanim('bl' + e.sayi, () => sayiBalonu(e.sayi ?? 10))
      const kucuk = t('balon')
      const y = p.y - UST
      o.ust(gecis(use(kucuk.id, 0, 0), pcx - 24, y, pcx - 32, 6, at + 200, 4200, now) + gecis(use(kucuk.id, 0, 0), pcx + 12, y + 3, pcx + 20, 4, at + 500, 4300, now) + gecis(use(b.id, 0, 0), pcx - 9, y - 6, pcx - 9, 7, at, 4600, now) + konfetiAt(o, pcx, y, at, 0) + konfetiAt(o, pcx, y - 6, at + 1200, 1))
    }
  }
}

// ---------------------------------------------------------------- özel günler
export type Gun = 'yilbasi' | 'cadilar' | 'nisan1' | 'pi' | 'cuma' | 'cocuk' | 'cumhuriyet'
/** O günün süsü. Ulusal bayramlar yalnız o dilde kutlanır; cuma akşamı iş çıkışında başlar. */
export function gunOf(t: { ay: number; gun: number; hafta: number; h: number }, dil: string): Gun | undefined {
  const { ay, gun } = t
  if (yilbasi(ay, gun)) return 'yilbasi'
  if (dil === 'tr' && ay === 4 && gun === 23) return 'cocuk'
  if (dil === 'tr' && ay === 10 && gun === 29) return 'cumhuriyet'
  if (ay === 10 && gun >= 30) return 'cadilar'
  if (ay === 4 && gun === 1) return 'nisan1'
  if (ay === 3 && gun === 14) return 'pi'
  if (t.hafta === 5 && t.h >= 17) return 'cuma'

  return undefined
}
/** Duvarın üstündeki dizi: her süsün rengi ve biçimi (0: kare flama, 1: üçgen flama). */
const DIZI: Readonly<Partial<Record<Gun, { renk: readonly string[]; uc: 0 | 1 }>>> = {
  cadilar: { renk: ['#F39B4A', '#7E5E9C', '#3A2A33'], uc: 1 }, nisan1: { renk: ['#4FB3E8', '#FFD257', '#93D077'], uc: 1 }, pi: { renk: ['#E6BC86', '#FFFBF0'], uc: 1 },
  cocuk: { renk: ['#E25656', '#FFFBF0'], uc: 1 }, cumhuriyet: { renk: ['#D8323C', '#FFFBF0'], uc: 1 }, cuma: { renk: ['#BDA0DB', '#8FE3FF', '#FFD257', '#FF8FA3'], uc: 0 },
}
export function gunCiz(o: CanliArac, gun: Gun): void {
  const { L, tanim } = o
  const d = DIZI[gun]
  if (d) {
    let ip = 'M6 4'
    const yol = d.renk.map(() => '')
    for (let x = 6, i = 0; x < L.w - 16; x += 11, i++) {
      ip += 'h2v1h7v-1h2'
      yol[i % d.renk.length] += d.uc ? `M${x + 2} 5h7v2h-1v1h-1v1h-1v1h-1v-1h-1v-1h-1v-1h-1z` : `M${x + 4} 6h3v3h-3z`
    }
    const p = d.renk.map((c, i) => `<path fill="${c}" d="${yol[i]}"/>`)
    // cuma ışıkları sırayla yanar; flamalar durur
    o.duvar(`<path d="${ip}" fill="none" stroke="#5A4048"/>${d.uc ? p.join('') : `<g class="s0"><g>${p[0]}${p[2]}</g><g>${p[1]}${p[3]}</g></g>`}`)
  }
  const m = L.yerler[0]!
  const ustu = (ad: string, dx = 9) => { const v = tanim('su' + ad, () => SUS[ad]!); o.parca(m.y + MASA_UST + L.on + 2.3, use(v.id, m.x + m.w - dx - v.w, m.y + 7 - v.h)) }
  if (gun === 'cadilar') ustu('kabak')
  if (gun === 'pi') ustu('pasta')
  if (gun === 'cuma') { const v = tanim('sudisko', () => SUS.disko!); o.duvar(use(v.id, m.x + m.w / 2 - 5, 5)) }
  if (gun === 'nisan1') {
    // birinin sırtına değil, patronun masasına yapıştırılmış kâğıt balık
    const v = tanim('subalikKagit', () => SUS.balikKagit!)
    o.parca(m.y + MASA_UST + L.on + 2.3, use(v.id, m.x + 4, m.y + MASA_UST - 1))
  }
}

// ---------------------------------------------------------------- boş oda
/** Patron kâğıt topu çöpe atar: ilki kaçar, ikincisi girer. */
export function basketCiz(o: CanliArac, at: number, gecis: Gecis): void {
  const { L, now, tanim, gorun } = o
  const m = L.yerler[0]!
  const sag = m.x + m.w + 46 < L.w - 14
  const yon = sag ? 1 : -1
  const cx = sag ? m.x + m.w + 32 : m.x - 42
  const y = m.y + MASA_UST + L.on
  const c = tanim('cop', () => ZEMIN.cop!)
  const tp = tanim('sukagitTop', () => SUS.kagitTop!)
  const ic = use(tp.id, 0, 0)
  const x0 = sag ? m.x + m.w - 12 : m.x + 6
  const at2 = (t0: number, hedef: number, son: number) => gecis(ic, x0, m.y - 8, Math.round((x0 + hedef) / 2), m.y - 26, t0, 380, now) + gecis(ic, Math.round((x0 + hedef) / 2), m.y - 26, hedef, son, t0 + 380, 420, now)
  o.parca(y + 2, gorun(use(c.id, cx, y - 7), at, at + 9000))
  o.ust(at2(at + 900, cx + 16 * yon, y - 2) + gorun(use(tp.id, cx + 16 * yon, y - 2), at + 1700, at + 9000) + at2(at + 3600, cx + 3, y - 9) + konfetiAt(o, cx + 5, y - 14, at + 4400, 2))
}
/** Boş odadan geçen çalı topu. */
export function caliCiz(o: CanliArac, at: number, sure: number, gecis: Gecis): void {
  const { L, now, tanim } = o
  const y = L.yerler[0]!.y + MASA_UST + L.on + 12
  const ic = `<g class="h">${use(tanim('sucali1', () => SUS.cali1!).id, 0, -9)}${use(tanim('sucali2', () => SUS.cali2!).id, 0, -9)}</g>`
  const n = 5
  const en = L.w + 4
  let s = ''
  // sekerek gider
  for (let i = 0; i < n * 2; i++) s += gecis(ic, -14 + (en * i) / (n * 2), i % 2 ? y - 5 : y, -14 + (en * (i + 1)) / (n * 2), i % 2 ? y : y - 5, at + (sure * i) / (n * 2), sure / (n * 2), now)
  o.parca(y, s)
}
export const FINCAN = (n: number): Izgara => {
  const g = iz(12, 5 + (n - 1) * 4)
  for (let i = 0; i < n; i++) bas(g, i % 2 ? 2 : 0, g.h - 5 - i * 4, UFAK.kupa!)

  return g
}
export const ORDEK = izgara(`
...kkkk.....
..kyyyyk....
..kykyyyk...
kkCCyyyyk...
kCCCyyyYk..k
.kkkyyyYkkyk
..kyyyyyyyyk
.kyyyyYYyyYk
.kyyyYYYYyYk
.kYyyyyyyYYk
..kYYYYYYYk.
...kkkkkkk..`)


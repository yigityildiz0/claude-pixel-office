// Dokunulan eşyanın karşılığı: her eşya kendince oynar, art arda dokunuldukça iş büyür. Ana resim yeniden çizilmez;
// kareler dokunma yamasına konur, bir kez oynar ve biter. Ölçüler sanat pikselidir.
import { FINCAN, SUS, duvarYeri, konfeti } from './an-ciz'
import { MASKOTLAR } from './maskotlar'
import { ESYA, SAPKA } from './maskot-ortak'
import { HAYVAN, kediYeri } from './oda-canli'
import { BALON, kapiAcik, saat } from './oda-esya'
import type { DuvarKalem, OdaPlan } from './oda-plan'
import type { Isik } from './oda-renk'
import { type Izgara, type Renkler, YOL_KAY, bas, isikla, iz, izgara, kutu, pano, yol } from './piksel'
import type { EsyaAdi } from './tepki'

/** Eşya tepkisinin süresi: bütün kareler bunun içinde biter. */
export const FILM_MS = 3200
type Kutu = { x: number; y: number; w: number; h: number }
/** `oyna`: eşyanın kendisi kıpırdar (yama odayı o eşya oynarken çizer). */
export type Film = { kutu: Kutu; svg: string; oyna?: { ad: string; x: number; css: string; yer: Kutu } }

const sn = (ms: number): string => `${Math.round(ms) / 1000}s`
export const FILM_CSS = '@keyframes gor{from,to{opacity:1}}@keyframes git{from{transform:translate(var(--a))}to{transform:translate(var(--b))}}@keyframes sal{0%,to{transform:skewX(0)}25%{transform:skewX(-7deg)}75%{transform:skewX(7deg)}}@keyframes yay{0%,to{transform:scale(1)}20%{transform:scale(1.12,.72)}50%{transform:scale(.94,1.14)}75%{transform:scale(1.05,.9)}}@media (prefers-reduced-motion:reduce){*{animation:none!important}}'

/** Kareleri toplar. Hareket kapalıysa tek bir an (DURAN) çizilir. */
const DURAN = 1100
class Sahne {
  private tanim = new Map<Izgara, string>()
  private defs = ''
  private ic = ''
  private x0 = Infinity
  private y0 = Infinity
  private x1 = -Infinity
  private y1 = -Infinity
  private kes?: Kutu
  private at: number
  private now: number
  private hareket: boolean
  private renk: Renkler
  constructor(at: number, now: number, hareket: boolean, renk: Renkler) {
    this.at = at
    this.now = now
    this.hareket = hareket
    this.renk = renk
  }
  private sinir(x: number, y: number, w: number, h: number): void {
    const c = this.kes
    if (c) { x = c.x; y = c.y; w = c.w; h = c.h }
    this.x0 = Math.min(this.x0, x); this.y0 = Math.min(this.y0, y); this.x1 = Math.max(this.x1, x + w); this.y1 = Math.max(this.y1, y + h)
  }
  private use(g: Izgara, renk?: Renkler): string {
    let id = this.tanim.get(g)
    if (!id) { this.tanim.set(g, (id = 'h' + this.tanim.size)); this.defs += `<g id="${id}" transform="${YOL_KAY}">${yol(g, renk ?? this.renk)}</g>` }

    return `<use href="#${id}"/>`
  }
  /** [t0, t1) arasında (x, y)'de görünür. */
  koy(g: Izgara, x: number, y: number, t0: number, t1: number, renk?: Renkler): void {
    this.sinir(x, y, g.w, g.h)
    const s = `<g transform="translate(${x} ${y})">${this.use(g, renk)}</g>`
    if (!this.hareket) { if (t0 <= DURAN && DURAN < t1) this.ic += s } else this.ic += `<g opacity="0" style="animation:gor ${sn(t1 - t0)} ${sn(this.at + t0 - this.now)}">${s}</g>`
  }
  /** Kareler sırayla döner, her biri `dt` ms. */
  don(l: readonly Izgara[], x: number, y: number, t0: number, t1: number, dt: number): void {
    for (let t = t0, i = 0; t < t1; t += dt, i++) this.koy(l[i % l.length]!, x, y, t, Math.min(t1, t + dt))
  }
  /** (x0, y0)'dan (x1, y1)'e adım adım gider. */
  git(g: Izgara, x0: number, y0: number, x1: number, y1: number, t0: number, sure: number, renk?: Renkler): void {
    this.sinir(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0) + g.w, Math.abs(y1 - y0) + g.h)
    const s = this.use(g, renk)
    if (!this.hareket) { if (t0 <= DURAN && DURAN < t0 + sure) { const u = (DURAN - t0) / sure; this.ic += `<g transform="translate(${Math.round(x0 + (x1 - x0) * u)} ${Math.round(y0 + (y1 - y0) * u)})">${s}</g>` } return }
    const n = Math.max(1, Math.min(Math.round(Math.hypot(x1 - x0, y1 - y0)), Math.round(sure * 0.03)))
    const T = `${sn(sure)} ${sn(this.at + t0 - this.now)}`
    this.ic += `<g opacity="0" style="--a:${Math.round(x0)}px,${Math.round(y0)}px;--b:${Math.round(x1)}px,${Math.round(y1)}px;animation:gor ${T},git ${T} steps(${n}) both">${s}</g>`
  }
  /** Yay çizerek zıplar: `boy` kadar yükselir. */
  zipla(g: Izgara, x0: number, y0: number, x1: number, y1: number, boy: number, t0: number, sure: number, renk?: Renkler): void {
    const xo = Math.round((x0 + x1) / 2)
    const yo = Math.min(y0, y1) - boy
    this.git(g, x0, y0, xo, yo, t0, sure / 2, renk)
    this.git(g, xo, yo, x1, y1, t0 + sure / 2, sure / 2, renk)
  }
  /** Bir tabanın arkasından yükselir, bakar, iner. */
  yuksel(l: readonly Izgara[], x: number, taban: number, t0: number, t1: number): void {
    const [g] = l as [Izgara]
    const parca = [1 / 3, 2 / 3].map(u => ust(g, Math.max(1, Math.round(g.h * u))))
    parca.forEach((q, i) => { this.koy(q, x, taban - q.h, t0 + i * 120, t0 + (i + 1) * 120); this.koy(q, x, taban - q.h, t1 - (i + 1) * 120, t1 - i * 120) })
    this.don(l, x, taban - g.h, t0 + 240, t1 - 240, 300)
  }
  /** `yap` içindekiler yalnız bu kutunun içinde görünür. */
  icinde(c: Kutu, yap: () => void): void {
    const once = this.ic
    this.ic = ''
    this.kes = c
    yap()
    this.kes = undefined
    this.ic = `${once}<svg x="${c.x}" y="${c.y}" width="${c.w}" height="${c.h}" viewBox="${c.x} ${c.y} ${c.w} ${c.h}">${this.ic}</svg>`
  }
  konfeti(cx: number, cy: number, t0: number): void {
    for (let i = 0; i < 5; i++) { const g = konfeti(i); this.koy(g, Math.round(cx - g.w / 2), cy - 16, t0 + i * 170, t0 + (i + 1) * 170) }
  }
  film(oyna?: Film['oyna']): Film | undefined {
    if (this.x1 < this.x0) return undefined

    return { kutu: { x: this.x0, y: this.y0, w: this.x1 - this.x0, h: this.y1 - this.y0 }, svg: `<defs>${this.defs}</defs>${this.ic}`, ...(oyna ? { oyna } : {}) }
  }
}
const ust = (g: Izgara, h: number): Izgara => ({ w: g.w, h, p: g.p.slice(0, g.w * h) })
/** Izgaranın bir dikdörtgeni. */
const parcaOf = (g: Izgara, x: number, y: number, w: number, h: number): Izgara => { const o = iz(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) o.p[j * w + i] = g.p[(y + j) * g.w + x + i] ?? ''; return o }
const nok = (c: string, w = 1, h = 1): Izgara => kutu(iz(w, h), 0, 0, w, h, c)

const R: Readonly<Record<string, Izgara>> = {
  buhar1: izgara(`
.w...
..w..
..w.w
.w..w
w..w.`),
  buhar2: izgara(`
..w..
.w..w
.w..w
..w..
...w.`),
  penguen1: izgara(`
...kkkkk...
..kDDDDDk..
.kDWWDWWDk.
.kDWkWkWDk.
.kDWCCCWDk.
kDDWWWWWDDk
kDkWWWWWkDk
kDkWWWWWkDk
.kkWWWWWkk.
..kkCkCkk..`),
  penguen2: izgara(`
...kkkkk...
..kDDDDDk..
kkDWWDWWDkk
kDDWkWkWDDk
.kDWCCCWDk.
..kWWWWWk..
..kWWWWWk..
..kWWWWWk..
..kWWWWWk..
..kkCkCkk..`),
  balik: izgara(`
..kkkk..k
.kCCCCkkC
kCkCWCCCC
kCCCCCkkC
.kkkkk..k`),
  baliks: izgara(`
.CC.C
CkCCC
.CC.C`),
  yem: nok('y'),
  damla: izgara(`
.n.
nWn
.n.`),
  denizalti: izgara(`
......kk.....
......kSk....
.....kkkk....
..kkkyyyykkk.
.kyyyyyyyyyyk
kynnyynnyynnk
kYYYYYYYYYYYk
.kkkkkkkkkkk.`),
  tomurcuk: izgara(`
.r.
rmr
.G.`),
  cicek: izgara(`
..rr...
.rrr.rr
.rryyrr
..ryyr.
.rrrrr.
.rr.rr.`),
  kelebek1: izgara(`
NN...NN
NnNkNnN
.NNkNN.
..mkm..
.mm.mm.`),
  kelebek2: izgara(`
..N.N..
..NkN..
..NkN..
..mkm..
...k...`),
  isik: nok('e', 5, 2),
  sonuk: nok('x', 5, 2),
  buyukDuman: izgara(`
...www....
.wwWWWww..
wWWWWWWWw.
wWWWWWWWWw
.wWWWWWWw.
..wwWWww..
....ww....`),
  kitap1: izgara(`
kkkkkkk
krrrrWk
krrrrWk
kkkkkkk`),
  kitap2: izgara(`
kkkkkkk
kTTTTWk
kTTTTWk
kkkkkkk`),
  kitapAcik: izgara(`
.kkk.kkk.
kWWWkWWWk
kWxWkWxWk
kkkkkkkkk`),
  para1: izgara(`
.kkkk.
kyyyYk
kyWyYk
kyyyYk
.kkkk.`),
  para2: izgara(`
..kk..
..kyk.
..kyk.
..kyk.
..kk..`),
  pizza: izgara(`
.kkkkkkkkkkkkk.
kWWWWWWWWWWWWWk
kWrrWWCCCWWrrWk
kWWWWCyryCWWWWk
kWrrWWCCCWWrrWk
kvvvvvvvvvvvvvk
.kkkkkkkkkkkkk.`),
  ses1: izgara(`
.k.
k..
.k.`),
  ses2: izgara(`
..k
.k.
k..
.k.
..k`),
  bilet: izgara(`
kkkkkkkkk
kWWWWWWWk
kWWWrWWWk
kWWrrWWWk
kWWWrWWWk
kWWWrWWWk
kWWrrrWWk
kwWwWwWwk
kkkkkkkkk`),
  fare1: izgara(`
.......kk.
k..kkkkSSk
.kkSSSSSkk
..kSSSSSka
...k.k.k..`),
  fare2: izgara(`
.......kk.
.k.kkkkSSk
k.kSSSSSkk
.kkSSSSSka
..k...k...`),
  peynir: izgara(`
...kk.
.kkyyk
kyyYyk
kyYyyk
kkkkkk`),
  kuyruklu: izgara(`
.........n
......nnn.
....nww...
.WWww.....
WWWW......
.WW.......`),
  bulut: izgara(`
.....wwww.......
...wwWWWWww.....
..wWWWWWWWWwww..
.wWWWWWWWWWWWWw.
wWWWWWWWWWWWWWWw
.wwwwwwwwwwwwww.`),
  sicakBalon: izgara(`
...kkkkk...
.kkryWyrkk.
kryrWWWryrk
kryrWWWryrk
kryrWWWryrk
.kryrWryrk.
..kryWyrk..
...kkkkk...
...k...k...
...kkkkk...
...k222k...
....kkk....`),
  guguk1: izgara(`
kkkkkkkkk
k5555555k
k55yyy55k
k5yykyCCk
k5yyyy55k
k22222222
kkkkkkkkk`),
  guguk2: izgara(`
kkkkkkkkk....
k5555555k....
k5555yyyy....
k555yyyyyky..
k5yyyyyyyyCCC
k222yyyyyy...
kkkkkkkkk....`),
  yaprak: izgara(`
kkkkkkk
krrrrrk
kWWWWWk
kWxxWWk
kWWWxWk
kWWWWWk
kkkkkk.`),
  salyangoz1: izgara(`
...kkkk....
..kCAACk.k.
.kCAkACkkgk
.kCACCCkgkk
kgggggggggk
.kkkkkkkkk.`),
  salyangoz2: izgara(`
...kkkk....
..kCAACk..k
.kCAkACkkgk
.kCACCCkggk
.kggggggggk
..kkkkkkkk.`),
  kalp: izgara(`
.kk.kk.
krrkrrk
krWrrRk
.krrRk.
..kRk..
...k...`),
  yumak: izgara(`
..kkkk..
.kNnNNk.
kNNnNBNk
kNnNnNNk
kBNNnNBk
.kNBNNk.
..kkkk..`),
  minikTac: izgara(`
k..k..k
kykykyk
kyyryyk
kkkkkkk`),
  nota: izgara(`
.kkkk
.k..k
.k..k
kk.kk
kk.kk`),
}
/** Tahtanın köşesine çizilenler; satırları sırayla belirir. */
const KARALAMA = [
  izgara(`
.NNNNN.
N.....N
N.N.N.N
N.....N
N.N.N.N
N..N..N
.NNNNN.`),
  izgara(`
r.....r
rr...rr
rrrrrrr
r.r.r.r
rrrrrrr
.rr.rr.
..rrr..`),
  izgara(`
.mm.mm.
mmmmmmm
mmmmmmm
.mmmmm.
..mmm..
...m...`),
  izgara(`
...h...
..hhh..
..h.h..
..hhh..
.hhhhh.
.h.h.h.
...h...`),
]
/** Atari ekranı (14×7): işgalciler iner, gemi kaçar, ateş eder. */
const oyunKaresi = (i: number): Izgara => {
  const g = kutu(iz(14, 7), 0, 0, 14, 7, 'x')
  const s = i % 4 < 2 ? i % 4 : 4 - (i % 4)
  for (let q = 0; q < 3; q++) if (i < 6 + q * 2) bas(g, 1 + q * 4 + s, 1 + (i > 7 ? 1 : 0), ['e.e', 'eee'])
  else if (i === 6 + q * 2) bas(g, 1 + q * 4 + s, 1, ['F.F', '.F.'])
  const x = 2 + ((i * 3) % 9)
  bas(g, x, 5, ['.n.', 'nnn'])
  kutu(g, x + 1, 4 - (i % 3), 1, 1, 'W')

  return g
}
const buzIci = (): Izgara => {
  const g = iz(19, 29)
  pano(g, 0, 0, 19, 29, 'k', 'L')
  for (const y of [8, 17]) kutu(g, 1, y, 17, 1, 'S')
  bas(g, 2, 4, ['.rr..gg', 'rrr.gGg', 'rrr.GGg']); bas(g, 12, 3, ['.NN.', '.NN.', 'NNNN', 'NWWN', 'NNNN'])
  kutu(g, 1, 1, 17, 1, 'W')

  return g
}
/** Kitaplığın arkasındaki geçit: karanlık, iki göz bakar. */
const gecitOf = (w: number, goz: boolean): Izgara => {
  const g = iz(w, 27)
  pano(g, 0, 0, w, 28, 'k', 'x')
  if (w > 12) { kutu(g, 2, 21, w - 4, 2, 'd'); kutu(g, 3, 24, w - 6, 2, 'D'); if (goz) { kutu(g, w / 2 - 4, 10, 2, 2, 'F'); kutu(g, w / 2 + 2, 10, 2, 2, 'F') } }

  return g
}

/** Art arda dokununca çıkan özel an; seyrekçe yinelenir, arada eşya yine kendi hâline döner. */
export type OzelAn = 'penguen' | 'denizalti' | 'kelebek' | 'kapatac' | 'rekor' | 'gecit' | 'fare' | 'balik' | 'gok' | 'guguk' | 'pizza' | 'kedi'
const ESIK: Readonly<Partial<Record<EsyaAdi, readonly [number, OzelAn]>>> = {
  mutfak: [4, 'penguen'], akvaryum: [5, 'denizalti'], bahce: [6, 'kelebek'], sunucu: [3, 'kapatac'], oyun: [7, 'rekor'], arsiv: [5, 'gecit'], depo: [3, 'fare'], su: [4, 'balik'], pencere: [4, 'gok'], saat: [3, 'guguk'], kapi: [4, 'pizza'], kedi: [10, 'kedi'],
}
export const ozelAn = (ad: EsyaAdi, n: number): OzelAn | undefined => { const e = ESIK[ad]; return e && n >= e[0] && (n - e[0]) % 3 === 0 ? e[1] : undefined }

const DUVAR_TURU: Readonly<Partial<Record<EsyaAdi, DuvarKalem['tur']>>> = { depo: 'erzak', su: 'sebil', saat: 'saat', takvim: 'cizelge', tahta: 'tahta', kapi: 'kapi' }

export type FilmGirdisi = { kutla?: boolean; kirbac?: boolean; L: OdaPlan; hedef: string; n: number; at: number; now: number; hareket: boolean; isik: Isik; gece: boolean; saat: { h: number; m: number } }
/** Dokunulan eşyanın oynayan resmi; kendi hareketi olmayan yer için yoktur. */
export function esyaFilmi(i: FilmGirdisi): Film | undefined {
  const { L, n } = i
  const [ad, xs, alt] = i.hedef.slice(5).split('#') as [EsyaAdi, string, string?]
  const X = Number(xs)
  const s = new Sahne(i.at, i.now, i.hareket, i.isik.esya)
  const ozel = ozelAn(ad, n)
  const e = L.esyalar.find(q => q.x === X && (alt === undefined || q.y === Number(alt)))
  const Y = e ? e.y - e.h : 0
  const g = (k: string): Izgara => R[k]!
  if (i.kutla) s.konfeti(e ? e.x + e.w / 2 : Number.isFinite(X) ? X + 12 : L.w / 2, e ? Y : 24, 150)
  const oyna = (css: string): Film['oyna'] | undefined => (e && i.hareket ? { ad: e.ad, x: e.x, css, yer: { x: e.x - 5, y: Y - 5, w: e.w + 10, h: e.h + 7 } } : undefined)
  const d = DUVAR_TURU[ad] ? duvarYeri(L, DUVAR_TURU[ad]!) : undefined

  switch (ad) {
    case 'mutfak': {
      if (!e) return undefined
      if (e.ad === 'buzdolabi') {
        s.koy(buzIci(), X, Y, 100, 2900)
        if (ozel) s.don([g('penguen1'), g('penguen2')], X + 4, Y + 18, 300, 2800, 350)
        break
      }
      s.don([g('buhar1'), g('buhar2')], X + 6, Y - 6, 0, 2800, 260)
      s.don([nok('c', 1, 2), nok('4', 1, 2)], X + 8, Y + 7, 0, 1500, 150)
      // her dokunuşta makinenin üstüne bir fincan daha
      const kule = Math.min(4, n)
      if (kule > 1) s.koy(FINCAN(kule - 1), X + 1, Y - FINCAN(kule - 1).h + 1, 0, 900)
      s.git(FINCAN(1), X + 1, Y - 24, X + 1, Y - FINCAN(kule).h + 1, 500, 400)
      s.koy(FINCAN(kule), X + 1, Y - FINCAN(kule).h + 1, 900, 3100)
      if (ozel) s.yuksel([g('penguen1'), g('penguen2')], X + e.w - 14, Y + 14, 300, 3000)
      break
    }
    case 'toplanti': {
      if (!e) return undefined
      const b = BALON.dusunuyor
      for (let q = 0; q < 6; q++) s.koy(b, X + [6, 38, 22][q % 3]!, Y - 7 + (q % 2) * 3, q * 480, (q + 1) * 480 + 160)
      if (n >= 3) { s.git(SUS.pasta!, X + 24, Y - 14, X + 24, Y + 8, 0, 350); s.koy(SUS.pasta!, X + 24, Y + 8, 350, 3100) }
      break
    }
    case 'arsiv': {
      if (!e) return undefined
      if (ozel) {
        const cx = X + Math.floor(e.w / 2)
        ;[4, 10, 18].forEach((w, q) => { s.koy(gecitOf(w, false), cx - w / 2, Y + 7, q * 160, (q + 1) * 160); s.koy(gecitOf(w, false), cx - w / 2, Y + 7, 3040 - q * 160, 3200 - q * 160) })
        s.don([gecitOf(18, true), gecitOf(18, true), gecitOf(18, false)], cx - 9, Y + 7, 480, 2720, 280)
        break
      }
      for (let q = 0; q < Math.min(5, n); q++) {
        const kx = X + 5 + ((q * 17) % (e.w - 14))
        const ky = Y + 7 + (q % 2) * 8
        const t = q * 260
        s.git(g(q % 2 ? 'kitap2' : 'kitap1'), kx, ky, kx + 2, e.y - 3, t, 420)
        s.koy(g(q % 3 === 2 ? 'kitap1' : 'kitapAcik'), kx + 1, e.y - 3, t + 420, 3100)
      }
      break
    }
    case 'bahce': {
      if (!e) return undefined
      const cx = X + Math.floor(e.w / 2)
      if (n === 2) s.koy(g('tomurcuk'), cx - 1, Y - 1, 500, 3100)
      if (n >= 3) { s.koy(g('tomurcuk'), cx - 1, Y - 1, 0, 500); s.koy(g('cicek'), cx - 3, Y - 2, 500, 3100) }
      if (n >= 4) s.koy(g('cicek'), X + 1, Y + 3, 800, 3100)
      if (n >= 5) s.koy(g('cicek'), X + e.w - 8, Y + 4, 1100, 3100)
      if (ozel) {
        const yer: readonly (readonly [number, number])[] = [[cx + 16, Y - 14], [cx + 4, Y - 9], [cx - 14, Y - 12], [cx - 6, Y - 5], [cx - 3, Y - 6]]
        yer.forEach(([a, b], q) => s.don([g('kelebek1'), g('kelebek2')], a, b, 200 + q * 560, 200 + (q + 1) * 560, 140))
      }
      if (n < 2) s.git(nok('G', 2, 1), cx + 5, Y + 6, cx + 11, e.y - 1, 300, 1300)
      return s.film(oyna('transform-box:fill-box;transform-origin:50% 100%;animation:sal .7s steps(4) 3'))
    }
    case 'sunucu': {
      if (!e) return undefined
      if (e.ad === 'testTezgahi') {
        for (let q = 0; q < 6; q++) s.git(g('damla'), X + 7 + (q % 3) * 3, Y + 2, X + 5 + ((q * 5) % 9), Y - 12, q * 260, 900)
        if (n >= 3) { s.koy(g('buyukDuman'), X + 4, Y - 6, 1700, 2100); s.koy(g('buyukDuman'), X + 6, Y - 12, 2100, 2900) }
        break
      }
      for (let c = 0; c * 17 + 16 <= e.w; c++) {
        if (ozel) {
          // hepsi söner, bir an sessizlik, sırayla yanar
          for (let r = 0; r < 6; r++) { s.koy(g('sonuk'), X + c * 17 + 10, Y + 9 + r * 4, 200, 1500 + r * 160); s.koy(g('isik'), X + c * 17 + 10, Y + 9 + r * 4, 1500 + r * 160, 3100) }
        } else for (let q = 0; q < 4; q++) s.git(g('isik'), X + c * 17 + 10, Y + 9, X + c * 17 + 10, Y + 29, q * 520 + c * 120, 480)
      }
      if (n >= 2) for (let q = 0; q < 3; q++) s.git(g('buyukDuman'), X + 6 + q * 8, Y - 5, X + 4 + q * 9, Y - 16, 400 + q * 450, 900)
      break
    }
    case 'oyun': {
      if (!e) return undefined
      if (e.ad === 'atari') {
        s.don(Array.from({ length: 12 }, (_, q) => oyunKaresi(q)), X + 3, Y + 5, 0, 3000, n >= 3 ? 130 : 230)
        if (n >= 3) { s.don([g('para1'), g('para2')], X + 7, Y - 8, 200, 1400, 150) }
      } else {
        const sure = n >= 3 ? 230 : 420
        const top = nok('W', 2, 2)
        s.koy(nok('E', 2, 3), X + 21, Y + 7, 0, 3100)
        const son = n >= 5 ? 2200 : 3000
        let q = 0
        for (let t = 0; t + sure <= son; t += sure, q++) s.zipla(top, q % 2 ? X + 46 : X + 13, Y + 8, q % 2 ? X + 13 : X + 46, Y + 8, 7, t, sure)
        // uzayan maçta top masadan kaçar
        if (n >= 5) { s.zipla(top, q % 2 ? X + 46 : X + 13, Y + 8, q % 2 ? X - 3 : X + 62, e.y - 2, 12, q * sure, 500) }
      }
      if (ozel) s.konfeti(X + e.w / 2, Y, 300)
      break
    }
    case 'akvaryum': {
      if (!e) return undefined
      if (ozel) {
        s.git(g('denizalti'), X + 2, Y + 6, X + 21, Y + 6, 100, 2900)
        break
      }
      for (let q = 0; q < Math.min(3, n); q++) {
        const t = q * 800
        const [a, b] = q % 2 ? [X + 22, X + 6] : [X + 6, X + 22]
        s.don([g('damla')], a + 2, Y - 3, t, t + 160, 160)
        s.zipla(g('balik'), a, Y - 1, b, Y - 1, 11, t + 60, 760)
        s.don([g('damla')], b + 3, Y - 3, t + 800, t + 960, 160)
      }
      if (n >= 2) for (let q = 0; q < 6; q++) s.git(g('yem'), X + 5 + ((q * 11) % 26), Y + 1, X + 6 + ((q * 11) % 26), Y + 14, 200 + q * 180, 1700)
      break
    }
    case 'koltuk': {
      if (!e) return undefined
      if (n >= 3) { s.zipla(g('para1'), X + e.w / 2 - 3, Y + 2, X + e.w / 2 + 6, e.y - 4, 16, 250, 800); s.koy(g('para1'), X + e.w / 2 + 6, e.y - 4, 1050, 3100) } else s.don([g('nota')], X + e.w - 3, Y - 6, 200, 1400, 1200)
      return s.film(oyna('transform-box:fill-box;transform-origin:50% 100%;animation:yay .5s steps(5) 3'))
    }
    case 'kedi': {
      const c = kediYeri(L)
      if (!c) return undefined
      const [bx, by] = c.uyur ? [c.x + 9, c.y - 9] : [c.x + 1, c.y - 14]
      for (let q = 0; q < Math.min(3, n); q++) s.git(g('kalp'), bx + 2 + (q % 2 ? 5 : -3), by - 4, bx + 4 + (q % 2 ? 8 : -6), by - 18, q * 600, 1300)
      if (n >= 5 && !ozel) { s.git(g('yumak'), c.x + c.w + 22, c.y - 6, c.x + c.w - 1, c.y - 6, 100, 1100); s.koy(g('yumak'), c.x + c.w - 1, c.y - 6, 1200, 3100) }
      if (ozel) s.koy(g('minikTac'), bx + (c.uyur ? 1 : 1), by - 3, 0, 3100)
      break
    }
    case 'bekleyen': {
      const b = L.bankolar[0]!
      const zx = b.x + 3
      const zy = b.y + 1
      s.don([g('ses2'), g('ses1')], zx - 4, zy - 1, 0, 1400, 170)
      s.don([aynala(g('ses2')), aynala(g('ses1'))], zx + 8, zy - 1, 0, 1400, 170)
      if (n >= 3) { s.yuksel([g('bilet')], b.x + Math.floor(b.w / 2) - 4, b.y + 2, 500, 3100) }
      break
    }
    case 'kapi': {
      if (!d) return undefined
      const boy = L.nesneH + L.yaziH + 1
      const kx = d.q.x
      s.koy(kapiAcik(boy), kx, 7, 0, 3000)
      // merak eden biri başını uzatır; her seferinde başkası
      const kim = (['llama', 'qwen', 'kimi', 'deepseek', 'grok', 'glm'] as const)[Math.floor(i.at / 1000 + n) % 6]!
      const M = MASKOTLAR[kim]
      const renk: Renkler = Object.fromEntries(Object.entries(M.renk).map(([a, b]) => [a, isikla(b, i.isik.figur)]))
      const f = M.ciz('dur')
      const f2 = M.ciz('kirp')
      const h = Math.min(boy - 12, f.h)
      const y = 7 + boy - h
      ;[5, 10].forEach((w, q) => { const a = parcaOf(f, 8, 0, w, h); s.koy(a, kx + 24 - w, y, 250 + q * 130, 380 + q * 130, renk); s.koy(a, kx + 24 - w, y, 2700 - q * 130, 2830 - q * 130, renk) })
      const a = parcaOf(f, 8, 0, 14, h)
      const b = parcaOf(f2, 8, 0, 14, h)
      for (let t = 510, q = 0; t < 2570; t += 412, q++) s.koy(q % 3 === 1 ? b : a, kx + 10, y, t, t + 412, renk)
      if (ozel) { s.git(g('pizza'), kx + 4, 7 + boy - 9, kx - 4, 7 + boy + 1, 900, 500); s.koy(g('pizza'), kx - 4, 7 + boy + 1, 1400, 3100); s.don([g('buhar1'), g('buhar2')], kx + 1, 7 + boy - 5, 1400, 3100, 260) }
      break
    }
    case 'depo': {
      if (!d) return undefined
      const x = d.q.x + Math.round((d.q.w - 42) / 2)
      const y = d.y0 + Math.max(2, Math.floor((d.boy - 25) / 2))
      const fare = [g('fare1'), g('fare2')]
      if (ozel) {
        s.koy(g('peynir'), x + 24, y - 4, 0, 1900)
        for (let q = 0; q < 4; q++) s.git(fare[q % 2]!, x + q * 3.5, y - 4, x + (q + 1) * 3.5, y - 4, q * 180, 180)
        s.don(fare, x + 14, y - 4, 720, 1900, 260)
        s.git(fare[0]!, x + 14, y - 4, x + 32, y - 4, 1900, 700)
      } else for (let q = 0; q < 10; q++) s.git(fare[q % 2]!, x + q * 3.2, y - 4, x + (q + 1) * 3.2, y - 4, 200 + q * 130, 130)
      break
    }
    case 'su': {
      if (!d) return undefined
      const x = d.q.x + Math.round((d.q.w - 16) / 2)
      const y = d.y0 + d.boy - 24
      for (let q = 0; q < 4 + Math.min(4, n * 2); q++) s.git(nok('W', q % 3 ? 1 : 2, q % 3 ? 1 : 2), x + 4 + ((q * 5) % 7), y + 10, x + 4 + ((q * 5) % 7), y + 3, q * 260, 700)
      if (ozel) for (let q = 0; q < 4; q++) s.git(q % 2 ? aynala(g('baliks')) : g('baliks'), q % 2 ? x + 3 : x + 8, y + 6 + (q % 2), q % 2 ? x + 8 : x + 3, y + 6 + (q % 2), q * 760, 760)
      break
    }
    case 'pencere': {
      const q = L.duvar.find(p => p.tur === 'pencere' && p.x === X)
      if (!q) return undefined
      const c = { x: q.x + 3, y: 11, w: q.w - 6, h: Math.max(8, L.nesneH - 13) }
      s.icinde(c, () => {
        if (ozel) s.git(g('sicakBalon'), c.x - 6, c.y + 5, c.x + c.w - 6, c.y, 0, 3100)
        else if (i.gece) for (let p = 0; p < Math.min(4, n + 1); p++) s.git(g('kuyruklu'), c.x + c.w - 4 - p * 7, c.y - 5, c.x - 8 - p * 5, c.y + c.h - 4, p * 620, 520)
        else {
          for (let p = 0; p < Math.min(3, n); p++) for (let t = 0; t < 6; t++) s.git(HAYVAN[t % 2 ? 'kus2' : 'kus1']!, c.x + c.w - (t * (c.w + 9)) / 6 + p * 9, c.y + 3 + p * 4, c.x + c.w - ((t + 1) * (c.w + 9)) / 6 + p * 9, c.y + 3 + p * 4, p * 300 + t * 330, 330)
          s.git(g('bulut'), c.x - 14, c.y + 1, c.x + Math.round(c.w * 0.6), c.y + 1, 0, 3100)
        }
      })
      break
    }
    case 'saat': {
      if (!d) return undefined
      const x = d.q.x + Math.round((d.q.w - 15) / 2)
      const y = d.y0 + 4 + Math.floor((d.boy - 22) / 2)
      for (let q = 0; q < 14; q++) s.koy(saat(i.saat.h + q / 2, (i.saat.m + q * 13) % 60), x, y, q * 130, (q + 1) * 130)
      if (ozel) for (let q = 0; q < 3; q++) { s.koy(g('guguk1'), x + 3, y - 4, q * 900, q * 900 + 300); s.koy(g('guguk2'), x + 3, y - 4, q * 900 + 300, (q + 1) * 900) }
      break
    }
    case 'takvim': {
      if (!d) return undefined
      if (n >= 3) { for (let q = 0; q < 8; q++) s.git(g(q % 2 ? 'salyangoz2' : 'salyangoz1'), d.q.x + 4 + q * 4, d.y0 + d.boy - 12, d.q.x + 8 + q * 4, d.y0 + d.boy - 12, q * 380, 380); break }
      for (let q = 0; q < n; q++) { const x = d.q.x + 10 + q * 14; s.git(g('yaprak'), x, d.y0 + 5, x + 9, d.y0 + d.boy - 2, q * 400, 700); s.git(g('yaprak'), x + 9, d.y0 + d.boy - 2, x - 3, d.y0 + d.boy + 14, q * 400 + 700, 800) }
      break
    }
    case 'tahta': {
      if (!d) return undefined
      const c = KARALAMA[(n - 1) % KARALAMA.length]!
      const x = d.q.x + d.q.w - 12
      const y = d.y0 + d.boy - 13
      s.koy(nok('W', 9, 8), x - 1, y - 1, 0, 3100)
      for (let q = 1; q < c.h; q++) s.koy(ust(c, q), x, y, q * 130, (q + 1) * 130)
      s.koy(c, x, y, c.h * 130, 3100)
      break
    }
    default:
      return undefined
  }

  // kırbaç yerdeki eşyayı sarsar
  return s.film(i.kirbac ? oyna('transform-box:fill-box;transform-origin:50% 100%;animation:sal .4s steps(4) .32s 3') : undefined)
}
function aynala(g: Izgara): Izgara { return bas(iz(g.w, g.h), 0, 0, g, { ayna: true }) }

// ---------------------------------------------------------------- kişinin yanına eklenenler
const FISKIYE = [izgara(`
.....n.....
..n..N..n..
.nN..N..Nn.
nN..NNN..Nn
n....N....n
.....N.....
.....N.....`), izgara(`
..n.....n..
.n...N...n.
n..n.N.n..n
...N.N.N...
....NNN....
.....N.....
.....N.....`)]
const PARILTI = [izgara(`
...y...
...y...
..yWy..
yyWWWyy
..yWy..
...y...
...y...`), izgara(`
.......
...y...
...W...
.yWWWy.
...W...
...y...
.......`)]
const TAC = SAPKA.tac!
/** Kişinin hareketine eşlik eden küçük resimler: fıskiye, parıltı, alev; düşen taç ve yeni sürprizin konfetisi. */
export function kisiFilmi(o: { cx: number; bas: number; masa: number; ek?: 'su' | 'parilti' | 'alev' | 'kalp'; tac: boolean; kutla: boolean; at: number; now: number; hareket: boolean; isik: Isik }): Film | undefined {
  const s = new Sahne(o.at, o.now, o.hareket, o.isik.esya)
  const { cx, bas: ust0, masa } = o
  if (o.ek === 'su') s.don(FISKIYE, cx - 5, ust0 - 8, 0, 3100, 200)
  if (o.ek === 'parilti') [[-22, 0], [16, -6], [-12, -10], [19, 8]].forEach(([x, y], i) => s.don(PARILTI, cx + x!, ust0 + y!, i * 200, 3100 - i * 150, 260))
  if (o.ek === 'alev') { s.don([SUS.alev1!, SUS.alev2!], cx - 7, masa - 5, 200, 3000, 130); s.don([SUS.alev2!, SUS.alev1!], cx + 3, masa - 5, 200, 3000, 130); for (let i = 0; i < 4; i++) s.git(SUS.duman!, cx + (i % 2 ? 8 : -12), masa - 5, cx + (i % 2 ? 18 : -22), masa - 1, 200 + i * 600, 700) }
  if (o.tac) {
    const renk: Renkler = Object.fromEntries(Object.entries(ESYA).map(([a, b]) => [a, isikla(b, o.isik.figur)]))
    const x = cx - Math.floor(TAC.w / 2)
    const y = ust0 - TAC.h + 1
    // sallanır, masaya düşer, bir süre durur, yerine konur
    s.zipla(TAC, x, y, x + 20, masa - 1, 6, 350, 500, renk)
    s.koy(TAC, x + 20, masa - 1, 850, 1900, renk)
    s.zipla(TAC, x + 20, masa - 1, x, y, 8, 1900, 600, renk)
  }
  if (o.kutla) s.konfeti(cx, ust0 - 4, 150)

  return s.film()
}

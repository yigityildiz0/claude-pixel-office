// Odadaki küçük anlar: kedi, kuş, yağmur ve kar, kâğıt uçak, robot süpürge, uzay gemisi, yılbaşı ışıkları, sohbet
// ve bakışma. Hepsi bir kez oynayan pencerelerdir; olay bitince resim durgundur, yeniden çizim istemez.
import { MASA_UST, ZEMIN } from './oda-esya'
import type { OdaPlan } from './oda-plan'
import { type Izgara, izgara } from './piksel'
import type { Poz } from './maskot-ortak'
import type { Bakisma, Olay } from './olay'
import type { An } from './anlar'
import { type Gun, anCiz, basketCiz, caliCiz, gunCiz } from './an-ciz'

/** Oturanın bir süreliğine aldığı hâl. */
export type Ozel = { t0: number; t1: number; a: Poz; b?: Poz; ayna?: boolean; rozet?: 'uyku' | 'dusunuyor'; /** Bütün gövdenin hareketi (dokunma yamasında). */ css?: string; /** Şapkası başında değil. */ sapkasiz?: true }

export const HAYVAN: Readonly<Record<string, Izgara>> = {
  kedi1: izgara(`
.kk...........kk.kk.
kCCk.........kCkkCCk
.kCk.........kCCCCCk
.kCCkkkkkkkkkkCkCCkk
..kCCCACCACCACCCCaak
...kCCACCACCACCCCCk.
...kCCCCCCCCCCCCkk..
...kCCkCCkkkCCkCCk..
...kCk.kCk.kCk.kCk..
...kWk.kWk.kWk.kWk..
....k...k...k...k...`),
  kedi2: izgara(`
kk............kk.kk.
kCk..........kCkkCCk
kCk..........kCCCCCk
.kCCkkkkkkkkkkCkCCkk
..kCCCACCACCACCCCaak
...kCCACCACCACCCCCk.
...kCCCCCCCCCCCCkk..
....kCCkCk.kCCkCk...
....kCCkWk.kCCkWk...
....kWWkk..kWWkk....
.....kk.....kk......`),
  kus1: izgara(`
..kkk....
.kNNNk...
kNkNNNkk.
yNNNNBBBk
.kWWNBBk.
..kWWWk..
...k.k...`),
  kus2: izgara(`
.........
..kkk....
.kNNNkk..
kNkNNBBkk
yNNNBBBBk
.kWWWWkk.
...k.k...`),
  ucak: izgara(`
.........kk
......kkWWk
...kkWWWwk.
kkWWWWwwk..
.kkkkwwk...
.....kk....`),
  ufo: izgara(`
.....kkkkk.....
....knnWnnk....
...knnnnnnnk...
.kkssssssssskk.
kSSSSSSSSSSSSSk
.kykSkykSkykkk.
..k...k...k....`),
}
/** Odanın çiziminden ödünç alınan araçlar. */
export type CanliArac = {
  L: OdaPlan
  now: number
  /** eşyayı tanımlar, `<use>` kimliğini verir */
  tanim: (ad: string, yap: () => Izgara) => { id: string; w: number; h: number }
  gorun: (ic: string, t0: number, t1: number) => string
  duvar: (s: string) => void
  parca: (z: number, s: string) => void
  ust: (s: string) => void
}
const sn = (ms: number): string => `${Math.round(ms) / 1000}s`
const use = (id: string, x = 0, y = 0): string => `<use href="#${id}" x="${x}" y="${y}"/>`

/** (x0,y0) → (x1,y1) arasını adım adım geçer; yalnız o sürede görünür. */
const gecis = (ic: string, x0: number, y0: number, x1: number, y1: number, t0: number, sure: number, now: number): string => {
  if (now >= t0 + sure) return ''
  const n = Math.max(1, Math.min(Math.round(Math.hypot(x1 - x0, y1 - y0)), Math.round(sure * 0.03)))
  const T = `${sn(sure + 20)} ${sn(t0 - now)}`
  return `<g opacity="0" style="--a:${Math.round(x0)}px,${Math.round(y0)}px;--b:${Math.round(x1)}px,${Math.round(y1)}px;animation:gor ${T},git ${T} steps(${n}) both">${ic}</g>`
}
const iki = (a: string, b: string, sinif = 'h', ayna = false): string => `<g class="${sinif}"${ayna ? ' transform="scale(-1 1)"' : ''}>${a}${b}</g>`

/** Kedinin yeri: boş koltuk varsa orada uyur, yoksa patronun yanında oturur. */
export const kediYeri = (L: OdaPlan): { x: number; y: number; w: number; h: number; uyur: boolean } | undefined => {
  const p = L.yerler[0]!
  const k = L.kanepeler[0]
  if (k && !L.yerler.some(q => q.tur === 'kanepe' && q.kisi)) return { x: k.x + 14, y: k.y + 3, w: 18, h: 10, uyur: true }
  if (L.bankolar[0]!.x - (p.x + p.w) > 30) return { x: p.x + p.w + 6, y: p.y + MASA_UST + L.on + 5, w: 14, h: 14, uyur: false }
  return undefined
}

/** Kedi gezintideyken ya da uyanıkken yerinde uyumaz. */
export const kediGezisi = (l: readonly Olay[], L: OdaPlan, now: number): Olay | undefined => {
  const o = l.find(q => q.ad === 'kedi' && now < q.at + q.sure)
  return o && kediYeri(L) ? o : undefined
}

/** Duvar ve pencere olayları, yerde gezenler, uçuşan kâğıt. */
export function canliCiz(o: CanliArac, l: readonly Olay[], gun?: Gun, anlar: readonly An[] = []): void {
  const kar = gun === 'yilbasi'
  const { L, now, tanim, gorun } = o
  const pencereler = L.duvar.filter(q => q.tur === 'pencere')
  const camH = L.nesneH - 13
  const cam = (i: number) => { const q = pencereler[i % pencereler.length]!; return { x: q.x + 3, y: 11, w: q.w - 6, h: Math.max(8, camH) } }
  const camda = (i: number, ic: string): string => { const c = cam(i); return `<svg x="${c.x}" y="${c.y}" width="${c.w}" height="${c.h}">${ic}</svg>` }
  const t0 = L.yerler[0]!
  const on = MASA_UST + L.on + 2
  if (kar) {
    // yılbaşı: duvarın üstünde ışık dizisi
    const renk = ['#FF6B5E', '#FFD257', '#6FD08C', '#6EC1FF']
    let ip = 'M6 5'
    let tek = ''
    let cift = ''
    for (let x = 6, i = 0; x < L.w - 12; x += 10, i++) {
      ip += 'h2v1h6v-1h2'
      const b = `<path fill="${renk[i % 4]}" d="M${x + 4} 6h2v3h-2z"/>`
      if (i % 2) tek += b
      else cift += b
    }
    o.duvar(`<path d="${ip}" fill="none" stroke="#2E5A44"/><g class="s0"><g>${tek}</g><g>${cift}</g></g>`)
  }
  if (gun && !kar) gunCiz(o, gun)
  anCiz(o, anlar, gecis)
  for (const e of l) {
    if (now >= e.at + e.sure) continue
    const at = e.at
    if (e.ad === 'yagmur' && pencereler.length) {
      const d = kar ? 'M3 1h1v1h-1zM12 4h1v1h-1zM21 8h1v1h-1zM30 2h1v1h-1zM39 6h1v1h-1zM8 9h1v1h-1zM26 5h1v1h-1zM35 10h1v1h-1zM46 3h1v1h-1z' : 'M3 1h1v4h-1zM11 6h1v4h-1zM19 2h1v4h-1zM27 7h1v4h-1zM35 0h1v4h-1zM43 5h1v4h-1z'
      let y = ''
      for (let i = -12; i < camH + 12; i += 12) y += `<path transform="translate(0 ${i})" d="${d}"/>`
      const s = kar ? 2400 : 480
      const ic = `<g fill="${kar ? '#FFFFFF' : '#E4F1FB'}" style="animation:damla ${sn(s)} steps(${kar ? 12 : 6}) ${sn(at - now)} ${Math.ceil(e.sure / s)}">${y}</g>`
      o.duvar(gorun(pencereler.map((_, i) => camda(i, ic)).join(''), at, at + e.sure))
    } else if (e.ad === 'kus' && pencereler.length) {
      const a = tanim('kus1', () => HAYVAN.kus1!)
      const b = tanim('kus2', () => HAYVAN.kus2!)
      const c = cam(0)
      const x = Math.round(c.w * 0.45)
      const y = c.h - 8
      // konar, bakınır, uçar gider
      o.duvar(camda(0, gecis(iki(use(a.id), use(b.id)), c.w + 2, -4, x, y, at, 1500, now) + gorun(`<g class="g1"><g>${use(a.id, x, y)}</g><g>${use(b.id, x, y)}</g></g>`, at + 1500, at + e.sure - 1500) + gecis(iki(use(a.id), use(b.id)), x, y, -11, -6, at + e.sure - 1500, 1500, now)))
    } else if (e.ad === 'ufo' && pencereler.length) {
      const u = tanim('ufo', () => HAYVAN.ufo!)
      const c = cam(0)
      const x = Math.round(c.w / 2 - 7)
      const isin = `<path fill="#BFFFD9" opacity=".55" d="M${x + 5} 8h5l5 ${c.h}h-15z"/>`
      o.duvar(camda(0, gecis(use(u.id), -16, 1, x, 1, at, 3000, now) + gorun(isin + use(u.id, x, 1), at + 3000, at + e.sure - 3000) + gecis(use(u.id), x, 1, c.w + 2, -4, at + e.sure - 3000, 3000, now)))
    } else if (e.ad === 'kedi') {
      const y = kediYeri(L)
      if (!y) continue
      if (y.uyur) {
        // koltuktaki kedi uyanır, bir süre oturup odayı izler
        const s = tanim('kediOtur', () => ZEMIN.kediOtur!)
        o.parca(L.kanepeler[0]!.y + 9 + L.on + 0.1, gorun(use(s.id, y.x + 2, y.y - 14), at, at + e.sure))
        continue
      }
      const a = tanim('kedi1', () => HAYVAN.kedi1!)
      const b = tanim('kedi2', () => HAYVAN.kedi2!)
      const x1 = Math.min(L.w - 40, y.x + Math.max(40, Math.round(L.w * 0.35)))
      const g = iki(use(a.id, -10, -11), use(b.id, -10, -11))
      const gs = iki(use(a.id, -10, -11), use(b.id, -10, -11), 'h', true)
      const yy = y.y + 5
      o.parca(yy, gecis(g, y.x + 8, yy, x1, yy, at, 9500, now) + gecis(gs, x1, yy, y.x + 8, yy, at + 14_500, 9500, now))
      const s = tanim('kediOtur', () => ZEMIN.kediOtur!)
      o.parca(yy, gorun(use(s.id, x1 - 6, yy - 14), at + 9500, at + 14_500))
    } else if (e.ad === 'basket') basketCiz(o, at, gecis)
    else if (e.ad === 'cali') caliCiz(o, at, e.sure, gecis)
    else if (e.ad === 'supurge') {
      const r = tanim('supurge', () => ZEMIN.supurge!)
      const y = t0.y + on + 9
      const x1 = L.w - 26
      const ic = use(r.id, -6, -8)
      o.parca(y, gecis(ic, 14, y, x1, y, at, 10_500, now) + gecis(ic, x1, y, x1, y + 5, at + 10_500, 500, now) + gecis(ic, x1, y + 5, 14, y + 5, at + 11_000, 10_500, now))
    } else if (e.ad === 'ucak') {
      const u = tanim('ucak', () => HAYVAN.ucak!)
      const m = L.yerler.filter(q => q.tur === 'masa' && q.kisi)
      const q = m[Math.floor(at / 1000) % Math.max(1, m.length)]
      if (!q) continue
      const x0 = q.x + q.w / 2 - 5
      const xo = Math.round((x0 + t0.x + t0.w / 2) / 2)
      const y1 = t0.y - 6
      // patronun masasına süzülür
      o.ust(gecis(use(u.id), x0, q.y - 34, xo, Math.min(q.y, t0.y) - 38, at, 1500, now) + gecis(use(u.id), xo, Math.min(q.y, t0.y) - 38, t0.x + t0.w - 24, y1, at + 1500, 1300, now) + gorun(use(u.id, t0.x + t0.w - 24, y1), at + 2800, at + e.sure))
    }
  }
}
/** Kişilerin olay ve bakışma süresince aldığı hâller. */
export function ozelHaller(l: readonly Olay[], bakis: readonly Bakisma[], alkis: ReadonlyMap<string, number>, now: number): Map<string, Ozel[]> {
  const out = new Map<string, Ozel[]>()
  const ekle = (id: string | undefined, o: Ozel) => { if (id !== undefined && o.t1 > now) out.set(id, [...(out.get(id) ?? []), o]) }
  for (const e of l) {
    // sandalyede döner: gittikçe yavaşlar
    if (e.ad === 'donus') { let t = e.at; for (const [i, sure] of [120, 120, 140, 140, 180, 200, 260, 300, 400, 500, 640].entries()) { ekle(e.kim, { t0: t, t1: t + sure, a: (['yan1', 'arka1', 'yan2', 'dur'] as const)[i % 4]! }); t += sure } ekle(e.kim, { t0: t, t1: e.at + e.sure, a: 'takil' }) }
    if (e.ad === 'esneme') ekle(e.kim, { t0: e.at, t1: e.at + e.sure, a: 'kirp', b: 'dur', rozet: 'uyku' })
    if (e.ad === 'sohbet') {
      // sırayla konuşurlar
      const u = e.sure / 4
      for (let i = 0; i < 4; i++) {
        ekle(e.kim, { t0: e.at + i * u, t1: e.at + (i + 1) * u, a: 'yan1', ...(i % 2 ? {} : { rozet: 'dusunuyor' as const }) })
        ekle(e.kim2, { t0: e.at + i * u, t1: e.at + (i + 1) * u, a: 'yan1', ayna: true, ...(i % 2 ? { rozet: 'dusunuyor' as const } : {}) })
      }
    }
  }
  for (const b of bakis) {
    ekle(b.sol, { t0: b.at, t1: b.at + b.sure, a: 'yan1' })
    ekle(b.sag, { t0: b.at + 350, t1: b.at + b.sure + 350, a: 'yan1', ayna: true })
  }
  for (const [id, at] of alkis) ekle(id, { t0: at, t1: at + 2000, a: 'sevin', b: 'dur' })

  return out
}

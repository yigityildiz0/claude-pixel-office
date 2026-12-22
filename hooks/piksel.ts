// Piksel ızgarası: satır satır elle çizilen resim, üst üste basma, dış çizgi ve kısa SVG yolu.
// Bir harf bir renktir; '.' ve boşluk saydam, '~' altındakini siler.

export type Izgara = { w: number; h: number; p: string[] }
export type Renkler = Record<string, string>

export const iz = (w: number, h: number): Izgara => ({ w, h, p: new Array<string>(w * h).fill('') })
export const satirlar = (s: string): string[] => s.replace(/^\n/, '').replace(/\n\s*$/, '').split('\n').map(r => r.trim())

export const nokta = (g: Izgara, x: number, y: number, c: string): void => {
  if (x >= 0 && y >= 0 && x < g.w && y < g.h) g.p[y * g.w + x] = c === '~' ? '' : c
}
export const oku = (g: Izgara, x: number, y: number): string => (x >= 0 && y >= 0 && x < g.w && y < g.h ? g.p[y * g.w + x]! : '')

/** Satırları (ya da başka bir ızgarayı) x,y noktasına basar. */
export const bas = (g: Izgara, x: number, y: number, s: string | readonly string[] | Izgara, o: { ayna?: boolean; harf?: Record<string, string> } = {}): Izgara => {
  if (typeof s === 'object' && 'p' in s) {
    for (let j = 0; j < s.h; j++) for (let i = 0; i < s.w; i++) {
      const c = s.p[j * s.w + (o.ayna ? s.w - 1 - i : i)]!
      if (c) nokta(g, x + i, y + j, o.harf?.[c] ?? c)
    }
    return g
  }
  const r = typeof s === 'string' ? satirlar(s) : s
  const w = Math.max(...r.map(q => q.length))
  r.forEach((q, j) => {
    for (let i = 0; i < q.length; i++) {
      const c = q[i]!
      if (c === '.' || c === ' ') continue
      nokta(g, x + (o.ayna ? w - 1 - i : i), y + j, o.harf?.[c] ?? c)
    }
  })
  return g
}
export const izgara = (s: string): Izgara => {
  const r = satirlar(s)
  return bas(iz(Math.max(...r.map(q => q.length)), r.length), 0, 0, r)
}
export const kutu = (g: Izgara, x: number, y: number, w: number, h: number, c: string): Izgara => {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) nokta(g, x + i, y + j, c)
  return g
}
/** Köşeleri bir piksel kırpılmış, dış çizgili kutu. */
export const pano = (g: Izgara, x: number, y: number, w: number, h: number, dis: string, ic: string): Izgara => {
  kutu(g, x + 1, y, w - 2, h, dis)
  kutu(g, x, y + 1, w, h - 2, dis)
  return kutu(g, x + 1, y + 1, w - 2, h - 2, ic)
}
/** Boş komşulara dış çizgi. */
export const cizgi = (g: Izgara, c: string): Izgara => {
  const ek: number[] = []
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
    if (oku(g, x, y)) continue
    if (oku(g, x - 1, y) || oku(g, x + 1, y) || oku(g, x, y - 1) || oku(g, x, y + 1)) ek.push(y * g.w + x)
  }
  for (const i of ek) g.p[i] = c
  return g
}
export const boya = (g: Izgara, f: (c: string, x: number, y: number) => string): Izgara => {
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
    const c = g.p[y * g.w + x]!
    if (c) g.p[y * g.w + x] = f(c, x, y)
  }
  return g
}

/**
 * Izgarayı en az sayıda dikdörtgenle SVG yollarına çevirir. Renkler sırayla boyanır; önceki renk,
 * sonradan üstü örtülecek pikselleri de kaplayabildiği için parça sayısı düşer.
 * Dönen parçalar `translate(0 .5)` içinde çizilmelidir (YOL_KAY).
 */
export const YOL_KAY = 'translate(0 .5)'
type R = { x: number; y: number; w: number; h: number }
const kisa = (n: number): string => String(n).replace(/^(-?)0\./, '$1.')
/** Kalemi (bx, by) noktasından (x, y) noktasına göreli taşır; ilk taşıma mutlaktır. */
const git = (bx: number, by: number, x: number, y: number, ilk: boolean): string => {
  const v = kisa(y - by)
  return `${ilk ? 'M' : 'm'}${kisa(x - bx)}${v.startsWith('-') ? '' : ' '}${v}`
}
/** Dolgular: her parça kapanınca kalem parçanın başına döner. */
const doluYol = (l: readonly R[]): string => {
  let bx = 0
  let by = 0
  return l.map((r, i) => { const s = `${git(bx, by, r.x, r.y - 0.5, !i)}h${r.w}v${r.h}h-${r.w}z`; bx = r.x; by = r.y - 0.5; return s }).join('')
}
/** Tek satır ve tek sütunlar: önce yataylar, sonra dikeyler. */
const inceYol = (l: readonly R[]): string => {
  let bx = 0
  let by = 0
  return [...l.filter(r => r.h === 1), ...l.filter(r => r.h > 1)].map((r, i) => {
    const yatay = r.h === 1
    const x = yatay ? r.x : r.x + 0.5
    const y = yatay ? r.y : r.y - 0.5
    const s = `${git(bx, by, x, y, !i)}${yatay ? 'h' + r.w : 'v' + r.h}`
    bx = yatay ? x + r.w : x
    by = yatay ? y : y + r.h
    return s
  }).join('')
}
/** Dolgu parçasını tek satırlık ya da tek sütunluk şeritlere böler (hangisi azsa). */
const serit = (r: R): R[] => (r.h <= r.w ? Array.from({ length: r.h }, (_, i) => ({ x: r.x, y: r.y + i, w: r.w, h: 1 })) : Array.from({ length: r.w }, (_, i) => ({ x: r.x + i, y: r.y, w: 1, h: r.h })))
export const yol = (g: Izgara, renk: Renkler, ilk = '#k'): string => {
  const say = new Map<string, number>()
  for (const c of g.p) if (c) say.set(c, (say.get(c) ?? 0) + 1)
  const sira = [...say.keys()].sort((a, b) => (ilk.includes(b) ? 1 : 0) - (ilk.includes(a) ? 1 : 0) || say.get(b)! - say.get(a)!)
  const no = new Map(sira.map((c, i) => [c, i] as const))
  const ayni = new Map<string, string>()
  sira.forEach((c, k) => {
    const acik = new Map<string, R>()
    const son: R[] = []
    for (let y = 0; y < g.h; y++) {
      const satir: R[] = []
      let x = 0
      while (x < g.w) {
        const v = g.p[y * g.w + x]!
        if (!v || no.get(v)! < k) { x++; continue }
        let a = -1
        let b = -1
        let q = x
        for (; q < g.w; q++) {
          const u = g.p[y * g.w + q]!
          if (!u || no.get(u)! < k) break
          if (u === c) { if (a < 0) a = q; b = q }
        }
        if (a >= 0) satir.push({ x: a, y, w: b - a + 1, h: 1 })
        x = q + 1
      }
      const yeni = new Map<string, R>()
      for (const r of satir) {
        const an = r.x + ',' + r.w
        const e = acik.get(an)
        if (e) { e.h++; yeni.set(an, e) } else { son.push(r); yeni.set(an, r) }
      }
      acik.clear()
      for (const [a, r] of yeni) acik.set(a, r)
    }
    // tek satırlık ve tek sütunluk parçalar çizgi olur (kısa yazılır); çizim yarım piksel aşağı kaydırılmış grupta durur
    const f = renk[c] ?? '#f0f'
    const ince = son.filter(r => r.h === 1 || r.w === 1)
    const dolu = son.filter(r => r.h > 1 && r.w > 1)
    const iki = (dolu.length ? `<path fill="${f}" d="${doluYol(dolu)}"/>` : '') + (ince.length ? `<path stroke="${f}" d="${inceYol(ince)}"/>` : '')
    // az sayıda dolgu varsa onu da çizgiyle yazmak, ikinci bir yol açmaktan kısadır
    const tek = `<path stroke="${f}" d="${inceYol(son.flatMap(serit))}"/>`
    ayni.set(c, tek.length < iki.length ? tek : iki)
  })
  return sira.map(c => ayni.get(c)!).join('')
}

/** İki rengi karıştırır (t = ikincinin payı). */
export const karis = (a: string, b: string, t: number): string => {
  const n = (s: string) => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16))
  const [x, y] = [n(a), n(b)]
  return '#' + x.map((v, i) => Math.round(v + (y[i]! - v) * t).toString(16).padStart(2, '0')).join('')
}
/** Ortam ışığı: rengi kanal kanal çarpar. */
export const isikla = (a: string, m: readonly [number, number, number]): string =>
  '#' + [1, 3, 5].map((i, k) => Math.max(0, Math.min(255, Math.round(parseInt(a.slice(i, i + 2), 16) * m[k]!))).toString(16).padStart(2, '0')).join('')

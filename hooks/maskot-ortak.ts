// Maskotların ortak dünyası: aynı tuval, aynı gövde iskeleti, aynı ışık (sol üst), aynı pozlar.
// Burada yalnız özgün karakterler (yıldız, gezegen, robot) ve ortak aksesuarlar durur.
import { bas, boya, iz, izgara, kutu, nokta, satirlar } from './piksel'
import type { Izgara, Renkler } from './piksel'
import type { HareketAdi, TurAdi } from './turler'

/** Art arda dokununca karakterin kendine özgü hareketi: pozlar sırayla döner, `css` bütün gövdeyi oynatır, `ek` yanına eklenir. */
export type KisiHareketi = { diz: readonly Poz[]; ms: number; css?: 'yan' | 'hop' | 'tas' | 'salin'; ek?: 'su' | 'parilti' | 'alev' | 'kalp' }
/** Kadronun kendi sözü (TR, EN, DE, ES, FR; uzun ve kısa) ve hareketi. */
export type KadroSozu = { h: HareketAdi; s: readonly [string, string, string, string, string]; k: readonly [string, string, string, string, string] }
export type KadroOzeli = { soz: Pick<Readonly<Record<TurAdi, KadroSozu>>, 'claude' | 'codex' | 'harici' | 'diger'>; hareket: Pick<Readonly<Record<TurAdi, KisiHareketi>>, 'claude' | 'codex' | 'harici' | 'diger'> }
export const TUVAL = 36

export const POZLAR = ['dur', 'kirp', 'on1', 'on2', 'yan1', 'yan2', 'arka1', 'arka2', 'yaz1', 'yaz2', 'oku', 'dusun', 'el1', 'el2', 'sevin', 'takil', 'uyu', 'kahve', 'irkil'] as const
export type Poz = (typeof POZLAR)[number]
/** `carpi` yalnız takılanındır; `kis` gözünü sıkar (kırbaç), `bekler` kocaman gözle bakar. */
export type Ifade = 'normal' | 'kapali' | 'mutlu' | 'carpi' | 'asagi' | 'yukari' | 'kis' | 'bekler' | 'yok'
export type Maskot = {
  ad: string
  /** Şapkanın oturacağı satır. */
  tepe: number
  renk: Renkler
  ciz: (p: Poz) => Izgara
  /** Yüzünde yazı var: sola yürürken aynalanmaz, önden görünür. */
  yazili?: true
}

/** Ofisteki karakterlerin anahtarları; bilgisayardaki ve yayındaki takım aynı anahtarları kullanır. */
export type MaskotAdi = 'claude' | 'codex' | 'yildiz' | 'gezegen' | 'robot' | 'deepseek' | 'glm' | 'qwen' | 'kimi' | 'grok' | 'llama'

/** Bütün maskotlarda ortak eşya renkleri. */
export const ESYA: Renkler = {
  K: '#2B2233', W: '#FFFDF4', w: '#E9DDC6', T: '#2F8F88', U: '#57B8AC', y: '#FFD257', Y: '#D9982B', r: '#E5484D', R: '#A82F3C', n: '#8FE3FF', N: '#4FB3E8', m: '#FFFDF4', M: '#D3C6B4', q: '#7A4A2E', o: '#C79A62', O: '#9C7040', u: '#1F6B66',
}

const KITAP = satirlar(`
.WWWWWW.WWWWWW.
KTTTTTTKTTTTTTK
KUTTTTTKTTTTTTK
KUTyyTTKTTTTTTK
KUTTTTTKTTTTTTK
KTTTTTTKTTTTTTK
KKKKKKKKKKKKKKK`)
const KUPA = satirlar(`
KKKKKK.
KmmmMKK
KmrmMK.K
KmmmMKK
KKKKKK.`)

export const kitap = (g: Izgara, x: number, y: number): Izgara => bas(g, x, y, KITAP)
export const kupa = (g: Izgara, x: number, y: number): Izgara => bas(g, x, y, KUPA)
export const ter = (g: Izgara, x: number, y: number): Izgara => bas(g, x, y, satirlar(`
.K.
KnK
KNK
.K.`))

// ---------------------------------------------------------------- ortak gövde
// Kafa 26 sütunluk yerel çizimdir; gövde onun altına girer. (5,6) yerel sıfırın tuvaldeki yeri.
const X0 = 5
const Y0 = 5

const GOVDE = satirlar(`
#bbbbbbbbbb#
#lbbbbbbbbb#
#lbbbbbbbbd#
#lbbbbbbbbd#
#bbbbbbbbdd#
#dbbbbbbddd#
.##########.`)
const BACAK = satirlar(`
#lbd#
#lbd#
#bdd#
.###.`)
const BACAK_KISA = satirlar(`
#lbd#
#bdd#
.###.`)
const KOL = satirlar(`
..##
.#l#
#lb#
#lb#
#bd#
.##.`)
const KOL_ACIK = satirlar(`
..###
.#lb#
#lbd#
#bd#.
.##..`)
const KOL_YUKARI = satirlar(`
.###...
#llb#..
#lbb#..
.#lbb#.
..#lbb#
...#bd#
....##.`)
const KOL_BASTA = satirlar(`
.###.
#llb#
#lbb#
#lbd#
.#lb#
.#lb#
..#bb
...##`)
const KOL_CENEDE = satirlar(`
.....###.
....#llb#
...#lbbd#
.##lbbd#.
#lbbbd#..
.#ddd#...
..###....`)
const EL = satirlar(`
.##.
#lb#
#bd#
.##.`)

export type Kafa = {
  /** Kafayı yerel (0,0) noktasına basar; arkadan bakışta yüz yoktur. */
  kafa: (g: Izgara, x: number, y: number, arka: boolean, yan: number) => void
  yuz: (g: Izgara, x: number, y: number, i: Ifade) => void
  amblem?: (g: Izgara, x: number, y: number) => void
  son?: (g: Izgara) => void
}

/** Ortak iskelet: her karakter yalnız kafasını, yüzünü ve rengini verir. */
export const iskelet = (k: Kafa) => (p: Poz): Izgara => {
  const g = iz(TUVAL, TUVAL)
  const L = (dx: number, dy: number, s: readonly string[], ayna = false) => bas(g, X0 + dx, Y0 + dy, s, { ayna })
  const govde = (dx: number, dy: number, amblem = true) => {
    L(8 + dx, 18 + dy, ['##########'])
    L(7 + dx, 19 + dy, GOVDE)
    if (amblem) k.amblem?.(g, X0 + 9 + dx, Y0 + 21 + dy)
  }
  const kafa = (dx: number, dy: number, i: Ifade, yx = 0) => {
    k.kafa(g, X0 + dx, Y0 + dy, i === 'yok', yx)
    if (i !== 'yok') k.yuz(g, X0 + dx + yx, Y0 + dy, i)
  }
  const ayak = (sol: number, sag: number) => {
    L(7, 26 - sol, sol ? BACAK_KISA : BACAK)
    L(14, 26 - sag, sag ? BACAK_KISA : BACAK)
  }
  const kollar = (a: number, b: number) => {
    L(3, 20 + a, KOL)
    L(19, 20 + b, KOL, true)
  }
  switch (p) {
    case 'dur':
    case 'kirp':
      ayak(0, 0); kollar(0, 0); govde(0, 0); kafa(0, 0, p === 'dur' ? 'normal' : 'kapali')
      break
    case 'on1':
    case 'on2': {
      const a = p === 'on1'
      ayak(a ? 1 : 0, a ? 0 : 1); L(3, a ? 19 : 21, KOL); L(19, a ? 21 : 19, KOL, true); govde(0, 0); kafa(0, a ? -1 : 0, 'normal')
      break
    }
    case 'arka1':
    case 'arka2': {
      const a = p === 'arka1'
      ayak(a ? 1 : 0, a ? 0 : 1); L(3, a ? 19 : 21, KOL); L(19, a ? 21 : 19, KOL, true); govde(0, 0, false); kafa(0, a ? -1 : 0, 'yok')
      break
    }
    case 'yan1':
      // adım açık: arkadaki bacak geride, öndeki ileride
      bas(g, X0 + 4, Y0 + 25, satirlar(`
..#bdd#
.#bdd#.
#bdd#..
.###...`))
      bas(g, X0 + 13, Y0 + 25, satirlar(`
#lbb#..
.#lbb#.
..#lbb#
...####`))
      L(18, 20, KOL_ACIK, true); govde(0, 0, false); L(5, 20, KOL_ACIK); kafa(0, -1, 'normal', 3)
      break
    case 'yan2':
      L(12, 26, BACAK_KISA); L(9, 26, BACAK); govde(0, 0, false); L(11, 20, KOL); kafa(0, 0, 'normal', 3)
      break
    case 'yaz1':
    case 'yaz2': {
      const a = p === 'yaz1' ? 0 : 1
      govde(0, 0, false); kafa(0, 1, 'asagi'); L(5, 21 + a, EL); L(17, 22 - a, EL, true)
      break
    }
    case 'oku':
      ayak(0, 0); govde(0, 0, false); kafa(0, 0, 'asagi'); kitap(g, X0 + 6, Y0 + 19); L(3, 21, EL); L(20, 21, EL, true)
      break
    case 'dusun':
      ayak(0, 0); L(19, 20, KOL, true); govde(0, 0); kafa(0, 0, 'yukari'); L(4, 17, KOL_CENEDE)
      break
    case 'el1':
    case 'el2':
      ayak(0, 0); L(19, 20, KOL, true); govde(0, 0); kafa(0, 0, 'bekler'); L(p === 'el1' ? 0 : -1, p === 'el1' ? 15 : 14, KOL_YUKARI)
      break
    case 'sevin':
      L(6, 23, BACAK_KISA); L(15, 23, BACAK_KISA); govde(0, -3); kafa(0, -3, 'mutlu'); L(0, 11, KOL_YUKARI); L(19, 11, KOL_YUKARI, true)
      break
    case 'takil':
      ayak(0, 0); govde(0, 0); kafa(0, 0, 'carpi'); L(2, 13, KOL_BASTA); L(19, 13, KOL_BASTA, true)
      break
    case 'irkil':
      // omuzlar kalkar, gözler sıkılır; çarpı göz yoktur
      ayak(0, 0); L(2, 18, KOL_ACIK); L(18, 18, KOL_ACIK, true); govde(0, 0); kafa(0, 1, 'kis')
      break
    case 'uyu':
      L(4, 26, satirlar(`
.####.
#lbbd#
#bddd#
.####.`)); L(16, 26, satirlar(`
.####.
#lbbd#
#bddd#
.####.`)); L(3, 21, KOL); L(19, 21, KOL, true); govde(0, 1); kafa(0, 3, 'kapali')
      break
    case 'kahve':
      ayak(0, 0); L(3, 20, KOL); govde(0, 0); kafa(0, 0, 'mutlu'); kupa(g, X0 + 14, Y0 + 20); L(19, 20, EL, true)
      break
  }
  k.son?.(g)
  return g
}

/** Koyu, parlak noktalı sevimli gözler; yıldız, gezegen ve robot aynı gözü kullanır. */
export const goz = (g: Izgara, x: number, y: number, a: number, b: number, i: Ifade, c = 'e', parla = 'W'): void => {
  for (const q of [a, b]) {
    if (i === 'normal' || i === 'yukari' || i === 'bekler') {
      const dy = i === 'yukari' ? -1 : 0
      bas(g, x + q, y + dy, i === 'bekler' ? ['eee', 'eee', 'eee', 'eee', 'eee'] : ['.e.', 'eee', 'eee', 'eee', '.e.'], { harf: { e: c } })
      nokta(g, x + q + 1, y + dy + 1, parla)
    } else if (i === 'asagi') { bas(g, x + q, y + 2, ['eee', 'eee', '.e.'], { harf: { e: c } }); nokta(g, x + q + 1, y + 2, parla) } else if (i === 'kis') bas(g, x + q - (q === a ? 0 : 1), y + 1, q === a ? ['ee..', '..ee', 'ee..'] : ['..ee', 'ee..', '..ee'], { harf: { e: c } })
    else if (i === 'kapali') bas(g, x + q - 1, y + 3, ['e...e', '.eee.'], { harf: { e: c } })
    else if (i === 'mutlu') bas(g, x + q - 1, y + 1, ['.eee.', 'ee.ee', 'e...e'], { harf: { e: c } })
    else if (i === 'carpi') bas(g, x + q - 1, y, ['e...e', '.e.e.', '..e..', '.e.e.', 'e...e'], { harf: { e: c } })
  }
}

/** Dört sütunluk ağız: hâli gözle birlikte söyler. Çalışırken küçük bir gülümseme, düşünürken yana kayar, sevinince açılır, takılınca dalgalanır. */
export const agiz = (g: Izgara, x: number, y: number, i: Ifade, c = 'e'): void => {
  const [dx, dy, s] = i === 'normal' ? [0, 0, ['e..e', '.ee.']] as const
    : i === 'bekler' ? [0, 0, ['eeee', '.ee.']] as const
      : i === 'mutlu' ? [0, 0, ['eeee', 'erre', '.ee.']] as const
        : i === 'carpi' ? [-1, 1, ['.e..e.', 'e.ee.e']] as const
          : i === 'kis' ? [0, 0, ['.ee.', 'erre', '.ee.']] as const
            : i === 'asagi' ? [0, 1, ['e..e', '.ee.']] as const
              : i === 'yukari' ? [2, 1, ['ee']] as const
                : i === 'kapali' ? [1, 1, ['ee']] as const : [0, 0, []] as const
  bas(g, x + dx, y + dy, s, { harf: { e: c } })
}

// ---------------------------------------------------------------- yıldız (Gemini / Antigravity)
// Kenarları içbükey, uçları yuvarlak dört köşeli yıldız. Sayılar satır satır yarı genişliktir.
const YILDIZ = [2, 3, 3, 3, 4, 4, 5, 6, 8, 11, 13, 14, 14, 13, 11, 9, 8, 7, 6, 5, 4]
const yildizKafa = (g: Izgara, x: number, y: number) => {
  YILDIZ.forEach((h, j) => {
    kutu(g, x + 13 - h, y - 1 + j, h * 2, 1, 'b')
  })
  // iç ışık: üst ve sol kenar açık, alt ve sağ kenar koyu
  YILDIZ.forEach((h, j) => {
    const yy = y - 1 + j
    nokta(g, x + 13 - h, yy, 'l')
    if (j < 11) nokta(g, x + 14 - h, yy, 'l')
    if (h > (YILDIZ[j - 1] ?? 0)) for (let q = YILDIZ[j - 1] ?? 0; q < h; q++) nokta(g, x + 13 - 1 - q, yy, 'l')
    nokta(g, x + 12 + h, yy, 'd')
    if (j > 11) nokta(g, x + 11 + h, yy, 'd')
    const alt = YILDIZ[j + 1] ?? 0
    if (h > alt) for (let q = alt; q < h; q++) { nokta(g, x + 13 + q, yy, 'd'); if (q > alt) nokta(g, x + 12 - q, yy, 'd') }
  })
  // dış çizgi
  const ek: [number, number][] = []
  for (let j = -2; j < YILDIZ.length + 1; j++) for (let i = -2; i < 29; i++) {
    const ic = YILDIZ[j]
    if (ic !== undefined && i >= 13 - ic && i < 13 + ic) continue
    const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([u, v]) => {
      const jj = j + v!
      const h = YILDIZ[jj]
      return h !== undefined && i + u! >= 13 - h && i + u! < 13 + h
    })
    if (n) ek.push([x + i, y - 1 + j])
  }
  for (const [i, j] of ek) nokta(g, i, j, '#')
}

export const YILDIZ_MASKOT: Maskot = {
  ad: 'Antigravity',
  tepe: 6,
  renk: { ...ESYA, '#': '#2C1650', l: '#E3CBFF', d: '#6B49C4', e: '#2C1650', p: '#FF8FB8', 1: '#9271F2', 2: '#B277EE', 3: '#DC82DC', 4: '#C48CF0', 5: '#8FA6FF', D: '#5877DE' },
  ciz: iskelet({
    kafa: (g, x, y) => yildizKafa(g, x, y),
    yuz: (g, x, y, i) => {
      goz(g, x, y + 7, 7, 16, i)
      nokta(g, x + 5, y + 12, 'p'); nokta(g, x + 6, y + 12, 'p'); nokta(g, x + 19, y + 12, 'p'); nokta(g, x + 20, y + 12, 'p')
      agiz(g, x + 11, y + 12, i)
    },
    amblem: (g, x, y) => bas(g, x + 2, y, ['..W.', '.WWW', '..W.']),
    // mor → pembe → mavi: renk çapraz bantlarla akar
    son: g => boya(g, (c, x, y) => {
      if (c !== 'b' && c !== 'd') return c
      const t = (x * 0.45 + y) / 44
      if (c === 'd') return t > 0.62 ? 'D' : 'd'
      return t < 0.3 ? '1' : t < 0.4 ? '2' : t < 0.56 ? '3' : t < 0.66 ? '4' : '5'
    }),
  }),
}

// ---------------------------------------------------------------- halkalı gezegen
const GEZEGEN = satirlar(`
.......########.......
.....##llllllbb##.....
....#llllllbbbbbb#....
...#lllllbbbbbbbbb#...
..#lllbbbbbbbbbbbbb#..
.#llbbbbbbbbbbbbbbbd#.
.#llbbbbbbbbbbbbbbbd#.
#llbbbbbbbbbbbbbbbbbd#
#lbbbbbbbbbbbbbbbbbbd#
#lbbbbbbbbbbbbbbbbbdd#
#lbbbbbbbbbbbbbbbbbdd#
#bbbbbbbbbbbbbbbbbbdd#
#bbbbbbbbbbbbbbbbbbdd#
.#bbbbbbbbbbbbbbbbdd#.
.#bbbbbbbbbbbbbbbddd#.
..#dbbbbbbbbbbbbddd#..
...#ddbbbbbbbbdddd#...
....#dddddddddddd#....
.....############.....`)
/** Eğik halka: arka yarısı gezegenin ardında kalır, ön yarısı yüzün altından geçer. */
const halka = (g: Izgara, cx: number, cy: number, on: boolean, yon: number) => {
  const nk: [number, number, string][] = []
  for (let a = 0; a < 720; a++) {
    const t = (a * Math.PI) / 360
    if (Math.sin(t) > 0.02 !== on) continue
    const ex = Math.cos(t) * 16.4
    const ey = Math.sin(t) * 4.4
    const x = Math.round(cx + ex * 0.985 - ey * 0.17 * yon)
    const y = Math.round(cy + ey * 0.985 + ex * 0.17 * yon)
    nk.push([x, y, 'o'], [x, y + 1, 'O'])
  }
  for (const [x, y] of nk) for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) nokta(g, x + u, y + v, '#')
  for (const [x, y, c] of nk) if (c === 'O') nokta(g, x, y, c)
  for (const [x, y, c] of nk) if (c === 'o') nokta(g, x, y, c)
}
export const GEZEGEN_MASKOT: Maskot = {
  ad: 'Gezegen',
  tepe: 7,
  renk: { ...ESYA, '#': '#3D0D1E', l: '#FF8C86', b: '#DE3F4C', d: '#A42640', c: '#C2324A', e: '#3D0D1E', p: '#FFB0A0', o: '#FFD9A0', O: '#E2A45E' },
  ciz: iskelet({
    kafa: (g, x, y, arka) => {
      const yon = arka ? -1 : 1
      halka(g, x + 12.5, y + 10, false, yon)
      bas(g, x + 2, y, GEZEGEN)
      // kıta lekeleri
      bas(g, x + 5, y + 3, ['.ccc', 'cccc', '.cc.']); bas(g, x + 16, y + 1, ['cc.', 'ccc']); bas(g, x + 9, y + 16, ['cccc', '.ccc'])
      halka(g, x + 12.5, y + 10, true, yon)
    },
    yuz: (g, x, y, i) => {
      goz(g, x, y + 4, 7, 16, i)
      nokta(g, x + 5, y + 9, 'p'); nokta(g, x + 6, y + 9, 'p'); nokta(g, x + 19, y + 9, 'p'); nokta(g, x + 20, y + 9, 'p')
      agiz(g, x + 11, y + 8, i)
    },
    amblem: (g, x, y) => bas(g, x + 2, y, ['.o..', 'ooo.', '.o..']),
  }),
}

// ---------------------------------------------------------------- küçük robot (tanınmayan sağlayıcı)
const ROBOT = satirlar(`
...........##...........
..........#gg#..........
..........#gg#..........
...........##...........
....################....
..##llllllllllllllbb##..
.#llllllllllllllllllbb#.
.#llWWWWWWWWWWWWWWWWbb#.
##lWWWWWWWWWWWWWWWWWWbd##
#blWWWWWWWWWWWWWWWWWWbdd#
#blWWWWWWWWWWWWWWWWWWbdd#
#blWWWWWWWWWWWWWWWWWWbdd#
#blWWWWWWWWWWWWWWWWWWbdd#
##lWWWWWWWWWWWWWWWWWWbd##
.#bbWWWWWWWWWWWWWWWWbd#.
.#bbbbbbbbbbbbbbbbbbdd#.
..##dddddddddddddddd##..
....################....`)
export const ROBOT_MASKOT: Maskot = {
  ad: 'Diğer',
  tepe: 10,
  renk: { ...ESYA, '#': '#262B38', l: '#C6D0DA', b: '#9AA8B6', d: '#6C7B8C', e: '#262B38', p: '#FFB3AE', g: '#7BD88F', W: '#EDF3F2' },
  ciz: iskelet({
    kafa: (g, x, y) => bas(g, x + 1, y + 2, ROBOT),
    yuz: (g, x, y, i) => {
      goz(g, x, y + 10, 7, 16, i)
      kutu(g, x + 4, y + 15, 2, 1, 'p'); kutu(g, x + 19, y + 15, 2, 1, 'p')
      agiz(g, x + 11, y + 14, i)
    },
    amblem: (g, x, y) => bas(g, x + 1, y, ['ggg']),
    son: g => {
      // arkadan bakınca yüz levhası yoktur; iskelet yüzü basmadıysa levha gövde rengine döner
      if (!g.p.includes('e')) boya(g, c => (c === 'W' ? 'b' : c))
    },
  }),
}

// ---------------------------------------------------------------- şapkalar (işin türü)
/** Orta noktası tabanının ortasıdır; `tepe` satırına oturur. */
export const SAPKA: Record<string, Izgara> = {
  tac: izgara(`
K.....K.....K
KK...KyK...KK
KyK.KyyyK.KyK
KyyKyyyyyKyyK
KyyyyyyyyyyyK
KyrryynyyrryK
KYYYYYYYYYYYK
.KKKKKKKKKKK.`),
  dedektif: izgara(`
....KKKKKKK....
...KooooooOK...
...KooooooOK...
..KqqqqqqqqqK..
.KoooooooooOOK.
KooooooooooooOK
.KKKKKKKKKKKKK.`),
  baret: izgara(`
....KKKKKK....
..KKyyWyyYKK..
.KyyyyWyyyYYK.
.KyyyyWyyyYYK.
KyyyyyyyyyyyYK
.KKKKKKKKKKKK.`),
  bere: izgara(`
.......K......
...KKKKKKKK...
.KKRrrrrrrRKK.
KrrrrrrrrrrRRK
KRrrrrrrrRRRRK
.KKKKKKKKKKKK.`),
  kaptan: izgara(`
...KKKKKKKK...
.KKWWWWWWWWKK.
KWWWWWyyWWWWwK
.KTTTTyyTTTTK.
.KKKKKKKKKKKK.`),
  kulaklik: izgara(`
....KKKKKKKKKKKKKKKKKKKKKK....
..KKUUUUUUUUUUUUUUUUUUUUTTKK..
.KUUKKKKKKKKKKKKKKKKKKKKKKTTK.
.KUK......................KTK.
KKKKK....................KKKKK
KTUUK....................KTTuK
KTUTK....................KTTuK
KTTTK....................KTTuK
KTTTK....................KTuuK
KKKKK....................KKKKK`),
}

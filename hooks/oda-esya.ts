// Ofis eşyası: 3/4 kuş bakışı. Her eşyanın açık üst yüzü, koyu ön yüzü ve koyu dış çizgisi vardır; ışık sol üstten gelir.
import { bas, iz, izgara, kutu, nokta, pano } from './piksel'
import type { Izgara } from './piksel'

// ---------------------------------------------------------------- masalar
/** Masanın üst yüzü ve üst kenarı; ön yüz (yazı levhası) hemen altından başlar. */
export const MASA_UST = 9
export type MasaTonu = 'ceviz' | 'beyaz' | 'cam' | 'takildi' | 'bekliyor' | 'bitti' | 'patron'
const TON: Record<MasaTonu, readonly [string, string, string, string, string]> = {
  // üst açık, üst, üst koyu, ön, ön koyu
  ceviz: ['1', '1', '2', '4', '5'], beyaz: ['W', 'w', 'v', 'd', 'D'], cam: ['1', '1', '2', 'u', 'D'],
  takildi: ['1', '1', '2', '8', '5'], bekliyor: ['1', '1', '2', '7', '3'], bitti: ['1', '1', '2', '9', 'D'], patron: ['2', '3', '4', '5', 'k'],
}
export const masa = (w: number, on: number, ton: MasaTonu): Izgara => {
  const [a, b, c, o, q] = TON[ton]
  const h = MASA_UST + on + 2
  const g = iz(w, h)
  pano(g, 0, 0, w, h, 'k', o)
  kutu(g, 1, 1, w - 2, MASA_UST - 1, b)
  kutu(g, 1, 1, w - 2, 1, a === b ? 'w' : a)
  // damar
  for (let i = 5; i < w - 9; i += 13) { kutu(g, i, 3, 5, 1, c); kutu(g, i + 6, 6, 4, 1, c) }
  kutu(g, 1, MASA_UST - 1, w - 2, 1, c)
  kutu(g, 1, MASA_UST, w - 2, 1, 'k')
  // ön yüzün kenar pahı
  kutu(g, 1, h - 2, w - 2, 1, q)
  kutu(g, w - 2, MASA_UST + 1, 1, on, q)
  if (ton === 'patron') { kutu(g, 1, MASA_UST + 1, w - 2, 1, 'Y'); for (const i of [2, w - 4]) kutu(g, i, 2, 2, 2, 'y') }
  return g
}
export const sandalye = (renk: 'T' | 'M' | 'd'): Izgara => {
  const g = iz(20, 15)
  pano(g, 0, 0, 20, 15, 'k', renk)
  kutu(g, 2, 1, 16, 1, renk === 'T' ? 'U' : renk === 'M' ? 'm' : 'S')
  kutu(g, 9, 4, 2, 9, renk === 'T' ? 'u' : renk === 'M' ? 'J' : 'D')
  return g
}
export const patronKoltugu = (): Izgara => {
  const g = iz(44, 32)
  pano(g, 0, 3, 44, 29, 'k', 'M'); pano(g, 4, 0, 36, 32, 'k', 'M')
  kutu(g, 5, 1, 34, 2, 'm'); kutu(g, 1, 5, 2, 24, 'm'); kutu(g, 40, 6, 3, 24, 'J')
  for (const y of [8, 15]) for (let i = 9; i < 38; i += 8) nokta(g, i + (y === 15 ? 4 : 0), y, 'J')
  kutu(g, 4, 3, 1, 26, 'J'); kutu(g, 39, 3, 1, 26, 'J')
  return g
}

// ---------------------------------------------------------------- işin aracı (masanın ortasında durur)
const kapak = (c: 's' | 'D', simge: string): Izgara => {
  const g = iz(19, 11)
  pano(g, 0, 0, 19, 11, 'k', c)
  kutu(g, 2, 1, 15, 1, c === 's' ? 'W' : 'd')
  kutu(g, 1, 8, 17, 1, c === 's' ? 'S' : 'x'); kutu(g, 1, 9, 17, 1, c === 's' ? 'z' : 'x')
  const s = izgara(simge)
  bas(g, Math.floor((19 - s.w) / 2), 2 + Math.floor((6 - s.h) / 2), s)
  return g
}
export type IsAraci = 'kod' | 'okuma' | 'test' | 'inceleme' | 'web' | 'plan' | 'veri' | 'komut' | 'tasarim' | 'yazi' | 'arama' | 'gorsel' | 'ses' | 'mesaj' | 'video' | 'ise-alma'
export const ARAC: Record<IsAraci, Izgara | undefined> = {
  kod: kapak('D', `
..n...F.n..
.n...F...n.
n....F....n
.n..F....n.
..n.F...n..`),
  okuma: undefined,
  test: izgara(`
..k....k....k....k..
.kWk..kWk..kWk..kWk.
.kWk..knk..kWk..kWk.
.kek..knk..krk..kyk.
.kek..knk..krk..kyk.
k1111111111111111111k
k2222222222222222222k
k3333333333333333333k
.kkkkkkkkkkkkkkkkkkk.`),
  inceleme: izgara(`
....kkkkkkkkk.......
...kWWWWWWWWkkkk....
...kWxxxxWWknnnWk...
...kWWWWWWknnnnnWk..
...kWxxxxWknnnnnNk..
...kWWWWWWknnnnNNk..
...kWxxxWWWkNNNNk...
...kWWWWWWWWkkkk3k..
...kwwwwwwwwwwk.k3k.
...kkkkkkkkkkkk..k3k`),
  web: kapak('s', `
..NNN..
.NEENN.
NNEENNN
NNNNNEN
.NNEEE.
..NNN..`),
  plan: izgara(`
kkkkkkkkkkkkkkkkkkk
kwwwwwwwwwwwwwwwwwk
kwyyywNNNwaaawmmmwk
kwyyywNNNwaaawmmmwk
kwwwwwwwwwwwwwwwwwk
kwEEEwyyywwwwwaaawk
kwEEEwyyywwwwwaaawk
kvvvvvvvvvvvvvvvvvk
kkkkkkkkkkkkkkkkkkk
..kk...........kk..`),
  veri: kapak('D', `
.......e.
....n..e.
.F..n..e.
.F..n..e.
.F..n..e.`),
  komut: izgara(`
.kkkkkkkkkkkkkkkkk.
kwwwwwwwwwwwwwwwwwk
kwxxxxxxxxxxxxxxxvk
kwxexxxxxxxxxxxxxvk
kwxxexxxxxxxxxxxxvk
kwxexxeeexxxxxxxxvk
kwxxxxxxxxxxxxxxxvk
kvvvvvvvvvvvvvvrvvk
.kkkkvvvvvvvvvkkkk.
....kkkkkkkkkkk....`),
  tasarim: izgara(`
kkkkkkkkkkkkkkkkkkk
kWWWWWWWWWWWWWWWWWk
kWrrrWWNNNNNWWWWyWk
kWrrrWNNNNNNNWWyyWk
kWrrrWNNNNNNNWyyyWk
kWWWWWWNNNNNWWWWWWk
kWmmmmmmmmWEEEEEEWk
kwwwwwwwwwwwwwwwwwk
kkkkkkkkkkkkkkkkkkk
...k...........k...`),
  yazi: izgara(`
....kkkkkkkkkkk....
....kWWWWWWWWWk....
....kWxxxxxxWWk....
.kkkkWWWWWWWWWkkkk.
kTTTTTTTTTTTTTTTTTk
kTUUUUUUUUUUUUUUUuk
kTWuWuWuWuWuWuWuWuk
kTuWuWuWuWuWuWuWuuk
kuuuuuuuuuuuuuuuuuk
.kkkkkkkkkkkkkkkkk.`),
  arama: kapak('s', `
.xxx....
x...x...
x...x...
.xxx....
....xx..
.....xx.`),
  gorsel: izgara(`
.....kkkkk.........
.kkkkkDDDkkkkkkkkk.
kddddddddddddddyydk
kDDDDDkkkkkDDDDDDDk
kDDDDknnNNNkDDDDDDk
kDDDDkWnNNBkDDDDDDk
kDDDDkNNNBBkDDDDDDk
kDDDDkNNBBBkDDDDDDk
kDDDDDkkkkkDDDDDDDk
.kkkkkkkkkkkkkkkkk.`),
  ses: izgara(`
......kkkkk........
.....ksSsSsk.......
.....kSsSsSk...kkk.
.....ksSsSsk..kDeDk
.....kkkkkkk..kDDDk
.......kDk....kDFDk
.......kDk....kDDDk
....kkkkDkkkk.kDrDk
....kddddddDk.kDDDk
....kkkkkkkkk..kkk.`),
  mesaj: izgara(`
.kkkkkkkkkkkkkkkkk.
kWvWWWWWWWWWWWWWvWk
kWWvWWWWWWWWWWWvWWk
kWWWvvWWWWWWWvvWWWk
kWWWWWvvWrWvvWWWWWk
kWWWWWWWvrvWWWWWWWk
kWWWWWWWWWWWWWWWWwk
kwwwwwwwwwwwwwwwwwk
.kkkkkkkkkkkkkkkkk.`),
  video: izgara(`
.kkkkkkkkkkkkkkkkk.
kxxxxxxxxxxxxxxxxxk
kxxxxxWxxxxxxxxnxxk
kxxxxxWWWxxxxxnnnxk
kxxxxxWWWWWxxxxnxxk
kxxxxxWWWxxxxxxxxxk
kxxxxxWxxxxxxxxxxxk
kyyyrrrrNNNNNgggxxk
kkkkkkkkkkkkkkkkkkk
.......kDDDk.......
....kkkkkkkkkkk....`),
  'ise-alma': izgara(`
...kkkkkkkkk.......
..kWWWWkWWWWk......
..kWaaWvvvvWk.kkkkk
..kWaaWvvvWWk.kTTTk
..kWAAWWWWWWk.kWWWk
..kWvvvvvvvWk.kWaWk
..kWWWWWWWWWk.kWvWk
..kWgWvvvvvWk.kkkkk
..kWgWvvvWWWk......
...kkkkkkkkk.......`),
}

// ---------------------------------------------------------------- masa üstü ufaklıklar (tabanları masada)
export const UFAK: Record<string, Izgara> = {
  kupa: izgara(`
.kkkkk..
kWWWWWkk
kWrrwWkk
kWWWwwkk
.kkkkk..`),
  bitki: izgara(`
..k.k..
.kgkGk.
kgGkGhk
.kGGhk.
.kkkkk.
.kppPk.
..kkk..`),
  kaktus: izgara(`
...k...
..kgk..
k.kGkk.
gkkGkGk
.kGGGk.
..kGhk.
.kkkkk.
.kaaAk.
..kkk..`),
  kitaplar: izgara(`
.kkkkkk.
krrrrrWk
.kkkkkkk
kTTTTTWk
kkkkkkk.
.kyyyyWk
.kkkkkkk`),
  lamba: izgara(`
..kkkkkk..
.kTUUTTTk.
kTTTTTTTTk
kLLLLLLLLk
.kkkkkkkk.
....kk....
...kk.....
....kk....
..kkkkkk..
.kdddDDDk.
.kkkkkkkk.`),
  kalemlik: izgara(`
r.k.N..
rky.N..
kkkkkk.
kmmmMk.
kmmmMk.
kmmmMk.
.kkkk..`),
  ordek: izgara(`
..kkk...
.kyyxk..
.kyyyCCk
kkyyykk.
kyyyyyk.
kYyyyYk.
.kkkkk..`),
  cerceve: izgara(`
.kkkkkk.
k222222k
k2nnnn2k
k2nyen2k
k2eeEE2k
k222222k
.kkkkkk.`),
  kagit: izgara(`
.kkkkkk.
kWWWWWWk
kWxxxWWk
kWWWWWWk
kwwwwwwk
.kkkkkk.`),
  kup: izgara(`
.kkkkk.
kLyyYYk
.kyyYk.
..kYk..
..kkk..
.k334k.
.kkkkk.`),
}

// ---------------------------------------------------------------- bitkiler, ışık, ufak zemin eşyası
export const ZEMIN: Record<string, Izgara> = {
  devetabani: izgara(`
.......kk....kk.....
......kggk..kGGk....
..kkk.kgGgkkGGhk....
.kgggkkgGGkGGhhkkk..
.kgGGgkkGGkGhkkGGGk.
..kgGGGkGhkhkkGGhhk.
.kkkGGGGkGkhkGGhhk..
kgggkkGGhGGkGGhkk...
kgGGGGkkGGhkGkkGGk..
.kkGGGGGkGkGkGGGhhk.
...kkGhhhGkhGGhhkk..
.....kkkhGhGhkkk....
........kGhk........
......kkkkkkkk......
.....kwWWWWwwvk.....
.....kkkkkkkkkk.....
......kTTTTTuk......
......kwWWwwvk......
......kwWWwwvk......
.......kwwwvk.......
........kkkk........`),
  pasakilici: izgara(`
.....k......
..k.kgk..k..
.kgkkGk.kGk.
.kgGkGkkGhk.
.kgGkGhkGhk.
..kgGGhGhkk.
.kkgGGhGhGk.
.kgkGGhGkhk.
.kgGGGhGhhk.
..kgGGhGhk..
..kkkkkkkk..
.kaaaaaaAAk.
.kkkkkkkkkk.
..kaaaaAAk..
..kaaaaAAk..
...kaaAAk...
....kkkk....`),
  fikus: izgara(`
.....kkkkk......
...kkgggGGkk....
..kggggGGGGhk...
.kgggGGGgGGhhk..
.kggGGggGGGGhk..
kgGGGgGGGGhGhhk.
kGGGGGGGhGGGhhk.
kGgGGGhGGGGhhhk.
.kGGGGGGGGhhhk..
.kkGGhGGhhhhkk..
...kkkh4hkkk....
......k4k.......
......k4k.......
....kkkkkkk.....
...kpppppPPk....
...kkkkkkkkk....
....kpppPPk.....
....kpppPPk.....
.....kkkkk......`),
  lambader: izgara(`
....kkkkkk....
...kWWwwwvk...
..kWWWwwwwvk..
.kLLLLLLLLLLk.
.kkkkkkkkkkkk.
......kk......
......kk......
......kk......
......kk......
......kk......
......kk......
......kk......
......kk......
......kk......
......kk......
...kkkkkkkk...
..kddddddDDk..
...kkkkkkkk...`),
  cop: izgara(`
..kkWkkWk..
.kWwWWwWWk.
kkkkkkkkkkk
kddSdSdSdDk
.kdSdSdSDk.
.kdSdSdSDk.
.kdSdSdSDk.
..kdSdSDk..
..kkkkkkk..`),
  koli: izgara(`
..kkkkkkkkkkkk..
.k11111vv11111k.
k111111vv111111k
kkkkkkkkkkkkkkkk
k222222vv222223k
k222222vv222223k
k22kk22222kk223k
k22222222222223k
k33333333333333k
.kkkkkkkkkkkkkk.`),
  supurge: izgara(`
...kkkkkk...
.kkssssssSk.
kssskkkksSSk
ksskkekkksSk
ksssskkssSSk
kkSSSSSSSSkk
.kzzzzzzzzk.
..kkkkkkkk..`),
  kediUyku: izgara(`
.......kk..kk......
......kCCkkCCk.....
..kkkkkCCCCCCkkk...
.kCCACCCCCCCCCACk..
kCCACCCACkkCkkCCCk.
kCACCCACCCCaCCCCCk.
kCCCCACCCCaaaCCCkk.
.kkCCCCCCCCCCCkkCCk
...kkkkkkkkkkkkCCAk
..............kkkk.`),
  kediOtur: izgara(`
.kk....kk.....
kCCk..kCCk....
kCaCkkCaCk....
kCCCCCCCCk....
kCkCCCCkCk.kk.
kCCCaaCCCkkCCk
.kCaaaaCk.kCAk
.kCCaaCCkkkCk.
kCACaaCACkCCk.
kCCCaaCCCCCk..
kCACaaCACkk...
kCCCaaCCCk....
kWWkaakWWk....
.kkkkkkkk.....`),
  armut: izgara(`
......kkkkkk......
....kkUUUUTTkk....
...kUUUUTTTTTTk...
..kUUUTTTTTTTTuk..
.kUUUTTTTTTTTTuuk.
.kUUTTkkTTkkTTTuk.
kUUTTTTTkkTTTTTuuk
kUTTTTTTTTTTTTuuuk
kTTTTTTTTTTTTuuuuk
kuTTTTTTTTTuuuuuuk
.kkuuuuuuuuuuuukk.
...kkkkkkkkkkkk...`),
  sehpa: izgara(`
.kkkkkkkkkkkkkkkkkkkkkkkk.
k111111111111111111111112k
k1WWWWk11111111111kkkk112k
k1WxxWWk111111111kWcck112k
k1WWWWWk111111111kWWWk112k
k12222211111111111kkk1122k
kkkkkkkkkkkkkkkkkkkkkkkkkk
k44444444444444444444445k.
.kkkkkkkkkkkkkkkkkkkkkkkk.`),
}

// ---------------------------------------------------------------- büyük bölgeler
export const kitaplik = (w: number, h: number, tohum = 3): Izgara => {
  const g = iz(w, h)
  pano(g, 0, 0, w, h, 'k', '4')
  kutu(g, 1, 1, w - 2, 4, '2'); kutu(g, 1, 1, w - 2, 1, '1'); kutu(g, 1, 5, w - 2, 1, 'k')
  const RENK = 'rTyNMEwBUaPm'
  let q = tohum
  const kat = Math.floor((h - 8) / 9)
  for (let r = 0; r < kat; r++) {
    const y = 6 + r * 9
    kutu(g, 2, y, w - 4, 8, '5')
    let x = 3
    while (x < w - 4) {
      q = (q * 37 + 11) % 997
      if (q % 11 === 0) { x += 2; continue }
      const e = q % 3 === 0 ? 3 : 2
      const by = 5 + (q % 3)
      if (x + e > w - 3) break
      const c = RENK[q % RENK.length]!
      kutu(g, x, y + 8 - by, e, by, c)
      if (e === 3) kutu(g, x + 1, y + 9 - by, 1, 1, 'W')
      x += e
      if (q % 5 === 0) x += 1
    }
    kutu(g, 1, y + 8, w - 2, 1, '2')
  }
  kutu(g, 1, h - 2, w - 2, 1, '5')
  return g
}
export const kanepe = (w: number, on: number, renk: 'T' | 'M' = 'T'): Izgara => {
  // sırtlık (figürün arkasında kalan kısım ayrıca basılır), kolçaklar, minder, ön yüz
  const [a, b, c] = renk === 'T' ? ['U', 'T', 'u'] : ['m', 'M', 'J']
  const h = 8 + on + 2
  const g = iz(w, h)
  pano(g, 0, 0, w, h, 'k', b!)
  kutu(g, 6, 1, w - 12, 6, a!)
  for (let x = 6; x < w - 8; x += 30) if (x > 6) kutu(g, x, 1, 1, 6, c!)
  kutu(g, 6, 6, w - 12, 1, b!); kutu(g, 6, 7, w - 12, 1, 'k')
  kutu(g, 1, 1, 4, 2, a!); kutu(g, w - 5, 1, 4, 2, a!); kutu(g, 5, 1, 1, h - 2, 'k'); kutu(g, w - 6, 1, 1, h - 2, 'k')
  kutu(g, 1, h - 2, w - 2, 1, c!); kutu(g, w - 2, 3, 1, h - 4, c!)
  return g
}
export const kanepeSirt = (w: number, renk: 'T' | 'M' = 'T'): Izgara => {
  const [a, b, c] = renk === 'T' ? ['U', 'T', 'u'] : ['m', 'M', 'J']
  const g = iz(w, 18)
  pano(g, 0, 0, w, 18, 'k', b!)
  kutu(g, 2, 1, w - 4, 2, a!)
  for (let x = 30; x < w - 8; x += 30) kutu(g, x, 3, 1, 14, c!)
  for (let x = 15; x < w - 8; x += 30) nokta(g, x, 9, c!)
  return g
}
export const mutfak = (w: number): Izgara => {
  const g = iz(w, 33)
  // tezgâh
  pano(g, 0, 13, w, 20, 'k', 'U')
  kutu(g, 1, 14, w - 2, 6, 'w'); kutu(g, 1, 14, w - 2, 1, 'W'); kutu(g, 1, 19, w - 2, 1, 'v'); kutu(g, 1, 20, w - 2, 1, 'k')
  for (let x = 1; x < w - 4; x += 14) { kutu(g, x + 13, 21, 1, 10, 'T'); kutu(g, x + 10, 23, 1, 3, 'W') }
  kutu(g, 1, 31, w - 2, 1, 'T')
  // kahve makinesi
  bas(g, 3, 0, izgara(`
.kkkkkkkkkkkk.
krrrrrrrrrrrRk
krWWWrrkkkrrRk
krrrrrrkekrrRk
kRRRRRRRRRRRRk
kkkkkkkkkkkkkk
.kxxxxkkxxxRk.
.kxxxxWWxxxRk.
.kxxxWWWWxxRk.
.kxxxWccWxxRk.
.kxxxxWWxxxRk.
kRRRRRRRRRRRRk
kddddddddddddk
kddddddddddddk
.kkkkkkkkkkkk.`))
  // evye ve musluk
  if (w >= 44) { bas(g, 21, 8, izgara(`
...kkkk........
..kSkkSk.......
..kSk.kk.......
..kSk..........
kkkkkkkkkkkkkkk
kSSSSSSSSSSSSSk
kszzzzzzzzzzzsk
kszNNNNNNNNzzsk
kkkkkkkkkkkkkkk`)) }
  if (w >= 58) bas(g, 40, 6, izgara(`
....k.......
...kGk.kk...
..kkkkkkCk..
.kkrrkCCkCk.
kerrrkCCCCkk
kErrrRkCCkyk
kkkkkkkkkkkk
.kwwwwwwwwk.
..kwwwwwwk..
...kkkkkk...`))
  if (w >= 74) bas(g, 55, 4, izgara(`
..kkkkkkk..
.ksssssssk.
.kWnnnnWSk.
.ksnnnnsSk.
.ksssssssk.
.kkkkkkkkk.
.kddddddDk.
.kddFdddDk.
.kddddddDk.
.kkkkkkkkk.`))
  return g
}
export const buzdolabi = (): Izgara => izgara(`
.kkkkkkkkkkkkkkkkk.
kWWWWWWWWWWWWWWWWWk
kwwwwwwwwwwwwwwwwvk
kwwwwwwwwwwwwwwwwvk
kvvvvvvvvvvvvvvvvvk
kkkkkkkkkkkkkkkkkkk
kWWWWWWWWWWWWWWWWvk
kWwwwwwwwwwwwwkwwvk
kWwyywwwwwwwwwkwwvk
kWwyywwrrwwwwwkwwvk
kWwwwwwrrwwwwwkwwvk
kWwwwwwwwwwwwwwwwvk
kvvvvvvvvvvvvvvvvvk
kkkkkkkkkkkkkkkkkkk
kWWWWWWWWWWWWWWWWvk
kWwwwwwwwwwwwwkwwvk
kWwWWWWwwwwwwwkwwvk
kWwWxxWwwNNwwwkwwvk
kWwWWWWwwNNwwwkwwvk
kWwWxxWwwwwwwwwwwvk
kWwWWWWwwwwwwwwwwvk
kWwwwwwwwwwwwwwwwvk
kWwwwwwwwwwwwwwwwvk
kWwwwwwwwwwwwwwwwvk
kWwwwwwwwwwwwwwwwvk
kWwwwwwwwwwwwwwwwvk
kvvvvvvvvvvvvvvvvvk
kvvvvvvvvvvvvvvvvvk
.kkkkkkkkkkkkkkkkk.`)
export const sunucu = (n: number): Izgara => {
  const g = iz(n * 17 + 1, 36)
  for (let i = 0; i < n; i++) {
    const x = i * 17
    pano(g, x, 0, 18, 36, 'k', 'D')
    kutu(g, x + 1, 1, 16, 5, 'd'); kutu(g, x + 1, 1, 16, 1, 'S'); kutu(g, x + 1, 6, 16, 1, 'k')
    for (let r = 0; r < 6; r++) {
      const y = 8 + r * 4
      kutu(g, x + 2, y, 14, 3, 'x'); kutu(g, x + 3, y + 1, 5, 1, 'd')
      nokta(g, x + 11, y + 1, (r + i) % 3 === 0 ? 'F' : 'e'); nokta(g, x + 13, y + 1, (r * 2 + i) % 4 === 1 ? 'n' : 'e')
    }
    kutu(g, x + 1, 33, 16, 2, 'x')
  }
  return g
}
export const testTezgahi = (): Izgara => {
  const g = iz(50, 31)
  pano(g, 0, 12, 50, 19, 'k', 'd')
  kutu(g, 1, 13, 48, 7, 'w'); kutu(g, 1, 13, 48, 1, 'W'); kutu(g, 1, 19, 48, 1, 'v'); kutu(g, 1, 20, 48, 1, 'k')
  for (const x of [3, 19, 35]) { kutu(g, x, 22, 12, 7, 'D'); kutu(g, x + 4, 24, 4, 1, 'S') }
  bas(g, 3, 1, izgara(`
...kkk....
...kWk....
...kWk....
..kWWWk...
..kWWWWk..
.kWeeeWWk.
.keeWeeeek
keeeeeWeek
keWeeeeeek
keeeeeeeek
.kkkkkkkk.`))
  bas(g, 16, 4, izgara(`
.kkkkkkkkkkk.
kDDDDDDDDDDDk
kDxxxxxxxxxDk
kDxexxxexxxDk
kDxexexexexDk
kDxxexxxexxDk
kDDDDDDDDDDDk
.kkkkkkkkkkk.
...kkkkkk....
..kSSSSSSk...
..kkkkkkkk...`))
  bas(g, 33, 6, izgara(`
.k...k...k...
kWk.kWk.kWk..
knk.kWk.kyk..
knk.kmk.kyk..
knk.kmk.kyk..
k11111111111k
k33333333333k
.kkkkkkkkkkk.`))
  return g
}
export const cizimMasasi = (): Izgara => {
  const g = iz(44, 33)
  // eğik tabla
  pano(g, 2, 0, 40, 22, 'k', '2'); kutu(g, 4, 2, 36, 17, 'W'); kutu(g, 3, 20, 38, 1, '3')
  kutu(g, 6, 4, 14, 9, 'N'); kutu(g, 7, 9, 5, 4, 'E'); kutu(g, 12, 7, 7, 6, 'G'); kutu(g, 14, 5, 3, 2, 'y')
  kutu(g, 23, 4, 6, 4, 'r'); kutu(g, 30, 4, 6, 4, 'm'); kutu(g, 23, 9, 6, 4, 'y'); kutu(g, 30, 9, 6, 4, 'U')
  kutu(g, 6, 15, 20, 1, 'v'); kutu(g, 6, 17, 13, 1, 'v')
  bas(g, 27, 12, izgara(`
......kk
.....k1k
....k1k.
...k1k..
..krk...
..kk....`))
  kutu(g, 6, 22, 3, 10, 'k'); kutu(g, 35, 22, 3, 10, 'k'); kutu(g, 7, 22, 1, 9, '3'); kutu(g, 36, 22, 1, 9, '3'); kutu(g, 9, 27, 26, 1, 'k'); kutu(g, 9, 28, 26, 1, '3'); kutu(g, 9, 29, 26, 1, 'k')
  return g
}
export const toplanti = (w: number): Izgara => {
  const g = iz(w, 34)
  for (let x = 8; x < w - 14; x += 18) { pano(g, x, 0, 12, 9, 'k', 'P'); kutu(g, x + 2, 1, 8, 1, 'p') }
  pano(g, 0, 6, w, 22, 'k', '4'); pano(g, 2, 5, w - 4, 24, 'k', '4')
  kutu(g, 2, 7, w - 4, 13, '1'); kutu(g, 3, 6, w - 6, 1, 'w'); kutu(g, 1, 9, 1, 9, '1'); kutu(g, w - 2, 9, 1, 9, '2')
  for (let x = 8; x < w - 12; x += 16) kutu(g, x, 17, 7, 1, '2')
  kutu(g, 2, 20, w - 4, 1, 'k'); kutu(g, 3, 27, w - 6, 1, '5')
  bas(g, 6, 9, izgara(`
kkkkkkkk
kWWWWWWk
kWxxxxWk
kWWWWWWk
kkkkkkkk`))
  bas(g, Math.floor(w / 2) - 7, 8, izgara(`
.kkkkkkkkkkkk.
kNNNNNNNNNNNNk
kNWWWNNNyNNNNk
kNNNNNNyyyNNNk
.kkkkkkkkkkkk.`))
  bas(g, w - 14, 9, UFAK.kupa!)
  for (let x = 8; x < w - 14; x += 18) { pano(g, x, 25, 12, 9, 'k', 'P'); kutu(g, x + 1, 26, 10, 2, 'p') }
  return g
}
export const okumaKoltugu = (): Izgara => izgara(`
...kkkkkkkkkkkkkk...
..kmmmmmmmmmmmmMMk..
.kmMMMMMMMMMMMMMMMk.
.kmMMMMMMMMMMMMMMJk.
.kmMMMJMMMMMMJMMMJk.
.kmMMMMMMMMMMMMMMJk.
kkkMMMMMMMMMMMMMMkkk
kmmkMMMMMMMMMMMMkmMk
kmMkkkkkkkkkkkkkkMMk
kmMkmmmmmyyymmmmkMJk
kmMkmmmmyyYyymmmkMJk
kmMkmMMMMMMMMMMMkMJk
kmMkkkkkkkkkkkkkkMJk
kMMkMMMMMMMMMMMJkMJk
kMMkMMMMMMMMMMJJkJJk
kkkkJJJJJJJJJJJJkkkk
.kkkkkkkkkkkkkkkkkk.
..kk............kk..`)
export const atari = (): Izgara => izgara(`
..kkkkkkkkkkkkkkkk..
.kJJJJJJJJJJJJJJJJk.
kFFnFFFnFFFnFFFnFFFk
kFnnnFnnnFnnnFnnnFFk
kkkkkkkkkkkkkkkkkkkk
kMkxxxxxxxxxxxxxxkMk
kMkxexxxxxxFxxxxxkMk
kMkxxxxeexxxxxFxxkMk
kMkxxxeeeexxxxxxxkMk
kMkxxxxxxxxxnxxxxkMk
kMkxxxxxxxxnnnxxxkMk
kMkxxxxxxxxxxxxxxkMk
kkkkkkkkkkkkkkkkkkkk
kmrrmmmmmmmyymeemmMk
kmrrmkkmmmmyymeemmMk
kmmmmkkmmmmmmmmmmmMk
kkkkkkkkkkkkkkkkkkkk
.kJMMMMMMMMMMMMMMJk.
.kJMMMMFFFFFFMMMMJk.
.kJMMMMMFFFFMMMMMJk.
.kJMMMMMMFFMMMMMMJk.
.kJMMMMMMMMMMMMMMJk.
.kJMMMkkkkkkkkMMMJk.
.kJMMMkxxFxxxkMMMJk.
.kJMMMkkkkkkkkMMMJk.
.kJMMMMMMMMMMMMMMJk.
.kJJJJJJJJJJJJJJJJk.
.kkkkkkkkkkkkkkkkkk.`)
export const yazici = (): Izgara => izgara(`
....kkkkkkkkkkkk....
....kWWWWWWWWWWk....
....kWxxxxxxxWWk....
.kkkkWWWWWWWWWWkkkk.
ksssssssssssssssssSk
kssssssssssssssseeSk
kSSSSSSSSSSSSSSSSSSk
kkkkkkkkkkkkkkkkkkkk
kdddddddddddddddddDk
kdkkkkkkkkkkkkkkkdDk
kdkWWWWWWWWWWWWWkdDk
kdkkkkkkkkkkkkkkkdDk
kdddddddddddddddddDk
kdDDDDDDDDDDDDDDDdDk
kdddddddddddddddddDk
kdDDDDDDDDDDDDDDDdDk
kDDDDDDDDDDDDDDDDDDk
.kkkkkkkkkkkkkkkkkk.`)
export const masaTenisi = (): Izgara => {
  const g = iz(62, 30)
  pano(g, 0, 2, 62, 20, 'k', 'E'); kutu(g, 1, 3, 60, 1, 'W'); kutu(g, 1, 19, 60, 1, 'W'); kutu(g, 1, 3, 1, 17, 'W'); kutu(g, 60, 3, 1, 17, 'W'); kutu(g, 2, 11, 58, 1, 'G')
  kutu(g, 1, 20, 60, 1, 'k'); kutu(g, 1, 21, 60, 2, 'h'); kutu(g, 0, 23, 62, 1, 'k')
  for (const x of [4, 54]) { kutu(g, x, 23, 4, 6, 'k'); kutu(g, x + 1, 23, 2, 5, 'S') }
  // file
  kutu(g, 29, 0, 3, 23, 'k'); kutu(g, 30, 1, 1, 21, 'W'); for (let y = 3; y < 21; y += 3) nokta(g, 30, y, 'S')
  bas(g, 8, 8, ['.kkk...', 'krrrk..', 'krrrkk.', '.kkk22k', '....kk.']); bas(g, 47, 5, ['..kkk.', '.kNNNk', 'kkNNNk', '22kkk.'])
  kutu(g, 21, 7, 2, 2, 'W'); kutu(g, 21, 9, 2, 1, 'h')
  return g
}
export const akvaryum = (): Izgara => {
  const g = iz(36, 32)
  pano(g, 0, 0, 36, 21, 'k', 'N'); kutu(g, 1, 1, 34, 2, 'n'); kutu(g, 1, 1, 1, 18, 'n'); kutu(g, 1, 17, 34, 3, '1'); kutu(g, 1, 16, 34, 1, 'B')
  for (const [x, b] of [[5, 7], [7, 5], [27, 9], [29, 6]] as const) kutu(g, x, 17 - b, 1, b, 'g')
  bas(g, 10, 6, ['..CCC..', 'C.CCCxC', 'CCCWCCC', 'C.CCCC.']); bas(g, 19, 11, ['.yyy.', 'yxyyyy', '.yyy.y'].map(q => q)); bas(g, 21, 4, ['.mm.m', 'xmmmm', '.mm.m'])
  nokta(g, 17, 4, 'W'); nokta(g, 18, 7, 'W'); nokta(g, 9, 3, 'W')
  pano(g, 0, 20, 36, 12, 'k', '4'); kutu(g, 1, 21, 34, 1, '2'); kutu(g, 17, 23, 1, 7, '5'); kutu(g, 14, 25, 2, 1, 'y'); kutu(g, 19, 25, 2, 1, 'y')
  return g
}
/** Alçak bölme: adaları ayırır, üstünde küçük saksılar durur. */
export const bolme = (h: number): Izgara => {
  const g = iz(8, h)
  pano(g, 0, 0, 8, h, 'k', '3')
  kutu(g, 1, 1, 6, h - 11, '1'); kutu(g, 1, 1, 1, h - 11, 'w'); kutu(g, 6, 1, 1, h - 11, '2')
  kutu(g, 1, h - 10, 6, 1, 'k'); kutu(g, 1, h - 9, 6, 7, '3'); kutu(g, 1, h - 2, 6, 1, '4')
  return g
}

// ---------------------------------------------------------------- duvar eşyası
export const pencere = (w: number, h: number, evre: string, tohum = 1): Izgara => {
  const g = iz(w, h)
  pano(g, 0, 0, w, h, 'k', 'W')
  const [x0, y0, iw, ih] = [3, 3, w - 6, h - 8]
  kutu(g, 2, 2, w - 4, ih + 2, 'k')
  // gök üç bant; harfler çizim anında evreye göre boyanır
  const b1 = Math.round(ih * 0.36)
  const b2 = Math.round(ih * 0.68)
  for (let j = 0; j < ih; j++) kutu(g, x0, y0 + j, iw, 1, j < b1 ? '!' : j < b2 ? '"' : '$')
  if (evre === 'gece') {
    for (let i = 0; i < 7; i++) nokta(g, x0 + 1 + ((i * 11 + tohum * 5) % (iw - 2)), y0 + 1 + ((i * 7 + tohum) % Math.max(2, b2 - 2)), i % 3 ? 'n' : 'L')
    if (tohum % 2) bas(g, x0 + iw - 12, y0 + 2, ['.LL..', 'LL...', 'LL...', 'LLL.L', '.LLL.'])
  } else {
    if (tohum % 2) bas(g, x0 + iw - 12, y0 + (evre === 'gunduz' ? 2 : b2 - 3), ['.LLL.', 'LLLLL', 'LLLLL', 'LLLLL', '.LLL.'], { harf: { L: evre === 'gunduz' ? 'L' : 'F' } })
    bas(g, x0 + 3 + ((tohum * 5) % 6), y0 + 5, ['..%%%...', '%%%%%%%.', '.%%%%%%%'])
  }
  // karşı binalar ve ağaç tepeleri
  let q = tohum * 13
  for (let i = 0; i < iw; ) {
    q = (q * 31 + 7) % 101
    const e = Math.min(4 + (q % 4), iw - i)
    const by = 3 + (q % Math.max(3, Math.floor(ih * 0.32)))
    kutu(g, x0 + i, y0 + ih - by, e, by, '&')
    if (evre !== 'gunduz') for (let r = 1; r < by - 1; r += 2) if ((q + r) % 3) nokta(g, x0 + i + 1 + (r % Math.max(1, e - 2)), y0 + ih - by + r, 'F')
    i += e
  }
  // kayıtlar
  kutu(g, x0 + Math.floor(iw / 2) - 1, y0, 2, ih, 'W'); kutu(g, x0, y0 + Math.floor(ih * 0.42), iw, 1, 'W')
  // perde: iki yana toplanmış, altta bağlı
  const ph = Math.round(ih * 0.8)
  for (let j = 0; j < ph; j++) {
    const e = j < ph * 0.35 ? 6 : j < ph * 0.6 ? 5 : j < ph * 0.75 ? 3 : 4
    const bag = j === Math.floor(ph * 0.68)
    kutu(g, x0, y0 + j, e, 1, bag ? 'y' : 'a'); kutu(g, x0 + iw - e, y0 + j, e, 1, bag ? 'y' : 'a')
    if (!bag) { nokta(g, x0 + 2, y0 + j, 'A'); nokta(g, x0 + e - 1, y0 + j, 'A'); nokta(g, x0 + iw - 3, y0 + j, 'A'); nokta(g, x0 + iw - 1, y0 + j, 'A') }
  }
  kutu(g, 2, 2, w - 4, 1, '3')
  // denizlik
  kutu(g, 0, h - 4, w, 4, 'k'); kutu(g, 1, h - 3, w - 2, 1, 'W'); kutu(g, 1, h - 2, w - 2, 1, 'v')
  return g
}
export const saksiPencere = izgara(`
..g..g.G..
.gGgGGgGh.
.kkkkkkkk.
.kaaaaAAk.
..kkkkkk..`)
export const saat = (h: number, m: number): Izgara => {
  const g = izgara(`
....kkkkkkk....
..kk1111111kk..
.k11WWWWWWW12k.
.k1WWWWxWWWW2k.
k1WWWWWWWWWWW2k
k1WWWWWWWWWWW2k
k1WWWWWWWWWWW2k
k1WxWWWWWWWxW2k
k1WWWWWWWWWWW2k
k1WWWWWWWWWWW2k
k1WWWWWWWWWWW2k
.k1WWWWxWWWW2k.
.k12WWWWWWW22k.
..kk2222222kk..
....kkkkkkk....`)
  const kol = (a: number, r: number, c: string) => { for (let i = 0; i <= r * 2; i++) nokta(g, Math.round(7 + (Math.sin(a) * i) / 2), Math.round(7 - (Math.cos(a) * i) / 2), c) }
  kol((m / 60) * 2 * Math.PI, 4, 'z'); kol((((h % 12) + m / 60) / 12) * 2 * Math.PI, 3, 'k'); nokta(g, 7, 7, 'r')
  return g
}
export const yaziTahtasi = (w: number, h: number, bitti: number, toplam: number): Izgara => {
  const g = iz(w, h)
  pano(g, 0, 0, w, h, 'k', 'S'); kutu(g, 2, 2, w - 4, h - 6, 'W'); kutu(g, 2, 2, w - 4, 1, 'w')
  kutu(g, 1, h - 3, w - 2, 2, 's'); kutu(g, 4, h - 4, 4, 1, 'r'); kutu(g, 9, h - 4, 4, 1, 'N'); kutu(g, w - 9, h - 4, 5, 1, 'D')
  // maddeler: iki sütun, biten yeşil işaretli
  const n = Math.min(toplam, 8)
  const kat = Math.max(1, Math.floor((h - 9) / 5))
  const sutun = Math.max(1, Math.ceil(n / kat))
  const sw = Math.floor((w - 6) / sutun)
  for (let i = 0; i < n; i++) {
    const x = 4 + Math.floor(i / kat) * sw
    const y = 4 + (i % kat) * 5
    if (i < bitti) { kutu(g, x, y, 3, 3, 'e'); kutu(g, x + 5, y + 1, Math.max(2, sw - 8), 1, 'v') } else { kutu(g, x, y, 3, 3, i === bitti ? 'F' : 'S'); nokta(g, x + 1, y + 1, 'W'); kutu(g, x + 5, y + 1, Math.max(2, sw - 8 - (i % 2) * 2), 1, 'z') }
  }
  return g
}
/** Haftanın yolu: geçen kısım dolu, "biter" sonrası kırmızı, sonda yenilenme bayrağı. */
export const haftaCizelgesi = (w: number, h: number, simdi: number, biter: number | undefined, ust = 4): Izgara => {
  const g = iz(w, h)
  pano(g, 0, 0, w, h, 'k', '3'); kutu(g, 1, 1, w - 2, 1, '1'); kutu(g, 2, 2, w - 4, h - 4, 'W'); kutu(g, 2, h - 3, w - 4, 1, 'v')
  const x0 = 5
  const iw = w - 13
  const yy = h - 10
  const X = (t: number) => x0 + Math.round(Math.max(0, Math.min(1, t)) * iw)
  for (let i = 0; i <= 7; i++) kutu(g, X(i / 7), 4, 1, yy - 4, 'w')
  pano(g, x0 - 1, yy, iw + 3, 6, 'k', 'v')
  kutu(g, x0, yy + 1, X(simdi) - x0 + 1, 4, 'T'); kutu(g, x0, yy + 1, X(simdi) - x0 + 1, 1, 'U')
  const son = biter === undefined ? 1 : biter
  for (let x = X(simdi) + 1; x < X(son); x++) if (x % 3) kutu(g, x, yy + 1, 1, 4, 'U')
  if (biter !== undefined && biter < 1) { kutu(g, X(biter), yy + 1, X(1) - X(biter) + 1, 4, 'r'); kutu(g, X(biter), yy + 1, X(1) - X(biter) + 1, 1, 'a') }
  for (let i = 1; i < 7; i++) kutu(g, X(i / 7), yy + 1, 1, 4, 'k')
  // direk, üstteki gün adlarına değmez
  const D = Math.max(5, Math.min(9, yy - ust))
  const bayrak = (x: number, c: string, c2: string) => { kutu(g, x, yy - D, 1, D + 1, 'k'); kutu(g, x + 1, yy - D, 5, 4, c); kutu(g, x + 1, yy - D + 3, 5, 1, c2); nokta(g, x + 5, yy - D + 1, 'W') }
  if (biter !== undefined && biter < 1) bayrak(X(biter), 'r', 'R')
  bayrak(X(1), 'e', 'E')
  // şimdi: küçük iğne
  const n = X(simdi)
  bas(g, n - 3, yy - 6, ['.kkkkk.', 'kFFFFFk', 'kFFWFFk', '.kFFFk.', '..kFk..', '...k...'])
  return g
}
export const sebil = (dolu: number): Izgara => {
  const g = izgara(`
.....kkkkkk.....
....kssssssk....
...kWWWWWWWSk...
..kWWWWWWWWWSk..
..kWWWWWWWWWSk..
..kWWWWWWWWWSk..
..kWWWWWWWWWSk..
..kWWWWWWWWWSk..
..kWWWWWWWWWSk..
..kWWWWWWWWWSk..
..kWWWWWWWWWSk..
...kWWWWWWWSk...
....kkkkkkkk....
..kkkkkkkkkkkk..
.kwWWWWWWWWWwvk.
.kwWNNWWWWrrwvk.
.kwWWWWWWWWWwvk.
.kwwkkwwwwkkwvk.
.kwwwwwwwwwwwvk.
.kvkkkkkkkkkkvk.
.kwwwwwwwwwwwvk.
.kwwwwwwwwwwwvk.
.kvvvvvvvvvvvvk.
.kkkkkkkkkkkkkk.`)
  const n = Math.round((Math.max(0, Math.min(100, dolu)) / 100) * 10)
  const renk = dolu >= 85 ? 'C' : 'N'
  for (let j = 0; j < n; j++) for (let x = 3; x < 13; x++) if ('WS'.includes(g.p[(11 - j) * g.w + x]!)) nokta(g, x, 11 - j, j === n - 1 ? 'n' : x > 10 ? 'B' : renk)
  if (n > 3) nokta(g, 6, 9, 'n')
  if (n > 5) nokta(g, 9, 7, 'n')
  return g
}
/** Erzak rafı: on kavanoz, her biri haftalık hakkın onda biri. */
export const erzak = (kalan: number): Izgara => {
  const g = iz(42, 25)
  pano(g, 0, 0, 42, 25, 'k', '3'); kutu(g, 1, 1, 40, 2, '1'); kutu(g, 1, 3, 40, 1, 'k')
  kutu(g, 2, 4, 38, 9, '5'); kutu(g, 2, 15, 38, 8, '5'); kutu(g, 1, 13, 40, 1, '1'); kutu(g, 1, 14, 40, 1, 'k'); kutu(g, 1, 23, 40, 1, '2')
  const n = kalan <= 0 ? 0 : Math.max(1, Math.round(kalan / 10))
  const RENK = ['C', 'r', 'E', 'y', 'M']
  for (let i = 0; i < 10; i++) {
    const x = 4 + (i % 5) * 7
    const y = i < 5 ? 15 : 5
    const dolu = i < n
    if (dolu) {
      const c = kalan < 15 ? 'r' : RENK[(i * 2 + (i < 5 ? 0 : 1)) % 5]!
      kutu(g, x, y + 1, 6, 7, c); kutu(g, x, y + 1, 1, 7, 'W'); kutu(g, x + 1, y, 4, 1, 'W'); kutu(g, x + 1, y + 3, 4, 3, 'W'); kutu(g, x + 2, y + 4, 2, 1, c)
    } else { kutu(g, x, y + 7, 6, 1, '4'); kutu(g, x, y + 2, 1, 5, '4'); kutu(g, x + 5, y + 2, 1, 5, '4'); kutu(g, x + 1, y + 1, 4, 1, '4') }
  }
  return g
}
export const kapi = (h: number): Izgara => {
  const g = iz(28, h)
  pano(g, 0, 0, 28, h + 1, 'k', 'W'); kutu(g, 1, 1, 1, h - 1, 'w'); kutu(g, 26, 1, 1, h - 1, 'v')
  kutu(g, 3, 3, 22, h - 3, 'k'); kutu(g, 4, 4, 20, h - 4, 'T'); kutu(g, 4, 4, 1, h - 4, 'U'); kutu(g, 23, 4, 1, h - 4, 'u')
  kutu(g, 7, 7, 14, Math.floor(h * 0.4), 'k'); kutu(g, 8, 8, 12, Math.floor(h * 0.4) - 2, '"'); kutu(g, 8, 8, 5, 1, 'W'); kutu(g, 8, 9, 3, 2, 'W')
  const y = 9 + Math.floor(h * 0.4)
  kutu(g, 7, y + 2, 14, Math.max(2, h - y - 6), 'u'); kutu(g, 8, y + 3, 12, Math.max(1, h - y - 8), 'T')
  kutu(g, 20, y - 1, 3, 2, 'y')
  return g
}
/** Kapı aralık: kanat içeri döner, arkada koridor görünür. */
export const kapiAcik = (h: number): Izgara => {
  const g = kapi(h)
  kutu(g, 4, 4, 20, h - 4, 'J'); kutu(g, 9, 4, 15, 2, 'k'); kutu(g, 9, h - 7, 15, 7, '4'); kutu(g, 9, h - 7, 15, 1, '3')
  kutu(g, 14, 7, 5, 3, 'L'); kutu(g, 13, 10, 7, 1, 'F')
  kutu(g, 4, 4, 5, h - 4, 'T'); kutu(g, 4, 4, 1, h - 4, 'U'); kutu(g, 8, 4, 1, h - 4, 'u'); kutu(g, 9, 4, 1, h - 4, 'k')
  return g
}
export const tablo = (i: number): Izgara => i % 2 ? izgara(`
kkkkkkkkkkkkkkkk
k22222222222223k
k2JJJJJJJJJJJJ3k
k2JLJJJJJLJJJJ3k
k2JJJJLLJJJJLJ3k
k2JJJLLLLJJJJJ3k
k2JLJJLLJJJLJJ3k
k2MMMMMMMMMMMM3k
k2mmMMMmmmMMmm3k
k33333333333333k
kkkkkkkkkkkkkkkk`) : izgara(`
kkkkkkkkkkkkkkkk
k22222222222223k
k2wwwwwwwwwwww3k
k2wwAwwwwAwwww3k
k2wwAAAAAAwwww3k
k2wwAkAAkAwwUw3k
k2wwAAaaAAwUUw3k
k2wwwAAAAwwwUw3k
k2UUUUUUUUUUUU3k
k33333333333333k
kkkkkkkkkkkkkkkk`)
/** Duvarda asılı saksı: sarkan dallar. */
export const sarmasik = (): Izgara => izgara(`
......kk......
.....k..k.....
....k....k....
..kkkkkkkkkk..
..kaaaaaaAAk..
..kaaaaaAAAk..
.gGkaaaaAAkGh.
gGG.kkkkkk.gGh
.gGg.gG.gGh.Gh
.G.Gh.Gg.Gh.g.
gGh.G.hG.gG.Gh
.G..gG.G..Gh.h
.gG..G.gh..G..
..h..h..h..h..`)
export const duvarRafi = (): Izgara => izgara(`
..g.g...............kk...
.gGgGg..kkk.kk.....kyyk..
gGGhGGg.krkkTkkk..kyyYYk.
.gGhGhg.krkkTkMk..kkyYkk.
..kkkk..krkkTkMkkk.k44k..
.kppPk..krkkTkMkykkk44k..
kkkkkkkkkkkkkkkkkkkkkkkkk
k11111111111111111111112k
kkkkkkkkkkkkkkkkkkkkkkkkk
..k3k...............k3k..
...k.................k...`)

// ---------------------------------------------------------------- durum balonları
export const BALON: Record<'bekliyor' | 'takildi' | 'bitti' | 'dusunuyor' | 'uyku' | 'deneyen', Izgara> = {
  deneyen: izgara(`
.kkkkkkkkk.
kWWWWWWWWWk
kWWWBBBWBWk
kWWBWWWBBWk
kWBWWWBBBWk
kWBWWWWWWWk
kWBWWWWWBWk
kWWBWWWBWWk
kWWWBBBWWWk
.kkkkWkkkk.
....kWk....
.....k.....`),
  bekliyor: izgara(`
.kkkkkkk.
kFFFFFFFk
kFFkkFFFk
kFFkkFFFk
kFFkkFFFk
kFFFFFFFk
kFFkkFFFk
kFFFFFFFk
.kkkFkkk.
...kFk...
....k....`),
  takildi: izgara(`
..kkkkkkk..
.kqqqqqqqk.
kqqqqqqqqqk
kqqWqqqWqqk
kqqqWqWqqqk
kqqqqWqqqqk
kqqqWqWqqqk
kqqWqqqWqqk
kqqqqqqqqqk
.kqqqqqqqk.
..kkkkkkk..`),
  bitti: izgara(`
.kkkkkkkk.
kjjjjjjjjk
kjjjjjjWjk
kjjjjjWWjk
kjWjjWWjjk
kjWWWWjjjk
kjjWWjjjjk
kjjjjjjjjk
.kkkkkkkk.`),
  dusunuyor: izgara(`
.kkkkkkkkkk.
kWWWWWWWWWWk
kWWWWWWWWWWk
kWkkWkkWkkWk
kWkkWkkWkkWk
kWWWWWWWWWWk
.kkkWWkkkkk.
...kWk......
....k.......`),
  uyku: izgara(`
kkkkkk....
kWWWWk....
kkkWk.....
.kWkkkkkk.
kWWWWkWWk.
kkkkkkWkk.
....kWWk..
....kkkk..`),
}

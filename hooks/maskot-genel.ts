// Yayın kopyası: MASKOTLAR ile aynı arayüz, içinde yalnız özgün ve markasız çizimler.
import { bas, nokta, oku, satirlar } from './piksel'
import type { Izgara } from './piksel'
import { ESYA, ROBOT_MASKOT, YILDIZ_MASKOT, goz } from './maskot-ortak'
import type { KadroOzeli, Maskot, MaskotAdi } from './maskot-ortak'
import { DUNYA, hacim, icine, pozlu, tablo, yanak } from './maskot-dunya'

const koy = (g: Izgara, x: number, y: number, s: Izgara) => bas(g, x - 1, y - 1, s)
/** Gövdenin ve kafanın arkasına: yalnız boş hücrelere basar. */
const arkaya = (g: Izgara, x: number, y: number, s: Izgara) => {
  for (let j = 0; j < s.h; j++) for (let i = 0; i < s.w; i++) { const c = oku(s, i, j); if (c && !oku(g, x + i, y + j)) nokta(g, x + i, y + j, c) }
}

// ---------------------------------------------------------------- kil rengi tilki
const TILKI = hacim(satirlar(`
..bb..................bb..
..bbbb..............bbbb..
..bbbbbb..........bbbbbb..
..bbbbbbbbbbbbbbbbbbbbbb..
..bbbbbbbbbbbbbbbbbbbbbb..
.bbbbbbbbbbbbbbbbbbbbbbbb.
.bbbbbbbbbbbbbbbbbbbbbbbb.
bbbbbbbbbbbbbbbbbbbbbbbbbb
bbbbbbbbbbbbbbbbbbbbbbbbbb
bbbbbbbbbbbbbbbbbbbbbbbbbb
bbbbbbbbbbbbbbbbbbbbbbbbbb
bbbbbbbbbbbbbbbbbbbbbbbbbb
.bbbbbbbbbbbbbbbbbbbbbbbb.
..bbbbbbbbbbbbbbbbbbbbbb..
....bbbbbbbbbbbbbbbbbb....
......bbbbbbbbbbbbbb......
........bbbbbbbbbb........`))
const TILKI_YANAK = satirlar(`
fff....................fff
fffff................fffff
fffffff............fffffff
fffffffff........fffffffff
.ffffffffffffffffffffffff.
..ffffffffffffffffffffff..
....ffffffffffffffffff....
......ffffffffffffff......
........gggggggggg........`)
const TILKI_KUYRUK = hacim(satirlar(`
.....fff.
...ffffff
..bbfffff
.bbbbffff
bbbbbbbb.
bbbbbbbb.
bbbbbbb..
bbbbb....`))
const TILKI_MASKOT: Maskot = {
  ad: 'Claude',
  tepe: 7,
  renk: { ...ESYA, '#': '#4A1E16', l: '#F6A67C', b: '#DB7347', d: '#AD4E2E', e: '#3A1712', f: '#FFF3E2', g: '#E8CDB6', p: '#F59A86', i: '#6B2D20' },
  ciz: pozlu(p => ({
    kafa: (g, x, y, arka, yan) => {
      if (p !== 'yaz1' && p !== 'yaz2' && p !== 'oku') arkaya(g, x + 21, y + 14, TILKI_KUYRUK)
      koy(g, x, y + 2, TILKI)
      if (arka) return
      icine(g, x + 4, y + 4, ['i.', 'ii', 'iii']); icine(g, x + 19, y + 4, ['..i', '.ii', 'iii'])
      icine(g, x + Math.min(yan, 1), y + 10, TILKI_YANAK)
    },
    yuz: (g, x, y, i) => {
      goz(g, x, y + 8, 6, 17, i)
      yanak(g, x, y + 14, 4, 20)
      bas(g, x + 11, y + 13, ['eeee', '.ee.'])
      if (i === 'normal' || i === 'mutlu') bas(g, x + 10, y + 15, ['e.ee.e', '.e..e.'])
      else if (i === 'carpi') bas(g, x + 11, y + 16, ['eeee'])
    },
    amblem: (g, x, y) => bas(g, x, y - 1, ['.ffff.', '.ffff.', '..ff..', '..ff..']),
  })),
}

// ---------------------------------------------------------------- lacivert penguen
const PENGUEN = hacim(tablo([6, 9, 11, 12, 12, 13, 13, 13, 13, 13, 13, 13, 12, 12, 11, 10, 8]))
const PENGUEN_YUZ = satirlar(`
...fffff....fffff...
.fffffffff.ffffffff.
.ffffffffffffffffff.
ffffffffffffffffffff
ffffffffffffffffffff
ffffffffffffffffffff
ffffffffffffffffffff
.ffffffffffffffffff.
..ffffffffffffffff..
...gggffffffffggg...`)
const PENGUEN_MASKOT: Maskot = {
  ad: 'Codex',
  tepe: 7,
  renk: { ...ESYA, '#': '#0C1738', l: '#6F96E6', b: '#2C4FA8', d: '#1B3477', e: '#0C1738', f: '#F6F9FF', g: '#C6D3EE', p: '#FFA9A0', o: '#FFB13D', O: '#DB7B1F' },
  ciz: pozlu(() => ({
    kafa: (g, x, y, arka, yan) => {
      bas(g, x + 10, y - 1, satirlar(`
.##..##.
#lb##lb#
.#bb#bb#
..#bbb#.`))
      koy(g, x, y + 2, PENGUEN)
      if (!arka) icine(g, x + 3 + Math.min(yan, 2), y + 6, PENGUEN_YUZ)
    },
    yuz: (g, x, y, i) => {
      goz(g, x, y + 8, 6, 17, i)
      yanak(g, x, y + 13, 5, 19)
      bas(g, x + 10, y + 11, i === 'mutlu' || i === 'carpi' ? ['.oooo.', 'oooooo', '.#rr#.', '..OO..'] : ['.oooo.', 'oooooo', '.OOOO.'])
    },
    amblem: (g, x, y) => bas(g, x - 1, y - 1, ['.ffffff.', 'ffffffff', 'ffffffff', 'ffffffff', '.gggggg.']),
  })),
}

// ---------------------------------------------------------------- kese kâğıtlı (kim olduğu bilinmeyen)
const KESE = hacim(satirlar(`
.bb..bb..bb..bb..bb..bb...
.bbbbbbbbbbbbbbbbbbbbbbbb.
.bbbbbbbbbbbbbbbbbbbbbbbb.
.bbbbbbbbbbbbbbbbbbbbbbbb.
.bbbbbbbbbbbbbbbbbbbbbbbb.
.bbbbbbbbbbbbbbbbbbbbbbbb.
..bbbbbbbbbbbbbbbbbbbbbb..
..bbbbbbbbbbbbbbbbbbbbbb..
..bbbbbbbbbbbbbbbbbbbbbb..
..bbbbbbbbbbbbbbbbbbbbbb..
..bbbbbbbbbbbbbbbbbbbbbb..
..bbbbbbbbbbbbbbbbbbbbbb..
.bbbbbbbbbbbbbbbbbbbbbbbb.
.bbbbbbbbbbbbbbbbbbbbbbbb.
.bbbbbbbbbbbbbbbbbbbbbbbb.
.bbbbbbbbbbbbbbbbbbbbbbbb.
.bbbbbbbbbbbbbbbbbbbbbbbb.
..bbbbbbbbbbbbbbbbbbbbbb..`))
const KESE_MASKOT: Maskot = {
  ad: 'Diğer',
  tepe: 6,
  renk: { ...ESYA, '#': '#3B3440', l: '#E6D6BF', b: '#C4AD90', d: '#97806A', e: '#3B3440', f: '#7D8AA0', p: '#D99A86' },
  ciz: pozlu(() => ({
    kafa: (g, x, y, arka, yan) => {
      koy(g, x, y + 1, KESE)
      icine(g, x + 3, y + 4, ['d', 'd', '.d', '.d', '..d']); icine(g, x + 21, y + 11, ['..d', '..d', '.d', '.d', 'd'])
      if (arka) icine(g, x + 12, y + 3, ['dd', 'dd', 'dd', 'dd', 'dd', 'dd', 'dd', 'dd', 'dd', 'dd', 'dd', 'dd', 'dd'])
      else icine(g, x + 10 + Math.min(yan, 2), y + 3, ['.eee.', 'ee.ee', '...ee', '..ee.', '.....', '..ee.'])
    },
    yuz: (g, x, y, i) => {
      goz(g, x, y + 8, 7, 16, i)
      yanak(g, x, y + 13, 5, 19)
      if (i === 'normal' || i === 'mutlu') bas(g, x + 11, y + 13, ['e..e', '.ee.'])
      else if (i !== 'kapali') bas(g, x + 11, y + 14, ['eeee'])
    },
    amblem: (g, x, y) => bas(g, x + 1, y, ['ffff', '.ff.']),
  })),
}

export type { MaskotAdi } from './maskot-ortak'
export const MASKOTLAR: Record<MaskotAdi, Maskot> = { claude: TILKI_MASKOT, codex: PENGUEN_MASKOT, yildiz: YILDIZ_MASKOT, robot: { ...ROBOT_MASKOT, ad: 'Robot' }, gezegen: KESE_MASKOT, ...DUNYA }
/** Kadroya özel adlar: `gezegen` platformunun kişi adı ve kısaltması, Claude karakterinin adı. */
export const OZEL_AD = { kisa: 'Diğer', uzun: 'Diğer', yaratik: 'tilki' }
/** Karaktere bağlı söz ve hareket: tilki kuyruğunu kovalar, penguen paytak paytak sallanır, kese kâğıdı hışırdar. */
export const KADRO_OZEL: KadroOzeli = {
  soz: {
    claude: { h: 'dans', s: ['Kuyruğumu yakalayacağım!', 'I’ll catch that tail!', 'Den Schwanz krieg ich!', '¡Ya casi pillo mi cola!', 'Je l’aurai, cette queue !'], k: ['Hop!', 'Yip!', 'Jip!', '¡Yip!', 'Yip !'] },
    codex: { h: 'dans', s: ['Paytak ama hızlı.', 'Waddle, but fast.', 'Watschelnd, aber flott.', 'Patoso, pero veloz.', 'Je me dandine, mais vite.'], k: ['Vak!', 'Honk!', 'Watschel!', '¡Cuac!', 'Coin !'] },
    harici: { h: 'omuz', s: ['Hışır hışır… kim ki bu?', 'Rustle, rustle… who, me?', 'Raschel, raschel… wer, ich?', 'Cras, cras… ¿quién, yo?', 'Frou-frou… qui, moi ?'], k: ['Hışır!', 'Rustle!', 'Raschel!', '¡Cras!', 'Frou !'] },
    diger: { h: 'selam', s: ['Ben yeniyim, tanışalım.', 'I’m new here, hi!', 'Bin neu hier, hallo!', 'Soy nuevo, ¡hola!', 'Je débarque, salut !'], k: ['Merhaba', 'Hello', 'Hallo', 'Hola', 'Coucou'] },
  },
  hareket: {
    claude: { diz: ['yan1', 'arka1', 'yan2', 'on1'], ms: 200, css: 'yan' },
    codex: { diz: ['on1', 'on2'], ms: 300, css: 'salin' },
    harici: { diz: ['dur', 'kirp'], ms: 250, css: 'salin' },
    diger: { diz: ['el1', 'el2'], ms: 300, css: 'salin' },
  },
}

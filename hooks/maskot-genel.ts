// Yayın kopyası: MASKOTLAR ile aynı arayüz, Claude'un karakteri dışında hepsi özgün ve markasız.
import { bas, satirlar } from './piksel'
import type { Izgara } from './piksel'
import { ESYA, ROBOT_MASKOT, YILDIZ_MASKOT, agiz, goz } from './maskot-ortak'
import type { KadroOzeli, Maskot, MaskotAdi } from './maskot-ortak'
import { CLAWD } from './maskot-clawd'
import { DUNYA, hacim, icine, pozlu, tablo, yanak } from './maskot-dunya'

const koy = (g: Izgara, x: number, y: number, s: Izgara) => bas(g, x - 1, y - 1, s)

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
      bas(g, x + 10, y + 11, i === 'mutlu' || i === 'carpi' || i === 'kis' ? ['.oooo.', 'oooooo', '.#rr#.', '..OO..'] : ['.oooo.', 'oooooo', '.OOOO.'])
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
      agiz(g, x + 11, y + 13, i)
    },
    amblem: (g, x, y) => bas(g, x + 1, y, ['ffff', '.ff.']),
  })),
}

export type { MaskotAdi } from './maskot-ortak'
export const MASKOTLAR: Record<MaskotAdi, Maskot> = { claude: CLAWD, codex: PENGUEN_MASKOT, yildiz: YILDIZ_MASKOT, robot: { ...ROBOT_MASKOT, ad: 'Robot' }, gezegen: KESE_MASKOT, ...DUNYA }
/** Kadroya özel adlar: `gezegen` platformunun kişi adı ve kısaltması, Claude karakterinin adı. */
export const OZEL_AD = { kisa: 'Diğer', uzun: 'Diğer', yaratik: 'Clawd' }
/** Karaktere bağlı söz ve hareket: Clawd yan yan yürür, penguen paytak paytak sallanır, kese kâğıdı hışırdar. */
export const KADRO_OZEL: KadroOzeli = {
  soz: {
    claude: { h: 'dans', s: ['Yengeç dansı!', 'Crab dance!', 'Krabbentanz!', '¡Baile del cangrejo!', 'La danse du crabe !'], k: ['Kıtır!', 'Snip!', 'Klack!', '¡Clac!', 'Clac !'] },
    codex: { h: 'dans', s: ['Paytak ama hızlı.', 'Waddle, but fast.', 'Watschelnd, aber flott.', 'Patoso, pero veloz.', 'Je me dandine, mais vite.'], k: ['Vak!', 'Honk!', 'Watschel!', '¡Cuac!', 'Coin !'] },
    harici: { h: 'omuz', s: ['Hışır hışır… kim ki bu?', 'Rustle, rustle… who, me?', 'Raschel, raschel… wer, ich?', 'Cras, cras… ¿quién, yo?', 'Frou-frou… qui, moi ?'], k: ['Hışır!', 'Rustle!', 'Raschel!', '¡Cras!', 'Frou !'] },
    diger: { h: 'selam', s: ['Ben yeniyim, tanışalım.', 'I’m new here, hi!', 'Bin neu hier, hallo!', 'Soy nuevo, ¡hola!', 'Je débarque, salut !'], k: ['Merhaba', 'Hello', 'Hallo', 'Hola', 'Coucou'] },
  },
  hareket: {
    claude: { diz: ['yan1', 'yan2'], ms: 200, css: 'yan' },
    codex: { diz: ['on1', 'on2'], ms: 300, css: 'salin' },
    harici: { diz: ['dur', 'kirp'], ms: 250, css: 'salin' },
    diger: { diz: ['el1', 'el2'], ms: 300, css: 'salin' },
  },
}

// Odanın tek paleti ve ışığı. Eşya çizimleri yalnız harf bilir; renk burada verilir ve saate göre ışıklanır.
import { isikla, karis } from './piksel'
import type { Renkler } from './piksel'

export type Evre = 'gunduz' | 'aksam' | 'gece' | 'safak'
export type Hak = 'normal' | 'kisik' | 'bitti'
export type Tema = 'light' | 'dark'

/** Işıyan renkler (ekran, lamba, ışık) gece de aynı kalır. */
const ISIYAN = 'LneF'
/** Durum levhaları gece de parlak kalır: kehribar bekliyor, kırmızı takıldı, yeşil bitti. */
const DURUM: Renkler = { 7: '#F2AE36', 8: '#C23A45', 9: '#2C7F50' }
const TEMEL: Renkler = {
  k: '#3A2A33', K: '#3A2A33',
  W: '#FFFBF0', w: '#F0E3CB', v: '#D6C3A4',
  1: '#E6BC86', 2: '#CC9660', 3: '#A06C43', 4: '#784C33', 5: '#573527',
  g: '#93D077', G: '#58A860', h: '#30744F',
  P: '#5F7FA8', p: '#93B4D2',
  s: '#CFD8E1', S: '#97A5B5', D: '#3D475A', d: '#5C6A7F',
  T: '#2F8F88', U: '#67C1B4', u: '#24696A',
  r: '#E25656', R: '#A83640',
  y: '#FFD257', Y: '#DFA02E',
  N: '#4FB3E8', B: '#2F6FB5',
  m: '#BDA0DB', M: '#7E5E9C', J: '#5A4274',
  a: '#F6BFA2', A: '#E08E6D',
  E: '#3A8F57', x: '#222A3B', c: '#6B4430', C: '#F39B4A', z: '#8A8F9C',
  L: '#FFEFB4', n: '#8FE3FF', e: '#7BE08C', F: '#FFC45C',
}

export type Isik = {
  evre: Evre
  hak: Hak
  tema: Tema
  /** Eşya renkleri (ışıklanmış). */
  esya: Renkler
  /** Hâl rozetleri: gece de okunur. */
  rozet: Renkler
  /** Figürlerin ışığı. */
  figur: readonly [number, number, number]
  oda: { duvar: string; duvarAlt: string; duvarUst: string; cizgi: string; pervaz: string; yaziPano: string; zemin: string; zemin2: string; zemin3: string; derz: string; karo: string; karo2: string; hali: readonly (readonly [string, string])[]; golge: string }
  gok: readonly [string, string, string]
  lamba: number
  gunes: number
}

export const evreOf = (h: number): Evre => (h >= 5 && h < 8 ? 'safak' : h >= 8 && h < 17 ? 'gunduz' : h >= 17 && h < 20 ? 'aksam' : 'gece')

const CARPAN: Record<Evre, readonly [number, number, number]> = { gunduz: [1, 1, 1], aksam: [0.95, 0.84, 0.86], gece: [0.57, 0.55, 0.75], safak: [0.93, 0.9, 0.98] }
const GOK: Record<Evre, readonly [string, string, string]> = {
  gunduz: ['#7CC4EE', '#A9DCF4', '#DDF3F6'], aksam: ['#5A4C93', '#CC6C8E', '#F8AC72'], gece: ['#131A3E', '#1D2858', '#30407A'], safak: ['#7C8ACB', '#EBA9BC', '#FCDCAE'],
}

export const isikOf = (evre: Evre, tema: Tema, hak: Hak): Isik => {
  const kis = hak === 'bitti' ? 0.5 : hak === 'kisik' ? 0.78 : 1
  const t = tema === 'dark' ? (evre === 'gece' ? 0.94 : 0.86) : 1
  const c = CARPAN[evre].map((v, i) => v * kis * (i === 2 ? 1 - (1 - t) * 0.6 : t)) as unknown as readonly [number, number, number]
  const q = (s: string) => isikla(s, c)
  const koyu = tema === 'dark'
  const esya: Renkler = {}
  for (const [a, b] of Object.entries(TEMEL)) esya[a] = ISIYAN.includes(a) ? (hak === 'bitti' ? karis(b, '#30344A', 0.55) : b) : a === 'k' || a === 'K' ? isikla(b, [Math.max(c[0], 0.7), Math.max(c[1], 0.7), Math.max(c[2], 0.75)]) : q(b)
  const dk = hak === 'bitti' ? 0.78 : evre === 'gece' ? 0.9 : 1
  for (const [a, b] of Object.entries(DURUM)) esya[a] = isikla(b, [dk, dk, dk])
  const f = evre === 'gece' ? 0.94 : 1
  const rozet: Renkler = Object.fromEntries(Object.entries({ ...TEMEL, q: '#E5404A', j: '#2FA35C' }).map(([a, b]) => [a, isikla(b, [dk, dk, dk])]))
  return {
    evre, hak, tema, esya, rozet,
    figur: [f * (hak === 'bitti' ? 0.72 : 1), f * (hak === 'bitti' ? 0.72 : 0.99), hak === 'bitti' ? 0.8 : 1],
    oda: {
      duvar: q(koyu ? '#7FA79F' : '#B5D3C6'), duvarAlt: q(koyu ? '#6C948D' : '#A2C5B7'), duvarUst: q(koyu ? '#4A3B48' : '#6B5560'), cizgi: q('#3A2A33'),
      pervaz: q(koyu ? '#E3D3B8' : '#FBF1DD'), 
      // yazı her ışıkta okunur: gece ve hak bitince şerit koyudur, gündüz çok kararmaz
      yaziPano: koyu || evre === 'gece' || hak === 'bitti' ? q('#4C3A40') : isikla('#F6EAD2', c.map(v => Math.max(v, 0.84)) as unknown as typeof c),
      zemin: q(koyu ? '#B28D69' : '#EACDA0'), zemin2: q(koyu ? '#AB8663' : '#E6C798'), zemin3: q(koyu ? '#B99572' : '#EED4AB'), derz: q(koyu ? '#9A7655' : '#D9BA8A'),
      karo: q(koyu ? '#B9BBB4' : '#EDEBDD'), karo2: q(koyu ? '#93A5A6' : '#C5D8D3'),
      hali: ([['#7DB9AF', '#5C9C93'], ['#A9BE7E', '#88A05F'], ['#B9A5CC', '#9883B2'], ['#A3C1D9', '#7FA3C2'], ['#E3C7B8', '#C9A592']] as const).map(([a, b]) => [q(koyu ? karis(a, '#3A3450', 0.22) : a), q(koyu ? karis(b, '#3A3450', 0.22) : b)] as const),
      golge: '#1E1022',
    },
    gok: GOK[evre],
    lamba: hak === 'bitti' ? 0 : (evre === 'gece' ? 1 : evre === 'gunduz' ? 0 : 0.55) * (hak === 'kisik' ? 0.45 : 1),
    gunes: hak === 'bitti' ? 0 : evre === 'gunduz' ? 1 : evre === 'gece' ? 0.35 : 0.8,
  }
}
/** Pencereden düşen ışığın rengi. */
export const GUNES: Record<Evre, string> = { gunduz: '#FFF6CF', aksam: '#FFB37A', gece: '#8FA6FF', safak: '#FFD3C0' }

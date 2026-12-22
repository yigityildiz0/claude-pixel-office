// Sürpriz defteri: bulunan gizli anların numaraları. Kayıt bilgisayarındır, eklentinin deposunda durur; her sohbette
// aynı defter açılır. Ne oldukları arayüzde yazmaz (listesi .plan klasöründe).
import type { EngineInterface } from 'claude-code'
import { atom, read, update } from 'claude-code'
import type { Defter, Dokunma } from '../types'
import { sec } from './dil'
import { DURUM } from './durum'
import { ozelAn } from './esya-hareket'
import { YOL_KAY, izgara, yol } from './piksel'
import { type EsyaAdi, TAC_N } from './tepki'
import type { Ruh } from './sozler'

const defterA = atom({ plugin: 'piksel-ofis', key: 'defter' } as const, DURUM.defter.ilk, DURUM.defter.sekil)

/** Yerleri defterde sabittir: yenisi sona eklenir. */
export const SURPRIZLER = ['pes', 'istifa', 'gozluk', 'ufo', 'ozelgun', 'tac', 'kedi', 'gecit', 'balik', 'denizalti', 'penguen', 'guguk', 'gok', 'rekor', 'kelebek', 'pizza'] as const
export type Surpriz = (typeof SURPRIZLER)[number]
const DEPO = 'surprizler'
const taninan = (v: unknown): Surpriz[] => (Array.isArray(v) ? SURPRIZLER.filter(s => v.includes(s)) : [])

/** Bu dokunuşun ortaya çıkardığı sürpriz. */
export function surprizOf(d: Pick<Dokunma, 'hedef' | 'tur' | 'n'>, ruh?: Ruh): Surpriz | undefined {
  if (d.tur === 'kirbac') return d.n >= 5 && d.n % 5 === 0 ? 'istifa' : undefined
  if (d.tur === 'soz') return ruh !== 'patron' ? undefined : d.n >= 7 && d.n % 7 === 0 ? 'pes' : d.n % 7 === TAC_N ? 'tac' : undefined
  const ad = d.hedef.slice(5).split('#')[0] as EsyaAdi
  const o = ozelAn(ad, d.n)
  if (o && (SURPRIZLER as readonly string[]).includes(o)) return o as Surpriz

  return ad === 'kedi' && d.n % 3 === 0 ? 'gozluk' : undefined
}

/** Sohbet açılırken: depodaki defter bu sohbetinkiyle birleşir. */
export async function defteriYukle($: EngineInterface): Promise<void> {
  const eski = taninan(await $.store.get(DEPO).catch(() => undefined))
  if (eski.length) await update($, defterA, d => ({ ...d, bulunan: taninan([...d.bulunan, ...eski]) }))
}
/** Yeni bulunan deftere yazılır; zaten yazılıysa hiçbir şey olmaz. */
export async function bul($: EngineInterface, ad: Surpriz | undefined, at: number): Promise<void> {
  if (!ad || (await read($, defterA)).bulunan.includes(ad)) return
  let yeni = false
  await update($, defterA, d => {
    yeni = !d.bulunan.includes(ad)

    return yeni ? { bulunan: taninan([...d.bulunan, ad]), yeni: { ad, at } } : d
  })
  if (!yeni) return
  try {
    // başka sohbetin bulduğu silinmez; aynı anda bulunan iki sürpriz de birbirini ezmez
    const eski = taninan(await $.store.get(DEPO))
    await $.store.set(DEPO, taninan([...eski, ...(await read($, defterA)).bulunan]))
  } catch {
    // depo yazılamadı: bu sohbetin defterinde kalır
  }
}

export const defterYazisi = (d: Defter): string => `${sec('Sürprizler', 'Surprises', 'Überraschungen', 'Sorpresas', 'Surprises')} ${d.bulunan.length}/${SURPRIZLER.length}`

// ---------------------------------------------------------------- simgeler
const RENK = { k: '#3A2A33', W: '#FFFDF6', y: '#FFD257', Y: '#DFA02E', r: '#E25656', C: '#F39B4A', N: '#4FB3E8', n: '#8FE3FF', G: '#58A860', M: '#8A66AC', s: '#AAB6C4', b: '#A06C43', q: '#9A938C' }
const SIMGE: Readonly<Record<Surpriz | 'yok', string>> = {
  pes: `
kk.......
kWWWWWk..
kWWWWWWk.
kWWWWWk..
kWWWWWWk.
kk.......
k........
k........
k........`,
  istifa: `
.kkkkkkk.
.kWWWWWk.
.kWkkkWk.
.kWWWWWk.
.kWkkkWk.
.kWWWWWk.
.kWkkWWk.
.kWWWrrk.
.kkkkkkk.`,
  gozluk: `
.........
.........
kkkkkkkkk
knkkkknkk
kkkk.kkkk
.kk...kk.
.........
.........
.........`,
  ufo: `
.........
...kkk...
..knWnk..
.kkkkkkk.
kssssssk.
kykykykk.
.kkkkkk..
..y.y.y..
.y..y..y.`,
  ozelgun: `
kkkkkkkkk
.rrr.yyy.
.rrr.yyy.
..r...y..
.........
kkkkkkkkk
.NNN.GGG.
.NNN.GGG.
..N...G..`,
  tac: `
.........
k...k...k
kk.kyk.kk
kykyyykyk
kyyyyyyyk
kyryyyryk
kYYYYYYYk
kkkkkkkkk
.........`,
  kedi: `
.kk...kk.
kCCk.kCCk
kCCCkCCCk
kCCCCCCCk
kCkCCCkCk
kCCCrCCCk
.kCWWWCk.
..kkkkk..
.........`,
  gecit: `
.kkkkkkk.
kbbbbbbbk
kbkkkkkbk
kbkkkkkbk
kbkykykbk
kbkkkkkbk
kbkkkkkbk
kbkkkkkbk
kkkkkkkkk`,
  balik: `
.........
..kkkk..k
.kCCCCkkC
kCkCCCCCk
kCCWCCkkC
.kCCCk..k
..kkk....
.n....n..
...n.....`,
  denizalti: `
....kk...
....k....
...kkk...
.kkyyykk.
kyyyyyyyk
kynyynyyk
kYYYYYYYk
.kkkkkkk.
.........`,
  penguen: `
..kkkkk..
.kkkkkkk.
.kWWkWWk.
.kWkWkWk.
.kWCCCWk.
kkWWWWWkk
kkWWWWWkk
.kWWWWWk.
..kCkCk..`,
  guguk: `
....k....
...kbk...
..kbbbk..
.kbbbbbk.
kkbkkkbkk
.kbkyCbk.
.kbkkkbk.
.kbbbbbk.
.kkkkkkk.`,
  gok: `
...kkk...
.kkryrkk.
.kryryrk.
.kryryrk.
..kryrk..
...krk...
...k.k...
...kkk...
...kbk...`,
  rekor: `
.kkkkkkk.
kkyWyyykk
k.kyyyk.k
.kkyyykk.
...kyk...
....k....
...kYk...
..kYYYk..
..kkkkk..`,
  kelebek: `
.........
kkk...kkk
kNNk.kNNk
kNnNkNnNk
.kNNkNNk.
..kMkMk..
.kMMkMMk.
.kkk.kkk.
.........`,
  pizza: `
.........
kkkkkkkkk
kbbbbbbbk
.kyryyyk.
.kyyyryk.
..kyryk..
..kyyyk..
...kyk...
....k....`,
  yok: `
.........
...qqq...
..q...q..
......q..
....qq...
....q....
.........
....q....
.........`,
}
/** Defterin tek resmi: iki sıra küçük kare; bulunmayanda soru işareti. */
export function defterResmi(d: Defter, koyu: boolean): { svg: string; w: number; h: number } {
  const k = 2
  const ADIM = 13
  const sutun = 8
  const w = sutun * ADIM - 1
  const h = Math.ceil(SURPRIZLER.length / sutun) * ADIM - 1
  const ic = SURPRIZLER.map((s, i) => {
    const var_ = d.bulunan.includes(s)
    const x = (i % sutun) * ADIM
    const y = Math.floor(i / sutun) * ADIM

    return `<path fill="${var_ ? '#F3E6CC' : koyu ? '#34322F' : '#E9E4DA'}" d="M${x} ${y}h12v12h-12z"/><g transform="translate(${x + 1.5} ${y + 1.5}) ${YOL_KAY}">${yol(izgara(SIMGE[var_ ? s : 'yok']), RENK)}</g>`
  }).join('')

  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w * k}" height="${h * k}" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges">${ic}</svg>`, w: w * k, h: h * k }
}

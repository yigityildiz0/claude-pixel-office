// Listedeki küçük yüz: odadaki karakterin aynısı, o anki hâliyle.
import type { Worker } from '../types'
import { MASKOTLAR } from './maskotlar'
import { SAPKA, ESYA, TUVAL } from './maskot-ortak'
import type { Poz } from './maskot-ortak'
import { YOL_KAY, yol } from './piksel'
import { maskotOf, odaDurumu } from './oda-sahne'

const HAZIR = new Map<string, string>()
const POZ: Readonly<Record<string, Poz>> = { bekliyor: 'el2', takildi: 'takil', bitti: 'sevin', dusunuyor: 'dusun', bos: 'kirp', calisiyor: 'dur' }

/** `px` boyunda kare resim; patron taçlıdır. */
export function yuz(w: Worker, px: number, now = w.since): string {
  const m = maskotOf(w)
  const poz = w.stopped ? 'kirp' : (POZ[odaDurumu(w, now)] ?? 'dur')
  const tac = w.id === 'boss'
  const ad = `${m}|${poz}|${tac}|${px}`
  let s = HAZIR.get(ad)
  if (!s) {
    const M = MASKOTLAR[m]
    const t = SAPKA.tac!
    const kay = poz === 'sevin' ? (m === 'claude' ? -5 : -3) : 0
    const taci = tac ? `<g transform="translate(${TUVAL / 2 - Math.floor(t.w / 2)} ${Math.max(0, M.tepe + kay - t.h + 1)})"><g transform="${YOL_KAY}">${yol(t, ESYA)}</g></g>` : ''
    s = `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 ${TUVAL} ${TUVAL}" shape-rendering="crispEdges"><g transform="${YOL_KAY}">${yol(M.ciz(poz), M.renk)}</g>${taci}</svg>`
    HAZIR.set(ad, s)
  }
  return s
}

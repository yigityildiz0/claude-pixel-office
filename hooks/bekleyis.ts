// Gelişin, gidişin ve beklemenin zamanları: algılama ile oda aynı süreleri kullanır.
import type { Worker } from '../types'

export const ARRIVE_MS = 3200,
  LEAVE_MS = 6000
/** Bu süre içinde gelen, ilk karede kapıdan yürüyerek girer. */
export const ARRIVAL_WINDOW_MS = 4900

/** Kullanıcıyı mı bekliyor: izin, soru ya da plan. Yardımcısını ya da arka plan işini bekleyen sayılmaz. */
export function seniBekler(w: Worker): boolean {
  if (w.activity !== 'waiting' || w.endedAt !== undefined) return false
  const kind = w.wait?.kind
  if (kind !== undefined) return kind === 'izin' || kind === 'soru' || kind === 'plan'

  return w.idleSince === undefined
}
/** Beklemenin başladığı an. */
export const bekleyisAt = (w: Worker): number => w.wait?.at ?? w.since


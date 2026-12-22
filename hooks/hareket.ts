// Resimdeki hareketin saati ve hızı.

/**
 * Every looping animation picks up where the wall clock says it is: a redraw then
 * continues the motion instead of starting it over, which looked like a flicker.
 */
export function phaseLock(svg: string, now: number): string {
  const t = now / 1000

  return svg.replace(/animation:([\w-]+) ([\d.]+)s (?:(-?[\d.]+)s )?([^;"}]*infinite)/g, (_, name: string, dur: string, delay: string | undefined, rest: string) => {
    const d = Number(dur)
    const at = n1(Number(delay ?? 0) - (t % d))

    return `animation:${name} ${dur}s ${at}s ${rest}`
  })
}

/** The most frames a second a smooth, endless animation of the office may draw. */
export const MAX_FPS = 30

/** Kuralın gövdesi → parça sayısı: stil her karede aynıdır, bir kez sayılır. */
const BOLUM = new Map<string, number>()
/** How many segments (stops - 1) each keyframes rule of the style sheet runs through. */
function segmentsOf(svg: string): Map<string, number> {
  const out = new Map<string, number>()
  for (const m of svg.matchAll(/@keyframes ([\w-]+)\{((?:[^{}]|\{[^{}]*\})*)\}/g)) {
    const bilinen = BOLUM.get(m[2] as string)
    if (bilinen !== undefined) {
      out.set(m[1] as string, bilinen)
      continue
    }
    const stops = new Set<number>()
    for (const b of (m[2] as string).matchAll(/([^{}]+)\{[^{}]*\}/g)) {
      for (const s of (b[1] as string).split(',')) {
        const w = s.trim()
        stops.add(w === 'from' ? 0 : w === 'to' ? 100 : Number.parseFloat(w))
      }
    }
    const n = Math.max(1, stops.size - 1)
    if (BOLUM.size > 400) BOLUM.clear()
    BOLUM.set(m[2] as string, n)
    out.set(m[1] as string, n)
  }

  return out
}

/**
 * CSS gives an animation no frame rate of its own: an endless, smooth one redraws the picture at the screen's rate
 * (60 to 144 Hz) for as long as the pane is open. Each such animation gets a stepped timing function of about
 * `fps` steps a second of its own length (per keyframe segment), so the picture changes at most that often and the
 * browser has nothing to redraw in between. The motion is the same at the eye's resolution; animations that are
 * stepped already (the sprites' frames), one-off ones (they end by themselves) and any not in the style sheet stay.
 */
export function capFps(svg: string, fps = MAX_FPS): string {
  const segs = segmentsOf(svg)

  return svg.replace(/animation:([\w-]+) ([\d.]+)s (-?[\d.]+s )?([^;"}]*?)infinite/g, (all: string, name: string, dur: string, delay: string | undefined, mid: string) => {
    const k = segs.get(name)
    const d = Number(dur)
    if (k === undefined || !(d > 0) || mid.includes('steps(')) return all
    const n = Math.min(120, Math.max(2, Math.round((fps * d) / k)))
    const keep = mid.replace(/\b(?:ease-in-out|ease-in|ease-out|ease|linear)\s*/g, '')

    return `animation:${name} ${dur}s ${delay ?? ''}${keep}steps(${n}) infinite`
  })
}

/** The elements a picture holds (opening tags): what the browser builds and draws, whatever the picture's length. */
export function svgNodes(svg: string): number {
  return (svg.match(/<[a-zA-Z]/g) ?? []).length
}

const n1 = (v: number): number => Math.round(v * 10) / 10

/** Resimdeki bir yazının kutusu (px); testler bunlarla binme ve taşma arar. */
export type YaziKutusu = { x: number; y: number; w: number; h: number; s: string }

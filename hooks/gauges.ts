// Gösterge rafı (2.1): ofisin ölçü aletleri tek yerde, her sayının altında tek satırlık etiketiyle.
//  - Bağlam (su sebili): sohbetin bağlam penceresinin DOLU kısmı; kesikli çizgi oto-sıkıştırma eşiği.
//  - Kullanım hakkı (batarya; planın her penceresi için bir tane, en çok iki): pencerenin KALANI.
//  - Tahmin halkası: bağlayıcı pencerenin kendisi (hafta 7 dilim, 5 saat 5 dilim). Tepe noktası
//    yenilenme anı; geçen kısım soluk; kalan zaman bu hızla yetiyorsa yeşil, yetmiyorsa bitiş anına
//    dek amber, sonrası kırmızı; beyaz nokta "şimdi".
// Aletler her temada koyu bir panelde durur (yazı açık, kontrast yüksek); renk anlam taşır: yeşil iyi,
// amber dikkat, kırmızı risk. Kota her yerde KALAN olarak okunur (bataryadaki % kalan haktır).
// Sayı ve etiket önce kendi kutusuna sığan en uzun biçimini, sonra küçük boyunu (en az 7,5 px) dener;
// hiçbir yazı kesilmez, komşusuna binmez.
import type { Box, GaugeMode } from './layout'
import { dil, pct, t } from './dil'
import { altGoster, limitHucre, pencereMs, pencereOf } from './kota'
import { esc } from './logic'
import * as P from './props'

type DrawCtx = P.DrawCtx
const { text: T, rect: R, fontPx: F, lineW: W, isLive: live, onceAnim: once, LED, fitFont, textWidth } = P

const n = (v: number): number => Math.round(v * 10) / 10
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))

/** What the rack shows: the context, the plan's windows (as the office reads them), a lock. */
export type GaugeInput = {
  ctx: { pct: number | undefined; claudePct?: number; tokens?: number; window?: number; autoAt?: number; autoMotor?: boolean; history?: readonly number[]; drainAt?: number; overflow?: boolean }
  /** the plan's windows the batteries show (at most two: 5-hour + week on Max, week + a per-model counter on Ultra) */
  cells: readonly P.Lim[]
  /** the window the pace ring follows: the shortest one that binds every model */
  ring?: P.Lim
  /** a spent window has locked the office */
  locked?: boolean
  /** when a window last crossed 80 or 90 % (its battery flashes once) */
  flashAt?: number
}

/** A label: one line, or the same words on two lines (the fitter tries them in the order given). */
type Label = string | readonly [string, string]

type Gauge = {
  id: 'ctx' | 'bat' | 'ring' | 'none'
  /** the number, longest form first */
  nums: string[]
  color: string
  /**
   * The label under it, longest form first: one line, or (a narrow cell) the same words on two lines,
   * then a shorter form; every form keeps the word that says what the number is (KALAN, DOLULUĞU…).
   */
  labels: Label[]
  /** the art's width to height */
  aspect: number
  art: (b: Box, c: DrawCtx) => string
  tip: string
  blink?: boolean
}

/** The ink of a number by what it means: the allowance LEFT (low is risk), or the context USED (high is risk). */
const leftInk = (left: number): string => (left < 20 ? LED.red : left < 40 ? LED.amber : LED.green)
const usedInk = (used: number): string => (used >= 85 ? LED.red : used >= 60 ? LED.amber : LED.text)

/** The name of a window in a label: 'HAFTALIK', '5 SAATLİK', 'FABLE' (EN 'WEEKLY', '5-HOUR', 'FABLE'). */
function windowWord(kind: string | undefined): string {
  const p = pencereOf(kind ?? '')
  const en = dil() === 'en'
  if (p.pencere === '5s') return t('5 SAATLİK')
  if (p.pencere === 'hafta') return t('HAFTALIK')
  if (p.pencere === 'alt' && p.alt) return altGoster(p.alt).toLocaleUpperCase(en ? 'en-US' : 'tr-TR')
  if (p.pencere === 'harcama') return t('HARCAMA')

  return String(kind ?? '').replace(/_/g, ' ').toLocaleUpperCase(en ? 'en-US' : 'tr-TR').slice(0, 10)
}

const remOf = (l: P.Lim): number => clamp(100 - l.pct, 0, 100)

/** A label's words on two lines, split where the two lines are most even ('HAFTALIK KALAN' → HAFTALIK / KALAN). */
export function twoLines(s: string): readonly [string, string] | undefined {
  const words = s.split(' ').filter(Boolean)
  if (words.length < 2) return undefined
  let best: readonly [string, string] | undefined
  let worst = Infinity
  for (let i = 1; i < words.length; i++) {
    const pair = [words.slice(0, i).join(' '), words.slice(i).join(' ')] as const
    const w = Math.max(textWidth(pair[0], 1, true), textWidth(pair[1], 1, true))
    if (w < worst) {
      worst = w
      best = pair
    }
  }

  return best
}

/** Each form on one line, then (where it has two words or more) on two lines, in the order given. */
function forms(...one: string[]): Label[] {
  const out: Label[] = []
  for (const s of one) if (s && !out.includes(s)) out.push(s)
  for (const s of one) {
    const two = twoLines(s)
    if (two) out.push(two)
  }

  return out
}

/** The gauges in their order: the context, each battery, the pace ring. */
function gaugesOf(d: GaugeInput, c: DrawCtx): Gauge[] {
  const out: Gauge[] = []
  // a context not measured yet is '—', never a made-up 0 %
  const known = d.ctx.pct !== undefined
  const used = clamp(d.ctx.overflow ? Math.max(96, d.ctx.pct ?? 0) : d.ctx.pct ?? 0, 0, 100)
  const tok = (v: number) => (v >= 1_000_000 ? `${Math.round(v / 100_000) / 10}M` : v >= 1000 ? `${Math.round(v / 1000)}k` : String(Math.round(v)))
  out.push({
    id: 'ctx',
    nums: [known ? pct(used) : '—'],
    color: usedInk(used),
    labels: forms(t('BAĞLAM DOLULUĞU'), t('BAĞLAM')),
    aspect: 0.56,
    art: (b, cc) => coolerArt(b, d.ctx, used, cc),
    tip: t('Bağlam: penceresinin {p} dolu{x}', { p: pct(used), x: d.ctx.tokens !== undefined ? ` (${tok(d.ctx.tokens)}${d.ctx.window ? ` / ${tok(d.ctx.window)}` : ''})` : '' }) + (d.ctx.claudePct !== undefined ? ` · ${t("Claude'da {p}", { p: pct(d.ctx.claudePct) })}` : '') + (d.ctx.autoAt ? t(d.ctx.autoMotor ? ' · kesikli çizgi: Claude sıkıştırır {p}' : ' · kesikli çizgi: oto-sıkıştırma {p}', { p: pct(d.ctx.autoAt) }) : ''),
  })
  for (const l of d.cells.slice(0, 2)) {
    const left = remOf(l)
    const word = windowWord(l.kind)
    out.push({
      id: 'bat',
      nums: [pct(left)],
      color: leftInk(left),
      // the short form keeps the window's name ('5S KALAN', 'HAFTA KALAN'): two batteries never read alike
      labels: forms(t('{m} KALAN', { m: word }), t('{m} KALAN', { m: limitHucre(l.kind ?? '') })),
      aspect: 0.6,
      art: (b, cc) => batteryArt(b, l, left, cc, d.flashAt),
      tip: t('{m} kullanım hakkının kalanı: {p}', { m: l.label ?? word, p: pct(left) }) + (l.resetsAt ? t(' · {t} yenilenir', { t: P.whenShort(l.resetsAt, c.now) }) : ''),
      blink: left <= 0,
    })
  }
  if (d.cells.length === 0) {
    out.push({ id: 'none', nums: ['—'], color: LED.dim, labels: forms(t('LİMİT BİLGİSİ YOK'), t('LİMİT YOK')), aspect: 0.6, art: (b, cc) => batteryArt(b, undefined, 0, cc), tip: t('Kullanım hakkı bilgisi yok (API anahtarı ya da henüz ölçüm gelmedi)') })
  }
  const r = d.ring
  if (r?.resetsAt && r.resetsAt > c.now - 60_000) {
    const left = remOf(r)
    const runsOut = r.fullAt !== undefined && r.fullAt < r.resetsAt && r.fullAt > c.now
    const reset = P.whenShort(r.resetsAt, c.now)
    let g: Pick<Gauge, 'nums' | 'color' | 'labels'>
    if (left <= 0 || d.locked) g = { nums: [reset, P.clockText(r.resetsAt)], color: LED.red, labels: [t('YENİLENİR')] }
    else if (runsOut && r.fullAt) {
      const soon = r.fullAt - c.now < (pencereOf(r.kind ?? '').pencere === '5s' ? 3_600_000 : 24 * 3_600_000)
      g = { nums: [P.whenShort(r.fullAt, c.now), P.clockText(r.fullAt)], color: soon ? LED.red : LED.amber, labels: [t('BU HIZLA BİTER'), t('BİTER')] }
    } else if (r.rate !== undefined) g = { nums: [t('Yeter')], color: LED.green, labels: [t('BU HIZLA'), t('HIZ')] }
    else g = { nums: [reset, P.clockText(r.resetsAt)], color: LED.text, labels: [t('YENİLENİR')] }
    out.push({
      id: 'ring',
      ...g,
      aspect: 1,
      art: (b, cc) => ringArt(b, r, left, cc, Boolean(d.locked)),
      tip:
        t('{m} pencere: {r} yenilenir', { m: r.label ?? windowWord(r.kind), r: reset }) +
        (r.rate !== undefined ? t(' · hız {v}/sa', { v: pct(r.rate) }) : '') +
        (runsOut && r.fullAt ? t(' · bu hızla {t} biter', { t: P.whenShort(r.fullAt, c.now) }) : r.rate !== undefined ? t(' · bu hızla yeter') : ''),
    })
  }

  return out
}

/**
 * The gauge rack in its box: a standing cabinet (art above, number and label under it), a band on the
 * wall or a narrow pane's bar (art beside its number and label). Every number has its label under it.
 */
export function gaugeRack(b: Box, mode: GaugeMode, d: GaugeInput, c: DrawCtx): string {
  const gs = gaugesOf(d, c)
  const p = P.palette(c.theme)
  const fw = mode === 'cabinet' ? Math.max(2, Math.min(5, b.w * 0.014)) : Math.max(1.2, Math.min(3, b.h * 0.06))
  let out = ''
  if (mode === 'cabinet') {
    // a standing cabinet: wooden case, a dark instrument panel, a top board and two feet
    const foot = Math.max(2, b.h * 0.04)
    out += R(b.x + b.w * 0.06, b.y + b.h - foot, b.w * 0.08, foot, p.woodDark) + R(b.x + b.w * 0.86, b.y + b.h - foot, b.w * 0.08, foot, p.woodDark)
    out += `<rect x="${n(b.x)}" y="${n(b.y)}" width="${n(b.w)}" height="${n(b.h - foot)}" rx="${n(fw)}" fill="${p.woodDark}"/>`
    out += R(b.x - fw * 0.4, b.y, b.w + fw * 0.8, fw * 1.1, p.wood) + R(b.x, b.y + fw * 1.1, b.w, fw * 0.4, '#000', ' opacity=".25"')
    out += `<rect x="${n(b.x + fw)}" y="${n(b.y + fw * 1.5)}" width="${n(b.w - 2 * fw)}" height="${n(b.h - foot - fw * 2.5)}" rx="${n(fw * 0.6)}" fill="${LED.bg}"/>`
  } else {
    // a panel on the wall: a dark board in a thin wooden frame, two screws
    out += `<rect x="${n(b.x)}" y="${n(b.y)}" width="${n(b.w)}" height="${n(b.h)}" rx="${n(Math.min(4, b.h * 0.12))}" fill="${p.woodDark}"/>`
    out += `<rect x="${n(b.x + fw)}" y="${n(b.y + fw)}" width="${n(b.w - 2 * fw)}" height="${n(b.h - 2 * fw)}" rx="${n(Math.min(3, b.h * 0.1))}" fill="${LED.bg}"/>`
  }
  const inner: Box =
    mode === 'cabinet'
      ? { x: b.x + fw * 2, y: b.y + fw * 2.6, w: b.w - fw * 4, h: b.h - Math.max(2, b.h * 0.04) - fw * 4 }
      : { x: b.x + fw * 1.8, y: b.y + fw * 1.4, w: b.w - fw * 3.6, h: b.h - fw * 2.8 }
  // the cells share the width (the ring a little more), each a hairline apart
  const weight = (g: Gauge) => (g.id === 'ring' ? 1.12 : 1)
  const sum = gs.reduce((a, g) => a + weight(g), 0)
  // a wide band keeps its cells to a sensible width, centred (no art stretched across half a wall)
  const maxCell = mode === 'cabinet' ? Infinity : Math.max(inner.h * 3.6, 150)
  const used = Math.min(inner.w, gs.reduce((a, g) => a + Math.min((inner.w * weight(g)) / sum, maxCell * weight(g)), 0))
  let x = inner.x + (inner.w - used) / 2
  const layout = mode === 'cabinet' ? 'tall' : 'wide'
  gs.forEach((g, i) => {
    const w = Math.min((inner.w * weight(g)) / sum, maxCell * weight(g))
    const cell: Box = { x, y: inner.y, w, h: inner.h }
    if (i > 0) out += `<path d="M${n(x)} ${n(inner.y + inner.h * 0.12)}v${n(inner.h * 0.76)}" stroke="${LED.bezel}" stroke-width="${W(c, 1, 0.6)}"/>`
    out += `<g>${c.lite ? '' : `<title>${esc(g.tip)}</title>`}${gaugeCell(cell, g, layout, c)}</g>`
    x += w
  })
  // a locked office: the rack's frame glows red
  if (d.locked && !c.lite) out += `<rect x="${n(b.x)}" y="${n(b.y)}" width="${n(b.w)}" height="${n(b.h)}" rx="${n(fw)}" fill="none" stroke="${LED.red}" stroke-width="${W(c, 1.5, 1.2)}"${c.motion ? ' style="animation:ppulse 2.4s infinite"' : ''}/>`

  return `<g>${out}</g>`
}

/**
 * The longest option that fits at some size from `max` down to the floor, at the largest size it fits
 * at (a whole label at a smaller type before a shorter one); else the last option at the floor.
 */
function fitIn(options: readonly string[], w: number, max: number, floor: number, bold: boolean): { text: string; fs: number } {
  const lo = Math.min(max, floor)
  for (const o of options) {
    const got = fitFont([o], w, max, lo, bold)
    if (got) return got
  }
  const last = options[options.length - 1] ?? ''

  return { text: textWidth(last, lo, bold) <= w ? last : P.ellipsize(last, w, lo, bold), fs: lo }
}

/**
 * A label's lines: the first form (one line, or two) that fits the cell's width at some size from `max`
 * down to the floor, at the largest size it fits at; `room(n)` says whether n lines have height. Nothing
 * fits: the last one-line form, cut at the floor (`whole` false).
 */
export function fitLabel(
  options: readonly Label[],
  w: number,
  max: number,
  floor: number,
  room: (lines: number) => boolean = () => true,
  bold = true,
): { lines: string[]; fs: number; whole: boolean } {
  const lo = Math.min(max, floor)
  for (const o of options) {
    const lines = typeof o === 'string' ? [o] : [...o]
    if (!room(lines.length)) continue
    const got = lines.map(l => fitFont([l], w, max, lo, bold))
    if (got.every(g => g !== undefined && g.text === lines[got.indexOf(g)])) return { lines, fs: Math.min(...got.map(g => (g as { fs: number }).fs)), whole: true }
  }
  const ones = options.filter((o): o is string => typeof o === 'string')
  const last = ones[ones.length - 1] ?? ''

  return { lines: [textWidth(last, lo, bold) <= w ? last : P.ellipsize(last, w, lo, bold)], fs: lo, whole: textWidth(last, lo, bold) <= w }
}

/** One gauge: its art and, under it (tall) or beside it (wide), its number and the label under the number. */
function gaugeCell(b: Box, g: Gauge, layout: 'tall' | 'wide', c: DrawCtx): string {
  const numFloor = F(c, 9, 0)
  const labFloor = F(c, 7.5, 0)
  let out = ''
  if (layout === 'tall') {
    const pad = Math.max(2, b.w * 0.04)
    const tw = b.w - 2 * pad
    const num = fitIn(g.nums, tw, F(c, 12, Math.min(b.w * 0.24, b.h * 0.17)), numFloor, true)
    const lab = fitLabel(g.labels, tw, F(c, 7.5, Math.min(b.w * 0.1, b.h * 0.08)), labFloor, n => n === 1 || b.h >= 50)
    // the label's line starts under the number's (a hair of air between the two boxes)
    const under = num.fs * 0.26 + lab.fs * 1.02
    const textH = num.fs * 0.86 + under + lab.fs * (0.25 + 1.1 * (lab.lines.length - 1))
    const art: Box = { x: b.x + pad, y: b.y + pad * 0.6, w: tw, h: b.h - textH - pad * 1.6 }
    if (art.h >= 10) out += g.art(art, c)
    const ny = art.y + Math.max(0, art.h) + pad * 0.5 + num.fs * 0.86
    out += T(b.x + b.w / 2, ny, num.text, num.fs, g.color, { a: 'middle', w: 800, st: g.blink && c.motion && !c.lite ? 'animation:ppulse 1.6s infinite' : undefined })
    lab.lines.forEach((ln, i) => {
      out += T(b.x + b.w / 2, ny + under + i * lab.fs * 1.1, ln, lab.fs, '#A7AFBA', { a: 'middle', w: 700, ls: lab.fs * 0.04 })
    })

    return out
  }
  const pad = Math.max(1.5, b.h * 0.07)
  const whole = (s: string, opts: readonly string[]) => opts.includes(s)
  const lay = (withArt: boolean) => {
    const artW = withArt ? Math.min(b.w * 0.36, (b.h - 2 * pad) * g.aspect) : 0
    const art: Box = { x: b.x + pad * 1.4, y: b.y + pad, w: artW, h: b.h - 2 * pad }
    const tx = withArt ? art.x + artW + Math.max(3, b.h * 0.12) : b.x + pad * 1.6
    const tw = b.x + b.w - pad - tx
    const num = fitIn(g.nums, tw, F(c, 12, Math.min(b.h * 0.42, tw * 0.34)), numFloor, true)
    const lab = fitLabel(g.labels, tw, F(c, 7.5, Math.min(b.h * 0.2, tw * 0.13)), labFloor, n => n === 1 || b.h >= numFloor * 1.3 + labFloor * 2.7)
    return { art, tx, num, lab, ok: whole(num.text, g.nums) && lab.whole }
  }
  // a cell too narrow for its art and its whole label (a very narrow pane's bar): the words win, the art goes
  let pick = lay(true)
  if (!pick.ok) {
    const bare = lay(false)
    if (bare.ok) pick = { ...bare, art: { ...bare.art, w: 0 } }
  }
  const { art, tx, num, lab } = pick
  const under = num.fs * 0.26 + lab.fs * 1.02
  const block = num.fs * 0.8 + under + lab.fs * (0.2 + 1.1 * (lab.lines.length - 1))
  const ny = b.y + (b.h - block) / 2 + num.fs * 0.8
  if (art.w > 0) out += g.art(art, c)
  out += T(tx, ny, num.text, num.fs, g.color, { w: 800, st: g.blink && c.motion && !c.lite ? 'animation:ppulse 1.6s infinite' : undefined })
  lab.lines.forEach((ln, i) => {
    out += T(tx, ny + under + i * lab.fs * 1.1, ln, lab.fs, '#A7AFBA', { w: 700, ls: lab.fs * 0.04 })
  })

  return out
}

// ——— the art ————————————————————————————————————————————————————

/** The water cooler: the bottle's water is the context used; the dashed line the auto-compact threshold; the last readings as notches; it drains while compacting. */
function coolerArt(b: Box, d: GaugeInput['ctx'], used: number, c: DrawCtx): string {
  const p = P.palette(c.theme)
  const color = used >= 85 ? '#E0685A' : used >= 60 ? '#E3A04F' : '#5DA9E9'
  const bw = Math.min(b.w, b.h * 0.56)
  const bx = b.x + (b.w - bw) / 2
  const bh = b.h * 0.5
  const by = b.y + 0.5
  const cabY = b.y + bh + b.h * 0.04
  const cabH = b.y + b.h - cabY
  let out = `<path d="M${n(bx + bw * 0.08)} ${n(by + bh * 0.84)}V${n(by + bh * 0.12)}q0 -${n(bh * 0.12)} ${n(bw * 0.18)} -${n(bh * 0.12)}H${n(bx + bw * 0.74)}q${n(bw * 0.18)} 0 ${n(bw * 0.18)} ${n(bh * 0.12)}V${n(by + bh * 0.84)}q0 ${n(bh * 0.1)} -${n(bw * 0.29)} ${n(bh * 0.12)}H${n(bx + bw * 0.37)}q-${n(bw * 0.29)} -${n(bh * 0.02)} -${n(bw * 0.29)} -${n(bh * 0.12)}Z" fill="#CFE8FA" fill-opacity=".2" stroke="#9CC9EA" stroke-width="${W(c, 1, 0.8)}"/>`
  const level = (bh - 2) * (used / 100)
  let water = R(bx + bw * 0.12, by + bh - 1 - level, bw * 0.76, level, color, ' fill-opacity=".9"')
  if (live(c, d.drainAt, 6)) water = `<g class="pb" style="--ps:.3;${once(c, 'pdrain', 5, d.drainAt)}">${water}</g>`
  out += water + R(bx + bw * 0.2, by + bh - 1 - level, bw * 0.07, level, '#fff', ' opacity=".25"')
  if (live(c, d.drainAt, 6)) for (let i = 0; i < 4; i++) out += `<circle cx="${n(bx + bw * (0.3 + i * 0.13))}" cy="${n(by + bh - 2)}" r="${n(bw * 0.05)}" fill="#fff" opacity="0" style="--py:${n(-bh * 0.7)}px;animation:pbub 1.4s ${n(-P.ageOf(c, d.drainAt) + i * 0.3)}s 3"/>`
  if (d.autoAt) {
    const ay = by + bh - 1 - (bh - 2) * (d.autoAt / 100)
    out += `<path d="M${n(bx + bw * 0.04)} ${n(ay)}H${n(bx + bw * 0.96)}" stroke="#FF6B5B" stroke-width="${W(c, 1.2, 0.9)}" stroke-dasharray="${n(bw * 0.1)} ${n(bw * 0.07)}"/>`
  }
  const hist = (d.history ?? []).slice(-6)
  if (hist.length > 1) out += `<path d="${hist.map(v => `M${n(bx - bw * 0.04)} ${n(by + bh - 1 - (bh - 2) * (clamp(v, 0, 100) / 100))}h${n(bw * 0.1)}`).join('')}" stroke="#7E8794" stroke-width="${W(c, 1, 0.7)}"/>`
  out += R(bx + bw / 2 - bw * 0.16, by + bh, bw * 0.32, b.h * 0.04, '#9CC9EA')
  out += `<rect x="${n(bx)}" y="${n(cabY)}" width="${n(bw)}" height="${n(cabH)}" rx="${n(bw * 0.1)}" fill="${c.theme === 'light' ? '#E7E5E0' : '#D8D6D0'}" stroke="${p.metal}" stroke-width="${W(c, 1, 0.8)}"/>`
  out += R(bx + bw * 0.18, cabY + cabH * 0.16, bw * 0.16, cabH * 0.12, '#3B82F6') + R(bx + bw * 0.66, cabY + cabH * 0.16, bw * 0.16, cabH * 0.12, '#EF4444')
  out += R(bx + bw * 0.12, cabY + cabH * 0.5, bw * 0.76, cabH * 0.08, '#8A8F98')
  if (d.overflow) {
    const drop = c.motion && !c.lite ? ' style="animation:pbub 1.1s infinite"' : ''
    out += R(bx + bw * 0.22, cabY + cabH * 0.6, bw * 0.09, cabH * 0.22, '#3B82F6', drop) + R(bx + bw * 0.56, cabY + cabH * 0.64, bw * 0.08, cabH * 0.2, '#7DD3FC', drop)
  }

  return out
}

/** A battery: the charge is what is LEFT of the window (green, amber under 40 %, red under 20 %); an empty one blinks BİTTİ. */
function batteryArt(b: Box, l: P.Lim | undefined, left: number, c: DrawCtx, flashAt?: number): string {
  const gw = Math.min(b.w, b.h * 0.6)
  const gx = b.x + (b.w - gw) / 2
  const capH = Math.max(1.5, b.h * 0.06)
  const by = b.y + capH
  const bh = b.h - capH
  const edge = !l ? LED.bezel : left < 20 ? LED.red : left < 40 ? LED.amber : '#4B5563'
  let out = R(gx + gw * 0.32, b.y, gw * 0.36, capH + 0.5, '#6B7078')
  const warn = l !== undefined && left < 20 && left > 0 && c.motion && !c.lite
  out += `<rect x="${n(gx)}" y="${n(by)}" width="${n(gw)}" height="${n(bh)}" rx="${n(gw * 0.14)}" fill="#1A1D22" stroke="${edge}" stroke-width="${n(Math.max(W(c, 1.2), gw * 0.06))}"${warn ? ' style="animation:ppulse 1.2s infinite"' : ''}/>`
  const ix = gx + gw * 0.16
  const iw = gw * 0.68
  const iy = by + gw * 0.16
  const ih = bh - gw * 0.32
  out += R(ix, iy, iw, ih, '#0B0C0F')
  if (l) {
    const fh = ih * (left / 100)
    out += R(ix, iy + ih - fh, iw, fh, left < 20 ? '#EF4444' : left < 40 ? '#F59E0B' : '#22C55E')
    let seg = ''
    for (let k = 1; k < 5; k++) seg += `M${n(ix)} ${n(iy + (ih * k) / 5)}h${n(iw)}`
    out += `<path d="${seg}" stroke="#0B0C0F" stroke-width="${W(c, 1, ih * 0.025)}"/>`
    // the lightning mark on the charge
    const lh = Math.min(ih * 0.34, iw * 0.9)
    const lx = ix + iw / 2
    const ly = iy + ih / 2 - lh / 2
    out += `<path d="M${n(lx + lh * 0.12)} ${n(ly)}L${n(lx - lh * 0.3)} ${n(ly + lh * 0.56)}H${n(lx)}L${n(lx - lh * 0.12)} ${n(ly + lh)}L${n(lx + lh * 0.3)} ${n(ly + lh * 0.42)}H${n(lx)}Z" fill="#FDE68A" opacity="${left > 0 ? 0.85 : 0.3}"/>`
    if (left <= 0) {
      const word = t('BİTTİ')
      const fs = Math.min(iw * 0.9 / Math.max(1, textWidth(word, 1, true)), ih * 0.3)
      if (fs * c.s >= 5) out += `<text x="${n(lx)}" y="${n(iy + ih * 0.5 + fs * 0.35)}" class="pt" font-size="${n(fs)}" font-weight="800" text-anchor="middle" fill="${LED.red}"${c.motion && !c.lite ? ' style="animation:ppulse 1.6s infinite"' : ''}>${esc(word)}</text>`
    }
  } else {
    out += `<path d="M${n(ix + iw * 0.25)} ${n(iy + ih / 2)}h${n(iw * 0.5)}" stroke="#555" stroke-width="${n(Math.max(1, iw * 0.08))}"/>`
  }
  if (live(c, flashAt, 3.5)) out += `<rect x="${n(gx)}" y="${n(by)}" width="${n(gw)}" height="${n(bh)}" rx="${n(gw * 0.14)}" fill="none" stroke="#FDE047" stroke-width="${n(gw * 0.12)}" opacity="0" style="${once(c, 'pflash', 3, flashAt)}"/>`

  return out
}

/** A point on a circle at `deg` degrees clockwise from 12 o'clock. */
function polar(cx: number, cy: number, r: number, deg: number): [number, number] {
  const a = ((deg - 90) * Math.PI) / 180

  return [n(cx + r * Math.cos(a)), n(cy + r * Math.sin(a))]
}

/** An arc from `a0` to `a1` degrees (clockwise from 12 o'clock). */
function arc(cx: number, cy: number, r: number, a0: number, a1: number): string {
  if (a1 - a0 >= 359.9) return `M${n(cx)} ${n(cy - r)}A${n(r)} ${n(r)} 0 1 1 ${n(cx)} ${n(cy + r)}A${n(r)} ${n(r)} 0 1 1 ${n(cx)} ${n(cy - r)}`
  const [sx, sy] = polar(cx, cy, r, a0)
  const [ex, ey] = polar(cx, cy, r, a1)

  return `M${sx} ${sy}A${n(r)} ${n(r)} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${ex} ${ey}`
}

/**
 * The pace ring: the window itself, the reset at the top. The part gone is dim; the time ahead green
 * when the allowance lasts at this pace, else amber up to the moment it runs out and red after it; a
 * white dot is now, a red notch where it runs out. One step a day (the week) or an hour (5 hours).
 */
function ringArt(b: Box, l: P.Lim, left: number, c: DrawCtx, locked: boolean): string {
  const r0 = Math.min(b.w, b.h) / 2
  const sw = Math.max(W(c, 2), r0 * 0.24)
  const r = r0 - sw / 2 - 0.5
  const cx = b.x + b.w / 2
  const cy = b.y + b.h / 2
  const ms = pencereMs(l.kind ?? '')
  const reset = l.resetsAt ?? c.now
  const start = reset - ms
  // a step of the window: an hour of a week, five minutes of five hours (the picture does not change every second)
  const step = ms >= 24 * 3_600_000 ? 3_600_000 : 300_000
  const now = Math.floor(c.now / step) * step
  const f = clamp((now - start) / ms, 0, 1)
  const runsOut = l.fullAt !== undefined && l.fullAt < reset && l.fullAt > c.now
  const g = runsOut ? clamp(((l.fullAt as number) - start) / ms, f, 1) : 1
  let out = `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fill="none" stroke="#2A2F37" stroke-width="${n(sw)}"/>`
  const stroke = (a0: number, a1: number, color: string, extra = '') => (a1 - a0 > 0.2 ? `<path d="${arc(cx, cy, r, a0, a1)}" fill="none" stroke="${color}" stroke-width="${n(sw)}"${extra}/>` : '')
  out += stroke(0, f * 360, '#4B5563')
  if (locked || left <= 0) out += stroke(f * 360, 360, '#EF4444', ' opacity=".85"')
  else if (runsOut) out += stroke(f * 360, g * 360, '#F59E0B') + stroke(g * 360, 360, '#EF4444')
  else out += stroke(f * 360, 360, l.rate !== undefined ? '#22C55E' : '#64748B')
  // the window's steps: days of a week, hours of five
  const steps = ms >= 6 * 24 * 3_600_000 ? 7 : ms <= 6 * 3_600_000 ? 5 : 4
  let ticks = ''
  for (let i = 0; i < steps; i++) {
    const [x1, y1] = polar(cx, cy, r - sw / 2, (i * 360) / steps)
    const [x2, y2] = polar(cx, cy, r + sw / 2, (i * 360) / steps)
    ticks += `M${x1} ${y1}L${x2} ${y2}`
  }
  out += `<path d="${ticks}" stroke="${LED.bg}" stroke-width="${n(Math.max(W(c, 1), sw * 0.18))}"/>`
  // the reset at the top: a clay notch outside the ring
  const [tx, ty] = polar(cx, cy, r + sw * 0.75, 0)
  out += `<path d="M${n(tx - sw * 0.35)} ${n(ty - sw * 0.35)}h${n(sw * 0.7)}l${n(-sw * 0.35)} ${n(sw * 0.45)}z" fill="#D97757"/>`
  if (runsOut && !locked) {
    const [fx, fy] = polar(cx, cy, r, g * 360)
    out += `<circle cx="${fx}" cy="${fy}" r="${n(sw * 0.42)}" fill="#EF4444" stroke="${LED.bg}" stroke-width="${n(sw * 0.12)}"/>`
  }
  const [nx, ny] = polar(cx, cy, r, f * 360)
  out += `<circle cx="${nx}" cy="${ny}" r="${n(sw * 0.38)}" fill="#F8FAFC" stroke="${LED.bg}" stroke-width="${n(sw * 0.14)}"/>`
  // an hourglass in the middle: time, not an amount
  const hr = (r - sw / 2) * 0.55
  if (hr * c.s >= 4) {
    const hx = cx
    const hy = cy
    const sand = locked || left <= 0 ? '#EF4444' : runsOut ? '#F59E0B' : '#D4A27F'
    out += `<path d="M${n(hx - hr * 0.62)} ${n(hy - hr)}h${n(hr * 1.24)}M${n(hx - hr * 0.62)} ${n(hy + hr)}h${n(hr * 1.24)}" stroke="#9AA3AE" stroke-width="${n(Math.max(W(c, 1), hr * 0.14))}" stroke-linecap="round"/>`
    out += `<path d="M${n(hx - hr * 0.5)} ${n(hy - hr * 0.86)}L${n(hx + hr * 0.5)} ${n(hy - hr * 0.86)}L${n(hx + hr * 0.08)} ${n(hy)}L${n(hx + hr * 0.5)} ${n(hy + hr * 0.86)}L${n(hx - hr * 0.5)} ${n(hy + hr * 0.86)}L${n(hx - hr * 0.08)} ${n(hy)}Z" fill="none" stroke="#9AA3AE" stroke-width="${n(Math.max(W(c, 0.8), hr * 0.08))}" stroke-linejoin="round"/>`
    // the sand below grows with the part of the window gone; above, what is left of it
    const top = 1 - f
    out += `<path d="M${n(hx - hr * 0.4 * top)} ${n(hy - hr * 0.1 - hr * 0.62 * top)}H${n(hx + hr * 0.4 * top)}L${n(hx)} ${n(hy - hr * 0.08)}Z" fill="${sand}"/>`
    out += `<path d="M${n(hx - hr * 0.42)} ${n(hy + hr * 0.8)}H${n(hx + hr * 0.42)}L${n(hx + hr * 0.42 * (1 - f))} ${n(hy + hr * 0.8 - hr * 0.6 * f)}H${n(hx - hr * 0.42 * (1 - f))}Z" fill="${sand}" opacity=".9"/>`
    // a grain falling while the window runs (meaningful: time is passing; still in a still picture)
    if (c.motion && !c.lite && left > 0 && !locked) out += `<rect x="${n(hx - hr * 0.04)}" y="${n(hy)}" width="${n(hr * 0.08)}" height="${n(hr * 0.14)}" fill="${sand}" style="--py:${n(hr * 0.55)}px;animation:pscroll 1.6s linear infinite"/>`
  }

  return out
}

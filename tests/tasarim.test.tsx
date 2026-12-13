// 2.1 görsel yeniden tasarım: gösterge rafı, etiketler, yerleşim bölgeleri, yazı çakışması, platform
// rozetleri, z-sırası (#12), boyut düzeltmesi (#7) ve alt sınır (#8).
import { expect } from 'claude-code/testing'
import { test } from './zaman'

import type { Usage, Worker } from '../types'
import { setDil } from '../hooks/dil'
import { gaugeRack } from '../hooks/gauges'
import { hudSvg, useHudTheme } from '../hooks/hud'
import { BAR_UNDER_PX, layoutOffice, route } from '../hooks/layout'
import type { Box, OfficeLayout } from '../hooks/layout'
import { mascotFor, scaleOf, stepScale } from '../hooks/logic'
import { beginTexts, textBoxes } from '../hooks/props'
import type { DrawCtx, Lim } from '../hooks/props'
import { STYLE, badgeOf, sceneSvg } from '../hooks/scene'

const N = Date.UTC(2026, 11, 2, 9, 0, 0)
const H1 = 3_600_000
const iso = (t: number) => new Date(t).toISOString()

const boss = (extra: Partial<Worker> = {}): Worker => ({ id: 'boss', n: -1, name: 'Patron', role: 'Patron', task: '', color: '#D97757', seat: -1, activity: 'thinking', bubble: '', detail: '', tools: 0, tokensOut: 0, since: N - 5000, joinedAt: N - 999_999, model: 'claude-opus-5-5', ...extra })
const crew = (n: number, extra: (i: number) => Partial<Worker> = () => ({})): Worker[] => [
  boss(),
  ...Array.from({ length: n }, (_, i): Worker => ({ id: `a${i}`, n: i, name: `Ajan ${i + 1}`, role: 'Genel', task: '', color: '#5B8FC7', seat: i, activity: 'writing', bubble: '', detail: '', tools: 3, tokensOut: 0, since: N - 20_000, joinedAt: N - 200_000 + i * 1000, ...extra(i) })),
]
const SIZES: Array<[number, number]> = [[260, 300], [340, 380], [380, 640], [600, 800], [856, 761], [900, 700], [1100, 800], [1280, 968], [1400, 900], [1600, 600], [2400, 700], [340, 1400]]

/** Every `<text>` of a drawing: where it stands, its size, what it says. */
function texts(svg: string): Array<{ x: number; y: number; fs: number; s: string; mid: boolean }> {
  return [...svg.matchAll(/<text x="([-\d.]+)" y="([-\d.]+)"([^>]*)>([^<]*)<\/text>/g)].map(m => ({
    x: Number(m[1]),
    y: Number(m[2]),
    fs: Number(/font-size="([\d.]+)"/.exec(m[3] as string)?.[1] ?? 0),
    s: m[4] as string,
    mid: /text-anchor="middle"/.test(m[3] as string),
  }))
}

const ctxOf = (L: OfficeLayout, theme: 'dark' | 'light' = 'dark'): DrawCtx => ({ s: L.s, now: N, motion: true, lite: false, settled: false, theme })
const lim = (kind: string, pct: number, resetH: number, extra: Partial<Lim> = {}): Lim => ({ kind, pct, resetsAt: N + resetH * H1, ...extra })
type Plan = { name: string; cells: Lim[]; ring?: Lim; locked?: boolean }
const PLANS: Plan[] = [
  { name: 'ultra', cells: [lim('seven_day', 38, 80, { rate: 0.3 })], ring: lim('seven_day', 38, 80, { rate: 0.3 }) },
  { name: 'ultra+fable', cells: [lim('seven_day', 38, 80, { rate: 0.3 }), lim('seven_day_fable', 61, 80)], ring: lim('seven_day', 38, 80, { rate: 0.3 }) },
  { name: 'max', cells: [lim('five_hour', 64, 1.5, { rate: 40, fullAt: N + 0.8 * H1 }), lim('seven_day', 41, 90)], ring: lim('five_hour', 64, 1.5, { rate: 40, fullAt: N + 0.8 * H1 }) },
  { name: 'kilit', cells: [lim('seven_day', 100, 50)], ring: lim('seven_day', 100, 50), locked: true },
  { name: 'limitsiz', cells: [] },
]
const NUMBER = /^(%\d+|\d+%|—|Yeter|Enough|(\S+ )?\d{2}:\d{2})$/
const LABEL = /^[A-ZÇĞİÖŞÜ0-9][A-ZÇĞİÖŞÜ0-9 ]+$/

test('2.1: the gauge rack writes a one-line label under every number, whole, in every mode, size, plan and language', { timeoutMs: 20_000 }, () => {
  const wrong: string[] = []
  for (const lang of ['tr', 'en'] as const) {
    setDil(lang)
    for (const [W, H] of SIZES) {
      const L = layoutOffice({ workers: crew(6), W, H })
      const box = L.objects.gauges as Box
      for (const p of PLANS) {
        beginTexts(L.s)
        const svg = gaugeRack(box, L.gaugeMode, { ctx: { pct: 46, tokens: 460_000, window: 1_000_000, autoAt: 75 }, cells: p.cells, ring: p.ring, locked: p.locked }, ctxOf(L))
        const at = `${lang} ${W}x${H} ${L.gaugeMode} ${p.name}`
        const ts = texts(svg)
        if (ts.some(x => x.s.includes('…'))) wrong.push(`${at}: a cut text`)
        const nums = ts.filter(x => NUMBER.test(x.s))
        if (nums.length < 2) wrong.push(`${at}: ${nums.length} numbers`)
        for (const nb of nums) {
          // its label: on the same axis, one line under it
          const under = ts.find(l => l !== nb && LABEL.test(l.s) && Math.abs(l.x - nb.x) < 0.6 && l.y > nb.y && l.y - nb.y < nb.fs * 2.2)
          if (!under) wrong.push(`${at}: "${nb.s}" has no label under it`)
          else if (under.fs * L.s < 7.49) wrong.push(`${at}: the label "${under.s}" is under 7.5 px`)
        }
        // nothing of it outside the rack
        for (const t of textBoxes()) if (t.x < box.x - 0.5 || t.y < box.y - 0.5 || t.x + t.w > box.x + box.w + 0.5 || t.y + t.h > box.y + box.h + 0.5) wrong.push(`${at}: a text off the rack`)
      }
    }
  }
  setDil('tr')
  expect(wrong).toEqual([])
})

test('2.1: the allowance always reads as what is LEFT; the pace ring says enough, when it runs out, or when it resets', () => {
  const L = layoutOffice({ workers: crew(3), W: 1400, H: 900 })
  // (a fresh text register per picture, as each frame starts one)
  const draw = (p: Plan): string => {
    beginTexts(L.s)

    return gaugeRack(L.objects.gauges as Box, L.gaugeMode, { ctx: { pct: 46 }, cells: p.cells, ring: p.ring, locked: p.locked }, ctxOf(L))
  }
  const [ultra, fable, max, kilit, none] = PLANS as [Plan, Plan, Plan, Plan, Plan]
  const u = draw(ultra)
  expect(u).toContain('>%62<')
  expect(u).toMatch(/>HAFTALIK KALAN<|>HAFTA KALAN</)
  expect(u).toContain('>Yeter<')
  expect(u).toContain('>BU HIZLA<')
  expect(u).not.toMatch(/5 SAAT|5S/)
  const f = draw(fable)
  expect(f).toContain('>%39<')
  expect(f).toMatch(/>FABLE KALAN</)
  const m = draw(max)
  expect(m).toContain('>%36<')
  expect(m).toMatch(/>5 SAATLİK KALAN<|>5S KALAN</)
  expect(m).toMatch(/>BU HIZLA BİTER<|>BİTER</)
  const k = draw(kilit)
  expect(k).toContain('>%0<')
  expect(k).toContain('BİTTİ')
  expect(k).toContain('>YENİLENİR<')
  expect(draw(none)).toMatch(/>LİMİT BİLGİSİ YOK<|>LİMİT YOK</)
  setDil('en')
  const e = draw(ultra)
  expect(e).toContain('>62%<')
  expect(e).toMatch(/>WEEKLY LEFT<|>WEEK LEFT</)
  expect(e).toContain('>Enough<')
  expect(e).toContain('>AT THIS PACE<')
  setDil('tr')
})

test('2.1: the zones: the gauge rack is a cabinet in a roomy boss strip, a band on the wall, a bar under 380 px; the ticker is the foot', () => {
  for (const [W, H] of SIZES) {
    const L = layoutOffice({ workers: crew(6), W, H })
    const g = L.objects.gauges as Box
    expect(g).toBeDefined()
    if (W < BAR_UNDER_PX) expect(L.gaugeMode).toBe('bar')
    const zone = L.gaugeMode === 'cabinet' ? L.zones.boss : L.zones.wall
    expect(g.x >= zone.x - 0.5 && g.y >= zone.y - 0.5 && g.x + g.w <= zone.x + zone.w + 0.5 && g.y + g.h <= zone.y + zone.h + 0.5).toBe(true)
    // a cabinet has room for four labelled cells at the 7.5 px floor
    if (L.gaugeMode === 'cabinet') expect(g.w * L.s).toBeGreaterThanOrEqual(4 * 58)
    expect(Math.abs(L.zones.ticker.y + L.zones.ticker.h - L.SH)).toBeLessThan(0.5)
    // the objects do not overlap one another
    const objs = Object.entries(L.objects) as Array<[string, Box]>
    for (let i = 0; i < objs.length; i++) {
      for (let j = i + 1; j < objs.length; j++) {
        const [a, b] = [objs[i]?.[1] as Box, objs[j]?.[1] as Box]
        const ix = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x))
        const iy = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y))
        if (ix * iy > 0.5) throw new Error(`${W}x${H}: ${objs[i]?.[0]} overlaps ${objs[j]?.[0]}`)
      }
    }
    // the grid's rows stand together: no cell much taller than its desk (no tall gap above every row)
    const cell = L.cells[0]
    if (cell && L.rows > 0) expect(cell.box.h).toBeLessThanOrEqual(110 * 1.25 * 1.16 + 0.5)
  }
  // a wide office stands its cabinet in the boss strip, a mid one hangs a band
  expect(layoutOffice({ workers: crew(6), W: 1400, H: 900 }).gaugeMode).toBe('cabinet')
})

const MIXED = (): Worker[] => [
  boss({ activity: 'delegating' }),
  { ...crew(1)[1] as Worker, id: 'a1', name: 'Yazılımcı', model: 'claude-sonnet-5-5', effort: 'high' },
  { ...crew(2)[2] as Worker, id: 'cx', n: 1, seat: 1, name: 'Codex', kind: 'external', via: 'gpt', platform: 'codex', model: 'gpt-6.2-sol', effort: 'xhigh', activity: 'running' },
  { ...crew(3)[3] as Worker, id: 'ag', n: 2, seat: 2, name: 'Antigravity', kind: 'external', via: 'agy', platform: 'antigravity', model: 'claude-opus-5-5', activity: 'reading' },
  { ...crew(4)[4] as Worker, id: 'cx2', n: 3, seat: 3, name: 'Codex 2', kind: 'external', via: 'gpt', platform: 'codex', model: 'glm-5.3', activity: 'thinking' },
  { ...crew(5)[5] as Worker, id: 'cl', n: 4, seat: 4, name: 'Claude oturumu', kind: 'external', platform: 'claude_dis', model: 'claude-opus-5-5', activity: 'waiting' },
]
const USAGE: Usage = { ctxPct: 46, ctxTokens: 460_000, ctxWindow: 1_000_000, limits: [{ kind: 'seven_day', pct: 38, resetsAt: iso(N + 80 * H1) }, { kind: 'seven_day_fable', pct: 61, resetsAt: iso(N + 80 * H1) }], at: N, history: [12, 46], usd: 41.2 }
const TURN = { active: true, steps: 3, turns: 7, prompt: 'Ofisi yeniden tasarla', model: 'claude-opus-5-5', effort: 'xhigh', plan: { done: 3, total: 7 } }
const STATS = { tools: { Read: 23, Grep: 4, Edit: 11, Bash: 14, WebFetch: 4 }, hired: 5, outTokens: 100_000, inTokens: 1_000_000, cacheRead: 0, sessionStart: N - 2 * H1, done: 4 }

// (48 whole pictures: about 0.2 s on a quiet machine; the time is for a busy one)
test('2.1: no text is laid over another, at any size, in either language and theme', { timeoutMs: 30_000 }, () => {
  const wrong: string[] = []
  for (const lang of ['tr', 'en'] as const) {
    setDil(lang)
    for (const theme of ['dark', 'light'] as const) {
      for (const [W, H] of SIZES) {
        const svg = sceneSvg({ workers: MIXED(), usage: USAGE, turn: TURN, stats: STATS, now: N, motion: true, W, H, theme, daily: { day: '2026-12-02', usd: 96.4, sessions: 3, at: N } }).svg
        // the rack's labels made it into the whole picture too (nothing else's text pushed them out)
        const want = lang === 'en' ? [/>(CONTEXT USED|CONTEXT)</, />(WEEKLY|WEEK) LEFT</, />FABLE LEFT</] : [/>(BAĞLAM DOLULUĞU|BAĞLAM)</, />(HAFTALIK|HAFTA) KALAN</, />FABLE KALAN</]
        for (const re of want) if (!re.test(svg)) wrong.push(`${lang} ${theme} ${W}x${H}: no ${re}`)
        const bs = textBoxes()
        for (let i = 0; i < bs.length; i++) {
          for (let j = i + 1; j < bs.length; j++) {
            const [a, b] = [bs[i] as Box, bs[j] as Box]
            // (a glowing title is written twice in one place)
            if (Math.abs(a.x - b.x) < 0.01 && Math.abs(a.y - b.y) < 0.01 && Math.abs(a.w - b.w) < 0.01) continue
            const ix = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x))
            const iy = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y))
            if (iy > 0.6 && ix * iy > 1) wrong.push(`${lang} ${theme} ${W}x${H}: ${JSON.stringify(a)} × ${JSON.stringify(b)}`)
          }
        }
      }
    }
  }
  setDil('tr')
  expect(wrong).toEqual([])
})

test('2.1: no random numbers on the furniture; the counts are labelled on the scoreboard, its labels under its numbers', () => {
  useHudTheme('dark')
  const svg = hudSvg({ workers: MIXED(), feed: [], usage: USAGE, turn: TURN, stats: STATS, now: N, motion: true, width: 1400, fill: 900, daily: { day: '2026-12-02', usd: 96.4, sessions: 3, at: N } }).svg
  // the numbered bookshelf, archive, rack, globe, plant, printer, coffee and calendar are gone
  expect(svg).not.toMatch(/>\d+ (dosya|yazım|komut|web|rapor|iş bitti)</)
  expect(svg).not.toMatch(/>oto %\d+</)
  expect(svg).not.toMatch(/>(Pz|Pt|Sa|Ça|Pe|Cu|Ct)</)
  expect(svg).not.toMatch(/>Sıradaki · #\d+</)
  const ts = texts(svg)
  for (const [label, value] of [['BUGÜN', '$96.40'], ['BU SOHBET', '$41.20'], ['TUR', '7']] as const) {
    const l = ts.find(t => t.s === label)
    const v = ts.filter(t => t.s === value).find(t => l && Math.abs(t.x - l.x) < 12 && t.y < l.y)
    expect(l).toBeDefined()
    expect(v).toBeDefined()
  }
  // the door: its count, then its word under it
  const inside = ts.find(t => t.s === 'İÇERİDE')
  const count = ts.find(t => t.s === '5/5')
  if (inside && count) expect(inside.y).toBeGreaterThan(count.y)
})

test('2.1: each platform has its badge and its mascot, whatever model it runs', () => {
  expect(badgeOf({ via: 'gpt' })).toBe('codex')
  expect(badgeOf({ platform: 'codex' })).toBe('codex')
  expect(badgeOf({ via: 'agy', platform: 'antigravity' })).toBe('agy')
  expect(badgeOf({ platform: 'claude_dis' })).toBe('session')
  expect(badgeOf({})).toBeUndefined()
  expect(mascotFor({ id: 'x', via: 'agy', model: 'claude-opus-5-5' })).toBe('agy')
  expect(mascotFor({ id: 'x', via: 'gpt', model: 'glm-5.3' })).toBe('gpt')
  const svg = sceneSvg({ workers: MIXED(), usage: USAGE, turn: TURN, stats: STATS, now: N, motion: true, W: 1400, H: 900 }).svg
  for (const id of ['pk-cx', 'pk-agy', 'pk-ot']) expect(svg).toContain(`href="#${id}"`)
  // the model label from the general reader, its effort in words
  expect(svg).toContain('GPT-6.2 Sol')
  expect(svg).toContain('GLM-5.3')
})

test('2.1 #12: one who walks is drawn among the desks by its depth: in front of the row it walks by, behind the rows nearer the viewer', () => {
  const ws = crew(12)
  const W = 1100
  const H = 900
  const L = layoutOffice({ workers: ws, W, H, now: N })
  expect(L.rows).toBeGreaterThanOrEqual(3)
  const row0 = L.cells.filter(c => c.row === 0 && c.kind === 'desk')
  const row1 = L.cells.filter(c => c.row === 1 && c.kind === 'desk')
  const row2 = L.cells.filter(c => c.row === 2 && c.kind === 'desk')
  // a0 walks along the first row's walkway, from its own desk to the next one
  const from = (row0[0] as (typeof row0)[0]).seat
  const to = (row0[1] as (typeof row0)[0]).seat
  const moves = new Map([['a0', { pts: route(L, from, to), at: N - 400, dur: 3000, kind: 'repack' as const }]])
  const svg = sceneSvg({ workers: ws, usage: USAGE, turn: TURN, stats: STATS, now: N, motion: true, W, H, moves }).svg
  const walk = svg.indexOf('<animateTransform attributeName="transform" type="translate"')
  expect(walk).toBeGreaterThan(0)
  const nameAt = (i: number) => {
    const who = [...L.seats].find(([, ci]) => ci === i)?.[0]
    const w = ws.find(x => x.id === who)
    return w ? svg.indexOf(`<title>${w.name} — `) : -1
  }
  for (const c of row1.concat(row2)) {
    const at = nameAt(c.i)
    if (at > 0) expect(walk).toBeLessThan(at)
  }
  for (const c of row0) {
    const at = nameAt(c.i)
    if (at > 0 && c.i !== 0) expect(walk).toBeGreaterThan(at)
  }
})

test('2.1: in English nothing of the picture or its hover tips stays Turkish', { timeoutMs: 20_000 }, () => {
  setDil('en')
  const acts = ['writing', 'reading', 'running', 'thinking', 'waiting', 'done', 'failed', 'idle', 'planning', 'web'] as const
  const ws: Worker[] = [
    ...crew(10, i => ({ activity: acts[i % acts.length] as Worker['activity'], model: i % 2 ? 'gpt-6.2-sol' : 'claude-sonnet-5-5', effort: i % 3 ? 'high' : 'xhigh' })),
    { ...crew(11)[11] as Worker, id: 'ex', n: 10, seat: 10, name: 'Codex', kind: 'external', via: 'gpt', platform: 'codex', model: 'gpt-7-nova' },
  ]
  const wrong: string[] = []
  for (const [W, H] of [[1400, 900], [900, 700], [380, 640]] as Array<[number, number]>) {
    for (const usage of [USAGE, { ...USAGE, limits: [{ kind: 'five_hour', pct: 92, resetsAt: iso(N + H1) }, { kind: 'seven_day', pct: 100, resetsAt: iso(N + 50 * H1) }] }]) {
      const svg = sceneSvg({ workers: ws, usage, turn: TURN, stats: STATS, now: N, motion: true, W, H, daily: { day: '2026-12-02', usd: 96.4, sessions: 3, at: N } }).svg
      const said = [...svg.matchAll(/<text[^>]*>([^<]*)<\/text>|<title>([^<]*)<\/title>|<tspan[^>]*>([^<]*)<\/tspan>/g)].map(m => m[1] ?? m[2] ?? m[3] ?? '')
      for (const s of said) if (/[çğıöşüÇĞİÖŞÜ]|\b(efor|dk|patron|mesaide|mola|kalan|hafta)\b/i.test(s)) wrong.push(`${W}x${H}: ${s}`)
    }
  }
  setDil('tr')
  expect([...new Set(wrong)]).toEqual([])
})

test('2.1 #7 #8: the size correction keeps to 70–130 %; a pane down to 260 × 300 px still lays out a whole office', () => {
  expect(scaleOf({})).toBe(1)
  expect(scaleOf({ olcek: 5 })).toBe(1.3)
  expect(scaleOf({ olcek: 0.1 })).toBe(0.7)
  expect(scaleOf({ olcek: 'x' })).toBe(1)
  expect(stepScale(1, 1)).toBe(1.1)
  expect(stepScale(1.3, 1)).toBe(1.3)
  expect(stepScale(0.7, -1)).toBe(0.7)
  const hud = hudSvg({ workers: crew(6), feed: [], usage: USAGE, turn: TURN, stats: STATS, now: N, motion: true, width: 200, fill: 200 })
  expect(hud.width).toBe(260)
  expect(hud.height).toBe(300)
  expect(hud.svg.length).toBeLessThan(131_072)
})

test('2.1: the motion is calm, meaningful and off when the system asks for less motion', () => {
  expect(STYLE).toMatch(/@media \(prefers-reduced-motion:reduce\)\{\*\{animation:none!important\}\}/)
  const ws = crew(3, i => (i === 0 ? { activity: 'failed' as const } : i === 1 ? { activity: 'waiting' as const } : { activity: 'idle' as const }))
  const svg = sceneSvg({ workers: ws, usage: USAGE, turn: TURN, stats: STATS, now: N, motion: true, W: 1100, H: 800 }).svg
  // an error: the red sign over the head; a desk that waits: the amber ring on the floor; the idle one breathes
  expect(svg).toContain('animation:alert')
  expect(svg).toContain('animation:phalo')
  expect(svg).toContain('animation:breathe')
  // a still picture has none of it moving
  const still = sceneSvg({ workers: ws, usage: USAGE, turn: TURN, stats: STATS, now: N, motion: false, W: 1100, H: 800 }).svg
  expect(still).toContain('class="still"')
})

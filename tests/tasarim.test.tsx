// 2.1'den kalan ve v3 binasında da geçerli olan kurallar: platformun figürü, İngilizcede Türkçe kalıntı yok,
// boyut düzeltmesi (#7), en küçük panel (#8), sakin ve kapatılabilir hareket.
import { expect } from 'claude-code/testing'
import { test } from './zaman'

import type { Usage, Worker } from '../types'
import { setDil } from '../hooks/dil'
import { hudSvg } from '../hooks/hud'
import { mascotFor, scaleOf, stepScale } from '../hooks/logic'
import { satir, sureOf } from '../hooks/kisi'

const N = Date.UTC(2026, 11, 2, 9, 0, 0)
const H1 = 3_600_000
const iso = (t: number) => new Date(t).toISOString()

const boss = (extra: Partial<Worker> = {}): Worker => ({ id: 'boss', n: -1, name: 'Patron', role: 'Patron', task: '', color: '#D97757', seat: -1, activity: 'thinking', bubble: '', detail: '', tools: 0, tokensOut: 0, since: N - 5000, joinedAt: N - 999_999, model: 'claude-opus-5-5', ...extra })
const crew = (n: number, extra: (i: number) => Partial<Worker> = () => ({})): Worker[] => [
  boss(),
  ...Array.from({ length: n }, (_, i): Worker => ({ id: `a${i}`, n: i, name: `Ajan ${i + 1}`, role: 'Genel', task: '', color: '#5B8FC7', seat: i, activity: 'writing', bubble: '', detail: '', tools: 3, tokensOut: 0, since: N - 20_000, joinedAt: N - 200_000 + i * 1000, ...extra(i) })),
]

const USAGE: Usage = { ctxPct: 46, ctxTokens: 460_000, ctxWindow: 1_000_000, limits: [{ kind: 'seven_day', pct: 38, resetsAt: iso(N + 80 * H1) }, { kind: 'seven_day_fable', pct: 61, resetsAt: iso(N + 80 * H1) }], at: N, history: [12, 46], usd: 41.2 }
const TURN = { active: true, steps: 3, turns: 7, plan: { done: 3, total: 7 } }
const ciz = (workers: Worker[], width: number, fill: number, o: Partial<Parameters<typeof hudSvg>[0]> = {}): ReturnType<typeof hudSvg> =>
  hudSvg({ workers, usage: USAGE, turn: TURN, now: N, motion: true, width, fill, ...o })

test('2.1: each platform has its own figure, whatever model it runs', () => {
  expect(mascotFor({ id: 'x', via: 'agy', model: 'claude-opus-5-5' })).toBe('agy')
  expect(mascotFor({ id: 'x', via: 'gpt', model: 'glm-5.3' })).toBe('gpt')
  const ws: Worker[] = [
    ...crew(2),
    { ...(crew(3)[3] as Worker), kind: 'external', via: 'gpt', model: 'glm-5.3' },
    { ...(crew(4)[4] as Worker), kind: 'external', via: 'agy', model: 'claude-opus-5-5' },
    { ...(crew(5)[5] as Worker), kind: 'external', via: 'harici', model: 'gpt-6.2-sol' },
  ]
  const { svg } = ciz(ws, 760, 560)
  for (const id of ['claude', 'codex', 'yildiz', 'gezegen']) expect(svg).toContain(`id="${id}-`)
  expect(svg).not.toContain('id="robot-')
})

test('2.1: in English nothing of the picture, its text alternative or the list stays Turkish', { timeoutMs: 20_000 }, () => {
  setDil('en')
  const acts = ['writing', 'reading', 'running', 'thinking', 'waiting', 'done', 'failed', 'idle', 'planning', 'web'] as const
  const ws: Worker[] = [
    ...crew(10, i => ({ name: 'Yazılımcı', activity: acts[i % acts.length] as Worker['activity'], model: i % 2 ? 'gpt-6.2-sol' : 'claude-sonnet-5-5', effort: i % 3 ? 'high' : 'xhigh', cumle: undefined })),
    { ...(crew(11)[11] as Worker), id: 'ex', n: 10, seat: 10, name: 'Codex', kind: 'external', via: 'gpt', platform: 'codex', model: 'gpt-7-nova' },
  ]
  const wrong: string[] = []
  for (const [W, H] of [[1400, 900], [900, 700], [380, 640]] as Array<[number, number]>) {
    for (const usage of [USAGE, { ...USAGE, limits: [{ kind: 'five_hour', pct: 92, resetsAt: iso(N + H1) }, { kind: 'seven_day', pct: 100, resetsAt: iso(N + 50 * H1) }] }]) {
      const hud = ciz(ws, W, H, { usage })
      const said = [...hud.yazilar.map(y => y.s), hud.alt, ...ws.map(w => `${satir(w, N)} ${sureOf(w, N)}`)]
      for (const s of said) if (/[çğıöşüÇĞİÖŞÜ]|\b(efor|dk|patron|mesaide|mola|kalan|hafta)\b/i.test(s)) wrong.push(`${W}x${H}: ${s}`)
    }
  }
  setDil('tr')
  expect([...new Set(wrong)]).toEqual([])
})

test('2.1 #7 #8: the size correction keeps to 70–130 %; a pane down to 236 × 200 px still lays out a whole house', () => {
  expect(scaleOf({})).toBe(1)
  expect(scaleOf({ olcek: 5 })).toBe(1.3)
  expect(scaleOf({ olcek: 0.1 })).toBe(0.7)
  expect(scaleOf({ olcek: 'x' })).toBe(1)
  expect(stepScale(1, 1)).toBe(1.1)
  expect(stepScale(1.3, 1)).toBe(1.3)
  expect(stepScale(0.7, -1)).toBe(0.7)
  const hud = ciz(crew(6), 200, 100)
  expect(hud.width).toBe(236)
  expect(hud.height).toBeGreaterThanOrEqual(200)
  // nobody is left out of the picture for want of width
  expect(new Set(hud.yazilar.map(y => y.s)).size).toBeGreaterThanOrEqual(7)
  expect(hud.svg.length).toBeLessThan(131_072)
})

test('2.1: the motion is calm, meaningful and off when the system asks for less motion', () => {
  const ws = crew(3, i => (i === 0 ? { activity: 'failed' as const } : i === 1 ? { activity: 'waiting' as const } : { activity: 'idle' as const }))
  const { svg } = ciz(ws, 1100, 800)
  // a failure, a request for you and a rest are three motions of the figure itself
  for (const h of ['takil', 'el1', 'el2']) expect(svg).toContain(`id="claude-${h}"`)
  expect(svg).toMatch(/id="claude-(kahve|uyu|dur)"/)
  expect(svg).toMatch(/@media \(prefers-reduced-motion:reduce\)\{\*\{animation:none!important\}\}/)
  // no endless loop runs at the screen's rate
  for (const a of svg.match(/animation:[^;"]*infinite/g) ?? []) expect(a).toContain('steps(')
  // a still picture has none of it moving
  const still = ciz(ws, 1100, 800, { motion: false }).svg
  expect(still).not.toMatch(/animation:|@keyframes/)
})

test('v3: the figures tell only their own work: a full context, a spent quota or a full Fable counter changes no motion', () => {
  const ws = crew(5, i => ({ activity: (['writing', 'reading', 'running', 'thinking', 'web'] as const)[i] ?? 'writing' }))
  const motions = (usage: Usage) => [...new Set([...ciz(ws, 760, 560, { usage }).svg.matchAll(/href="#((?:claude|codex|yildiz|gezegen)-[^"]+)"/g)].map(m => m[1]))].sort()
  const calm = motions(USAGE)
  expect(calm.length).toBeGreaterThan(3)
  for (const o of [{ ctxPct: 97 }, { limits: [{ kind: 'seven_day', pct: 96, resetsAt: iso(N + H1) }] }, { limits: [{ kind: 'seven_day_fable', pct: 95, resetsAt: iso(N + H1) }] }]) expect(motions({ ...USAGE, ...o })).toEqual(calm)
  // the context is said by the boss's tank and by the line under the list
  expect(ciz(ws, 760, 560, { usage: { ...USAGE, ctxPct: 97 } }).svg).not.toBe(ciz(ws, 760, 560).svg)
})

test('4.0: nobody is left out of the picture: 45 or 100 people all have a place, and the summary counts everyone', () => {
  for (const n of [45, 100]) {
    const hud = ciz(crew(n), 1520, 936)
    expect(new Set(hud.plan.yerler.filter(q => q.kisi && q.tur !== 'ayrilmis').map(q => q.kisi?.id)).size).toBe(n)
    expect(hud.alt).toMatch(new RegExp(`${n} çalışıyor`))
  }
})

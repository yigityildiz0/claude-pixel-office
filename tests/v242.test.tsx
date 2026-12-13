// 2.4.2: the picture's frame rate and element ceiling, the shared process look's claim. (The timers, the rotation and the
// settings line, which need the engine, are in ofis.test.tsx; the guard's own functions in kaynak.test.tsx.)
import { expect } from 'claude-code/testing'
import { test } from './zaman'

import type { LimitReading, Usage, Worker } from '../types'
import { SVG_NODES, hudSvg, useHudTheme } from '../hooks/hud'
import { MAX_FPS, capFps, svgNodes } from '../hooks/scene'
import { claimOf, withClaim } from '../hooks/surec'

const N = Date.UTC(2026, 11, 2, 9, 0, 0)
const H1 = 3_600_000
const R = new Date(N + 80 * H1).toISOString()
const boss = (): Worker => ({ id: 'boss', n: -1, name: 'Patron', role: 'Patron', task: '', color: '#D97757', seat: -1, activity: 'thinking', bubble: '', detail: '', tools: 0, tokensOut: 0, since: N - 5000, joinedAt: N - 999_999, model: 'claude-opus-5-5' })
const crew = (n: number): Worker[] => [
  boss(),
  ...Array.from({ length: n }, (_, i): Worker => ({ id: `a${i}`, n: i, name: `Ajan ${i + 1}`, role: 'Genel', task: '', color: '#5B8FC7', seat: i, activity: i % 3 === 0 ? 'writing' : i % 3 === 1 ? 'reading' : 'thinking', bubble: '', detail: '', tools: 3, tokensOut: 0, since: N - 20_000, joinedAt: N - 200_000 + i * 1000, model: i % 2 ? 'gpt-6.2-sol' : 'claude-sonnet-5-5', effort: 'high' })),
]
const usageOf = (limits: LimitReading[]): Usage => ({ ctxPct: 40, ctxWindow: 1_000_000, limits, at: N })
const TURN = { active: true, steps: 1, turns: 1, prompt: 'Sample task', model: 'claude-opus-5-5', effort: 'xhigh' }
const STATS = { tools: { Read: 3 }, hired: 3, outTokens: 0, inTokens: 0, cacheRead: 0, sessionStart: N - H1 }
const LIMITS: LimitReading[] = [{ kind: 'seven_day', pct: 38, resetsAt: R }]

const KEYFRAMES = '@keyframes pulse{0%,100%{opacity:1}50%{opacity:.3}}@keyframes juggle{0%,100%{transform:translateY(0)}50%{transform:translateY(var(--jh))}}@keyframes jump{0%,100%{transform:translateY(0)}25%{transform:translateY(-7px)}50%{transform:translateY(0)}65%{transform:translateY(-3px)}80%{transform:translateY(0)}}'

test('2.4.2: an endless smooth animation is stepped at about 30 steps a second of its length; stepped, one-off and unknown ones stay as they are', () => {
  expect(MAX_FPS).toBe(30)
  const raw = `<svg><style>${KEYFRAMES}</style>`
    + '<g style="animation:pulse .9s -0.3s infinite"/>'
    + '<g style="--jh:3px;animation:juggle .9s -0.3s ease-in-out infinite"/>'
    + '<g style="animation:jump 2s 0s linear infinite"/>'
    + '<g style="animation:pulse .9s 1"/>'
    + '<g style="animation:chs 1s 0s steps(4) infinite"/>'
    + '<g style="animation:nostyle 1s 0s infinite"/></svg>'
  const out = capFps(raw)
  // two segments of .9 s: 30 x .9 / 2 = 14 steps each
  expect(out).toContain('animation:pulse .9s -0.3s steps(14) infinite')
  expect(out).toContain('animation:juggle .9s -0.3s steps(14) infinite')
  // five segments of 2 s: 30 x 2 / 5 = 12
  expect(out).toContain('animation:jump 2s 0s steps(12) infinite')
  expect(out).not.toMatch(/ease-in-out|linear/)
  // a one-off, a stepped one and one the style sheet has no keyframes for are not touched
  expect(out).toContain('animation:pulse .9s 1')
  expect(out).toContain('animation:chs 1s 0s steps(4) infinite')
  expect(out).toContain('animation:nostyle 1s 0s infinite')
  // the same call twice changes nothing more
  expect(capFps(out)).toBe(out)
  // a slower ceiling steps less, a very long loop is bounded
  expect(capFps(raw, 10)).toContain('animation:pulse .9s -0.3s steps(5) infinite')
  expect(capFps(`<svg><style>@keyframes slow{0%,100%{opacity:1}50%{opacity:0}}</style><g style="animation:slow 150s 0s infinite"/></svg>`)).toContain('steps(120)')
})

test('2.4.2: a crowded office (40 agents, every width) draws every endless animation stepped, inside the byte and the element ceilings', () => {
  useHudTheme('dark')
  let worst = 0
  for (const [width, fill] of [[260, 300], [380, 900], [900, 700], [1600, 900], [2600, 1000]] as Array<[number, number]>) {
    const hud = hudSvg({ workers: crew(40), feed: [], usage: usageOf(LIMITS), turn: TURN, stats: STATS, now: N, motion: true, width, fill })
    const endless = hud.svg.match(/animation:[^;"]*infinite/g) ?? []
    expect(endless.length).toBeGreaterThan(0)
    // not one endless animation left to run at the screen's rate: each carries steps()
    expect(endless.filter(a => !a.includes('steps('))).toEqual([])
    expect(hud.svg.length).toBeLessThanOrEqual(131_072)
    expect(svgNodes(hud.svg)).toBeLessThanOrEqual(SVG_NODES)
    worst = Math.max(worst, svgNodes(hud.svg))
  }
  // (the fullest office, 26 desks, is some 1 450 elements; the ceiling is not the usual case)
  expect(worst).toBeGreaterThan(300)
  expect(SVG_NODES).toBeGreaterThan(worst)
})

test('2.4.2: a picture over the element ceiling falls back to the lighter one', () => {
  const nodes = (n: number) => `<svg>${'<g/>'.repeat(n)}</svg>`
  expect(svgNodes(nodes(0))).toBe(1)
  expect(svgNodes(nodes(SVG_NODES))).toBe(SVG_NODES + 1)
  expect(svgNodes('<svg><text>a < b</text><!-- <g> --></svg>')).toBe(3)
})

test('2.4.2: the process look is claimed in the shared file: a fresh claim of another chat holds, an old one, a broken file and our own do not', () => {
  const NOW = 1_800_000_000_000
  const file = JSON.stringify({ at: NOW - 5000, agents: [] })
  const mine = withClaim(file, 'sohbet-A', NOW)
  // what the last look found stays beside the claim
  expect(JSON.parse(mine)).toMatchObject({ at: NOW - 5000, agents: [], claim: { by: 'sohbet-A', at: NOW } })
  expect(claimOf(mine, NOW + 5000, 20_000)).toEqual({ by: 'sohbet-A', at: NOW })
  // 25 s later the claim has lapsed (a look that died); a clock far ahead of ours is no claim either
  expect(claimOf(mine, NOW + 25_000, 20_000)).toBeUndefined()
  expect(claimOf(mine, NOW - 60_000, 20_000)).toBeUndefined()
  // nothing there, broken, or without a claim: nobody holds it
  expect(claimOf('', NOW, 20_000)).toBeUndefined()
  expect(claimOf('{bozuk', NOW, 20_000)).toBeUndefined()
  expect(claimOf(file, NOW, 20_000)).toBeUndefined()
  // a claim written over a broken or empty file starts a new one
  expect(JSON.parse(withClaim('{bozuk', 'sohbet-B', NOW))).toEqual({ claim: { by: 'sohbet-B', at: NOW } })
  expect(JSON.parse(withClaim('[1,2]', 'sohbet-B', NOW))).toEqual({ claim: { by: 'sohbet-B', at: NOW } })
})
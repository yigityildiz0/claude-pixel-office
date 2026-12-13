// 2.4: Ultra'da 5 saat sızıntısı yok, 40 ajanda boyut ve kare süresi, iki tema, Fable model değil.
import { expect } from 'claude-code/testing'
import { test } from './zaman'

import type { LimitReading, Usage, Worker } from '../types'
import { setDil } from '../hooks/dil'
import { hudSvg, useHudTheme } from '../hooks/hud'
import { sceneSvg } from '../hooks/scene'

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
const ULTRA: LimitReading[] = [
  { kind: 'seven_day', pct: 38, resetsAt: R },
  { kind: 'seven_day_fable', pct: 92, resetsAt: R },
]

const said = (svg: string): string[] => [...svg.matchAll(/<text[^>]*>([^<]*)<\/text>|<title>([^<]*)<\/title>|<tspan[^>]*>([^<]*)<\/tspan>/g)].map(m => m[1] ?? m[2] ?? m[3] ?? '')

test('2.4: on Ultra (no 5-hour window) nothing of the office says 5 hours, in both languages and themes; the Fable counter is no model and moves no desk', { timeoutMs: 30_000 }, () => {
  const wrong: string[] = []
  for (const lang of ['tr', 'en'] as const) {
    setDil(lang)
    for (const theme of ['dark', 'light'] as const) {
      for (const [W, H] of [[260, 300], [380, 640], [1100, 800], [2600, 900]] as Array<[number, number]>) {
        const svg = sceneSvg({ workers: crew(6), usage: usageOf(ULTRA), turn: TURN, stats: STATS, now: N, motion: true, W, H, theme }).svg
        for (const s of said(svg)) {
          if (/(^|[^\d])5\s?(S\b|SAAT|saat|-?HOUR|-?hour|h\b)/.test(s) || /5S\b/.test(s)) wrong.push(`${lang} ${theme} ${W}x${H}: "${s}"`)
          if (/fable/i.test(s) && /model|opus|sonnet|GPT/i.test(s)) wrong.push(`${lang} ${theme} ${W}x${H}: Fable as a model "${s}"`)
        }
        // the per-model counter near full is no "running low" sign at the desks (no amber alert over the boss)
        expect(svg).not.toContain('animation:alert')
      }
    }
  }
  setDil('tr')
  expect(wrong).toEqual([])
})

test('2.4: 40 agents stay inside the Svg limit at every width and draw fast', { timeoutMs: 60_000 }, () => {
  useHudTheme('dark')
  let worst = 0
  for (const [width, fill] of [[260, 300], [380, 900], [900, 700], [1600, 900], [2600, 700]] as Array<[number, number]>) {
    const t0 = performance.now()
    const hud = hudSvg({ workers: crew(40), feed: [], usage: usageOf(ULTRA), turn: TURN, stats: STATS, now: N, motion: true, width, fill })
    worst = Math.max(worst, performance.now() - t0)
    expect(hud.svg.length).toBeLessThanOrEqual(131_072)
  }
  // a generous ceiling (a loaded machine): the drawing is built once per redraw, never per frame
  expect(worst).toBeLessThan(1500)
})

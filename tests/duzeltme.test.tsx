// 2.1.1'den kalan ve v3'te de geçerli olan kurallar: kalan her yüzeyde, maskot platformdan, faz kilidi,
// İngilizce kalıntı, model adı sırası, bilinmeyen bağlam.
import { expect } from 'claude-code/testing'
import { test } from './zaman'

import type { LimitReading, Usage, Worker } from '../types'
import { applyLoop } from '../hooks/activities'
import { EN as EN_DIL, setDil } from '../hooks/dil'
import { EN as EN_SOZLUK } from '../hooks/dil-sozluk'

const EN: Readonly<Record<string, string>> = { ...EN_SOZLUK, ...EN_DIL }
import { hudSvg, kindName, useHudTheme } from '../hooks/hud'
import { mascotFor } from '../hooks/logic'
import { modelAyristir } from '../hooks/model'

const N = Date.UTC(2026, 11, 2, 9, 0, 0)
const H1 = 3_600_000
const iso = (t: number) => new Date(t).toISOString()
const R = iso(N + 80 * H1)

const boss = (extra: Partial<Worker> = {}): Worker => ({ id: 'boss', n: -1, name: 'Patron', role: 'Patron', task: '', color: '#D97757', seat: -1, activity: 'thinking', bubble: '', detail: '', tools: 0, tokensOut: 0, since: N - 5000, joinedAt: N - 999_999, model: 'claude-opus-5-5', ...extra })
const crew = (n: number, extra: (i: number) => Partial<Worker> = () => ({})): Worker[] => [
  boss(),
  ...Array.from({ length: n }, (_, i): Worker => ({ id: `a${i}`, n: i, name: `Ajan ${i + 1}`, role: 'Genel', task: '', color: '#5B8FC7', seat: i, activity: 'writing', bubble: '', detail: '', tools: 3, tokensOut: 0, since: N - 20_000, joinedAt: N - 200_000 + i * 1000, model: 'claude-sonnet-5-5', effort: 'high', ...extra(i) })),
]
const usageOf = (limits: LimitReading[], extra: Partial<Usage> = {}): Usage => ({ ctxPct: 40, ctxWindow: 1_000_000, limits, at: N, ...extra })
const TURN = { active: true, steps: 1, turns: 1, model: 'claude-opus-5-5', effort: 'xhigh' }

// —— 3. kalan her yüzeyde, ekip özeti platform adıyla, bilinmeyen bağlam '—' ——————————————

test('2.1.1: the screen reader text says what is LEFT, as the picture does; the team summary names the platform (Codex), not the model family', () => {
  useHudTheme('dark')
  const ws: Worker[] = [...crew(1), { ...(crew(2)[2] as Worker), id: 'cx', kind: 'external', via: 'gpt', platform: 'codex', model: 'gpt-7-nova' }]
  const hud = hudSvg({ workers: ws, usage: usageOf([{ kind: 'seven_day', pct: 38, resetsAt: R }]), turn: TURN, now: N, motion: true, width: 1100, fill: 760 })
  expect(hud.alt).toMatch(/%62 kaldı/)
  expect(hud.alt).not.toMatch(/%38/)
  expect(hud.alt).toMatch(/Ekip: .*1 Codex/)
  expect(hud.alt).not.toMatch(/\bGPT\b/)
  expect(kindName('gpt')).toBe('Codex')
  // a context not measured yet is not written at all, never a made-up 0 %
  const unknown = hudSvg({ workers: crew(1), usage: { ctxWindow: 0, limits: [], at: N }, turn: TURN, now: N, motion: true, width: 1100, fill: 760 })
  expect(unknown.alt).not.toMatch(/Bağlam|%/)
})

// —— 4. maskot platformdan ———————————————————————————————————————————————

test('2.1.1: another Claude Code session is Clawd on any backend; an unplatformed Gemma reads as Google’s, not HARICI’s', () => {
  for (const model of ['glm-5.3', 'deepseek-v4', 'gpt-6.2-sol', 'claude-opus-5-5']) expect(mascotFor({ id: 'x', kind: 'external', platform: 'claude_dis', model })).toBe('claude')
  expect(mascotFor({ id: 'x', kind: 'external', platform: 'codex', model: 'glm-5.3' })).toBe('gpt')
  expect(mascotFor({ id: 'x', kind: 'external', platform: 'antigravity', model: 'claude-opus-6' })).toBe('agy')
  expect(mascotFor({ id: 'x', kind: 'external', model: 'gemma-4-27b' })).toBe('agy')
  expect(mascotFor({ id: 'x', kind: 'external', model: 'deepseek-v4' })).toBe('harici')
})

// —— 7. döngüler faz kilidine uyar ————————————————————————————————————

test('2.1.1: one second later every looping animation is exactly one second on, nothing jumps', () => {
  useHudTheme('dark')
  const ws: Worker[] = [
    boss(),
    ...crew(6, i =>
      [
        { activity: 'waiting' as const, idleSince: N - 40_000 },
        { activity: 'failed' as const, act: applyLoop(undefined, { id: 'test-kirik', at: N - 500 }, N - 500) },
        { activity: 'idle' as const, idleSince: N - 200_000 },
        { activity: 'running' as const, kind: 'external' as const, platform: 'codex' as const, via: 'gpt' as const, model: 'gpt-7-nova' },
        { activity: 'thinking' as const },
        { activity: 'writing' as const },
      ][i] ?? {},
    ).slice(1),
  ]
  const usage = usageOf([{ kind: 'seven_day', pct: 92, resetsAt: R }], { samples: { seven_day: [[N - H1, 80], [N, 92]] } })
  const draw = (now: number) => hudSvg({ workers: ws, usage, turn: TURN, now, motion: true, width: 1100, fill: 760 }).svg
  // each looping animation, known by its name and length, with its delay
  const loops = (svg: string) => {
    const m = new Map<string, number[]>()
    for (const x of svg.matchAll(/animation:([\w-]+) ([\d.]+)s (-?[\d.]+)s ([^;"}]*infinite)/g)) {
      const key = `${x[1]}|${x[2]}`
      m.set(key, [...(m.get(key) ?? []), Number(x[3])])
    }
    return m
  }
  const a = loops(draw(N))
  const b = loops(draw(N + 1000))
  const wrong: string[] = []
  let checked = 0
  for (const [key, da] of a) {
    const db = b.get(key)
    if (!db || db.length !== da.length) continue
    const dur = Number(key.split('|')[1])
    da.forEach((d1, i) => {
      const want = (((d1 - 1) % dur) + dur) % dur
      const got = (((db[i] as number) % dur) + dur) % dur
      checked++
      if (Math.min(Math.abs(want - got), dur - Math.abs(want - got)) > 0.06) wrong.push(`${key.split('|')[0]} ${dur}s: ${d1} → ${db[i]}`)
    })
  }
  expect(checked).toBeGreaterThanOrEqual(5)
  expect(wrong).toEqual([])
})

// —— 8. İngilizcede Türkçe kalıntı yok (dil.ts'in sözcük listesiyle) ——————————————————

test('2.1.1: in English no word of the Turkish table shows (an empty house, one who waits for approval, a failure, an outside one)', { timeoutMs: 20_000 }, () => {
  const lower = (s: string) => s.toLocaleLowerCase('tr-TR')
  const words = (s: string) => (s.replace(/\{\w+\}/g, ' ').match(/[A-Za-zÇĞİÖŞÜçğıöşüâÂ]+/g) ?? []).map(lower)
  const english = new Set(Object.values(EN).flatMap(words))
  const turkish = new Set<string>()
  for (const [tr, en] of Object.entries(EN)) if (tr !== en) for (const w of words(tr)) if (w.length >= 3 && !english.has(w)) turkish.add(w)
  expect(turkish.has('bekliyor')).toBe(true)
  const idle = boss({ activity: 'idle', since: N - 9 * 60_000 })
  const scenes: Array<[string, Worker[]]> = [
    ['empty house', [idle]],
    ['waiting, failed, outside', [boss(), ...crew(5, i => (i === 0 ? { activity: 'waiting' as const } : i === 1 ? { activity: 'failed' as const } : i === 2 ? { activity: 'running' as const, kind: 'external' as const, platform: 'codex' as const, via: 'gpt' as const, model: 'gpt-7-nova' } : { activity: 'planning' as const })).slice(1)]],
  ]
  setDil('en')
  const wrong = new Set<string>()
  try {
    for (const [name, ws] of scenes) {
      for (const [W, H] of [[1400, 900], [900, 700], [380, 640]] as Array<[number, number]>) {
        const { yazilar, alt } = hudSvg({ workers: ws, usage: usageOf([{ kind: 'seven_day', pct: 38, resetsAt: R }]), turn: { ...TURN, active: false }, now: N, motion: true, width: W, fill: H })
        const said = [...yazilar.map(y => y.s), alt]
        for (const s of said) for (const w of words(s)) if (turkish.has(w)) wrong.add(`${name} ${W}x${H}: "${w}" in "${s}"`)
        expect(alt).toContain('Claude Office')
      }
    }
  } finally {
    setDil('tr')
  }
  expect([...wrong]).toEqual([])
})

// —— 9. model adları: harf+sayı kodları ve sözcük sırası ——————————————————————————————

test('2.1.1: names with a letter-and-number code or a version after the name keep their order', () => {
  const rows: Array<[string, string]> = [
    ['kimi-k2.5', 'Kimi K2.5'],
    ['kimi-k2-instruct', 'Kimi K2 Instruct'],
    ['mistral-large-2', 'Mistral Large 2'],
    ['llama-4-maverick-17b-128e', 'Llama 4 Maverick'],
    ['deepseek-r1', 'DeepSeek R1'],
    ['gpt-6.2-sol', 'GPT-6.2 Sol'],
    ['gemini-4-neon-xhigh', 'Gemini 4 Neon'],
    ['qwen3-max', 'Qwen 3 Max'],
    ['claude-opus-6', 'Claude Opus 6'],
  ]
  for (const [id, shown] of rows) expect(modelAyristir(id).gorunen).toBe(shown)
  expect(modelAyristir('kimi-k2-high').efor).toBe('high')

})

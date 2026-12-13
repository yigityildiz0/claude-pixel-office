// 2.1.1: eleştirmen bulgularının düzeltmeleri (alt sayaç ofisi etkilemez, raf etiketleri kesilmez, kalan
// her yüzeyde, maskot platformdan, tahta başlığı, dar ve kalabalık panel, faz kilidi, İngilizce kalıntı,
// model adı sırası, açık tema kontrastı, bilinmeyen bağlam ve model).
import { expect } from 'claude-code/testing'
import { test } from './zaman'

import type { LimitReading, Usage, Worker } from '../types'
import { applyLoop } from '../hooks/activities'
import { EN as EN_DIL, setDil } from '../hooks/dil'
import { EN as EN_SOZLUK } from '../hooks/dil-sozluk'

const EN: Readonly<Record<string, string>> = { ...EN_SOZLUK, ...EN_DIL }
import { fitLabel, gaugeRack, twoLines } from '../hooks/gauges'
import { hudSvg, kindName, useHudTheme } from '../hooks/hud'
import { enDoluModelSayaci, kalanPct, modelSayaciMi, pilHucreleri, planSekli } from '../hooks/kota'
import { layoutOffice } from '../hooks/layout'
import type { Box } from '../hooks/layout'
import { mascotFor, modelLabel, modelShortLabel } from '../hooks/logic'
import { modelAyristir } from '../hooks/model'
import { beginTexts, boardHead, palette } from '../hooks/props'
import type { DrawCtx, Lim } from '../hooks/props'
import { genelLimitPct, sceneSvg } from '../hooks/scene'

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
const TURN = { active: true, steps: 1, turns: 1, prompt: 'Sample task', model: 'claude-opus-5-5', effort: 'xhigh' }
const STATS = { tools: { Read: 3 }, hired: 3, outTokens: 0, inTokens: 0, cacheRead: 0, sessionStart: N - H1 }

/** Every `<text>` of a drawing: where, how big, what it says. */
function texts(svg: string): Array<{ x: number; y: number; fs: number; s: string; fill: string }> {
  return [...svg.matchAll(/<text x="([-\d.]+)" y="([-\d.]+)"([^>]*)>([^<]*)<\/text>/g)].map(m => ({
    x: Number(m[1]),
    y: Number(m[2]),
    fs: Number(/font-size="([\d.]+)"/.exec(m[3] as string)?.[1] ?? 0),
    s: m[4] as string,
    fill: /fill="([^"]+)"/.exec(m[3] as string)?.[1] ?? '',
  }))
}

// —— 1. alt sayaç (Weekly · Fable) ofisi etkilemez ——————————————————————————————————

test('2.1.1: a per-model counter near full (Fable 95 %) does not mark every desk "running low"; only the windows that bind every model do', () => {
  const fable = [{ kind: 'seven_day', pct: 30, resetsAt: R }, { kind: 'seven_day_fable', pct: 95, resetsAt: R }]
  expect(genelLimitPct({ limits: fable })).toBe(30)
  expect(genelLimitPct({ limits: [{ kind: 'spend_limit', pct: 99 }] })).toBeUndefined()
  expect(genelLimitPct({ limits: [{ kind: 'five_hour', pct: 91 }, { kind: 'seven_day', pct: 40 }] })).toBe(91)
  const ws = crew(3, i => ({ activity: (['writing', 'reading', 'running'] as const)[i] }))
  const quiet = sceneSvg({ workers: ws, usage: usageOf(fable), turn: TURN, stats: STATS, now: N, motion: true, W: 900, H: 640 }).svg
  expect(quiet).not.toContain('>Kota azalıyor<')
  // the control: the week itself at 92 % does mark them
  const low = sceneSvg({ workers: ws, usage: usageOf([{ kind: 'seven_day', pct: 92, resetsAt: R }]), turn: TURN, stats: STATS, now: N, motion: true, W: 900, H: 640 }).svg
  expect(low).toContain('Kota azalıyor')
})

test('2.1.1: the second battery is the fullest per-model counter; a counter that is not a model (oauth apps) never takes it', () => {
  expect(modelSayaciMi('fable')).toBe(true)
  expect(modelSayaciMi('opus')).toBe(true)
  expect(modelSayaciMi('oauth_apps')).toBe(false)
  expect(modelSayaciMi('cowork')).toBe(false)
  const p = planSekli([
    { kind: 'seven_day', pct: 20 },
    { kind: 'seven_day_oauth_apps', pct: 80 },
    { kind: 'seven_day_sonnet', pct: 10 },
    { kind: 'seven_day_fable', pct: 55 },
  ])
  expect(enDoluModelSayaci(p)?.alt).toBe('fable')
  expect(pilHucreleri(p).map(l => l.kind)).toEqual(['seven_day', 'seven_day_fable'])
  // only a non-model counter: the week alone
  expect(pilHucreleri(planSekli([{ kind: 'seven_day', pct: 20 }, { kind: 'seven_day_oauth_apps', pct: 80 }])).map(l => l.kind)).toEqual(['seven_day'])
  // Max: the 5-hour window and the week, a model counter waits
  expect(pilHucreleri(planSekli([{ kind: 'five_hour', pct: 5 }, { kind: 'seven_day', pct: 20 }, { kind: 'seven_day_fable', pct: 90 }])).map(l => l.kind)).toEqual(['five_hour', 'seven_day'])
  expect(kalanPct(38)).toBe(62)
  expect(kalanPct(140)).toBe(0)
  expect(kalanPct(Number.NaN)).toBe(100)
})

// —— 2. raf etiketleri hiçbir yaygın boyutta kesilmez ————————————————————————————————

const lim = (kind: string, pct: number, resetH: number, extra: Partial<Lim> = {}): Lim => ({ kind, pct, resetsAt: N + resetH * H1, ...extra })
const PLANS: Array<{ name: string; cells: Lim[]; ring?: Lim }> = [
  { name: 'ultra+fable', cells: [lim('seven_day', 38, 80, { rate: 0.3 }), lim('seven_day_fable', 61, 80)], ring: lim('seven_day', 38, 80, { rate: 0.3 }) },
  { name: 'max', cells: [lim('five_hour', 64, 1.5, { rate: 40, fullAt: N + 0.8 * H1 }), lim('seven_day', 41, 90)], ring: lim('five_hour', 64, 1.5, { rate: 40, fullAt: N + 0.8 * H1 }) },
  { name: 'limitsiz', cells: [] },
]

test('2.1.1: across a grid of pane sizes (300–1100 × 300–480) no rack label is cut, and each battery still says LEFT', { timeoutMs: 30_000 }, () => {
  const wrong: string[] = []
  for (const lang of ['tr', 'en'] as const) {
    setDil(lang)
    for (let W = 300; W <= 1100; W += 50) {
      for (let H = 300; H <= 480; H += 30) {
        const L = layoutOffice({ workers: crew(6), W, H })
        const box = L.objects.gauges as Box
        const c: DrawCtx = { s: L.s, now: N, motion: true, lite: false, settled: false, theme: 'dark' }
        for (const p of PLANS) {
          beginTexts(L.s)
          const svg = gaugeRack(box, L.gaugeMode, { ctx: { pct: 46, tokens: 460_000, window: 1_000_000, autoAt: 75 }, cells: p.cells, ring: p.ring }, c)
          const ts = texts(svg)
          const at = `${lang} ${W}x${H} ${L.gaugeMode} ${p.name}`
          for (const t of ts) if (t.s.includes('…')) wrong.push(`${at}: "${t.s}"`)
          for (const t of ts) if (t.fs * L.s < 7.49) wrong.push(`${at}: "${t.s}" under 7.5 px`)
          const left = ts.filter(t => /\b(KALAN|LEFT)\b/.test(t.s)).length
          if (left < p.cells.length) wrong.push(`${at}: ${left} of ${p.cells.length} batteries say ${lang === 'en' ? 'LEFT' : 'KALAN'}`)
        }
      }
    }
  }
  setDil('tr')
  expect(wrong).toEqual([])
})

test('2.1.1: a label too wide for its cell goes on two lines before a shorter form, and is cut only when nothing fits', () => {
  expect(twoLines('HAFTALIK KALAN')).toEqual(['HAFTALIK', 'KALAN'])
  expect(twoLines('BAĞLAM DOLULUĞU')).toEqual(['BAĞLAM', 'DOLULUĞU'])
  expect(twoLines('BİTER')).toBeUndefined()
  const room = () => true
  // a roomy cell: one line, whole
  expect(fitLabel(['HAFTA KALAN', ['HAFTA', 'KALAN']], 200, 10, 7.5, room).lines).toEqual(['HAFTA KALAN'])
  // a narrow cell: the same words on two lines
  expect(fitLabel(['HAFTA KALAN', ['HAFTA', 'KALAN']], 34, 10, 7.5, room).lines).toEqual(['HAFTA', 'KALAN'])
  // no height for two lines: the shorter one-line form
  expect(fitLabel(['HAFTA KALAN', ['HAFTA', 'KALAN'], 'H KALAN'], 40, 10, 7.5, n => n === 1).lines).toEqual(['H KALAN'])
  // nothing fits: the last one-line form, cut (never in a laid-out office: the grid test above)
  const cut = fitLabel(['HAFTA KALAN'], 10, 10, 7.5, room)
  expect(cut.whole).toBe(false)
})

test('2.1.1: the boss column of a wide office holds the cabinet only where its cells are wide enough; else the rack is a band on the wall', () => {
  for (const [W, H] of [[1000, 400], [700, 340], [600, 300], [1920, 320], [2560, 1440]] as Array<[number, number]>) {
    const L = layoutOffice({ workers: crew(6), W, H })
    if (L.gaugeMode === 'cabinet') expect((L.objects.gauges as Box).w * L.s).toBeGreaterThanOrEqual(4 * 58)
  }
})

// —— 3. kalan her yüzeyde, ekip özeti platform adıyla, bilinmeyen bağlam '—' ——————————————

test('2.1.1: the screen reader text says what is LEFT, as the picture does; the team summary names the platform (Codex), not the model family', () => {
  useHudTheme('dark')
  const ws: Worker[] = [...crew(1), { ...(crew(2)[2] as Worker), id: 'cx', kind: 'external', via: 'gpt', platform: 'codex', model: 'gpt-7-nova' }]
  const hud = hudSvg({ workers: ws, feed: [], usage: usageOf([{ kind: 'seven_day', pct: 38, resetsAt: R }]), turn: TURN, stats: STATS, now: N, motion: true, width: 1100, fill: 760 })
  expect(hud.alt).toMatch(/Haftalık %62 kalan/)
  expect(hud.alt).not.toMatch(/Haftalık %38/)
  expect(hud.alt).toMatch(/Ekip: .*1 Codex/)
  expect(hud.alt).not.toMatch(/\bGPT\b/)
  expect(kindName('gpt')).toBe('Codex')
  // a context not measured yet is '—', not a made-up 0 %
  const unknown = hudSvg({ workers: crew(1), feed: [], usage: { ctxWindow: 0, limits: [], at: N }, turn: TURN, stats: STATS, now: N, motion: true, width: 1100, fill: 760 })
  expect(unknown.alt).toMatch(/Bağlam —\./)
  const L = layoutOffice({ workers: crew(1), W: 1100, H: 760 })
  beginTexts(L.s)
  const rack = gaugeRack(L.objects.gauges as Box, L.gaugeMode, { ctx: { pct: undefined }, cells: [] }, { s: L.s, now: N, motion: true, lite: false, settled: false, theme: 'dark' })
  expect(rack).not.toContain('>%0<')
  expect(rack).toMatch(/>—</)
})

// —— 4. maskot platformdan ———————————————————————————————————————————————

test('2.1.1: another Claude Code session is the orange worker on any backend; an unplatformed Gemma reads as Google’s', () => {
  for (const model of ['glm-5.3', 'deepseek-v4', 'gpt-6.2-sol', 'claude-opus-5-5']) expect(mascotFor({ id: 'x', kind: 'external', platform: 'claude_dis', model })).toBe('claude')
  expect(mascotFor({ id: 'x', kind: 'external', platform: 'codex', model: 'glm-5.3' })).toBe('gpt')
  expect(mascotFor({ id: 'x', kind: 'external', platform: 'antigravity', model: 'claude-opus-6' })).toBe('agy')
  expect(mascotFor({ id: 'x', kind: 'external', model: 'gemma-4-27b' })).toBe('agy')
  expect(mascotFor({ id: 'x', kind: 'external', model: 'deepseek-v4' })).toBe('claude')
})

// —— 5. tahta başlığı kesik sözcük olmaz ——————————————————————————————————————

test('2.1.1: the whiteboard title is whole, smaller, short or cut with "…", never a bare slice ("ÇALI", "DÜŞÜ")', () => {
  for (let w = 6; w <= 120; w += 2) {
    for (const [title, short] of [['ÇALIŞIYOR', 'İŞTE'], ['DÜŞÜNÜYOR', 'DÜŞÜNCE'], ['ARAŞTIRMAYI KURGULUYOR', 'ARAŞTIRMA'], ['GÖREV PANOSU', 'GÖREV']]) {
      const h = boardHead(title as string, short, w, w * 0.7, 12, 7.5)
      const ok = h.text === title || h.text === short || h.text.endsWith('…')
      if (!ok) throw new Error(`${w}: ${title} → "${h.text}"`)
      expect(h.fs).toBeGreaterThanOrEqual(7.5)
    }
  }
  // the 900 × 640 pane that showed 'ÇALI'
  const svg = sceneSvg({ workers: crew(1), usage: usageOf([{ kind: 'seven_day', pct: 30, resetsAt: R }], { ctxPct: 99 }), turn: TURN, stats: STATS, now: N, motion: true, W: 900, H: 640 }).svg
  expect(svg).not.toMatch(/>(ÇALI|DÜŞÜ)</)
})

// —— 6. dar ve kalabalık panel ——————————————————————————————————————————————

const MIXED = (): Worker[] => {
  const ws = crew(11, i => (i % 3 === 0 ? { activity: 'waiting' as const } : i % 3 === 1 ? { activity: 'failed' as const } : { activity: 'reading' as const }))
  ;(ws[1] as Worker).model = 'claude-opus-6'
  ;(ws[2] as Worker).model = 'gpt-7-nova'
  return ws
}

test('2.1.1: a narrow crowded pane: every desk card names its model (short), bubbles stay inside their own desk cell, the door count is there', () => {
  for (const [W, H] of [[300, 520], [380, 420], [260, 300], [340, 380]] as Array<[number, number]>) {
    const ws = MIXED()
    const L = layoutOffice({ workers: ws, W, H, now: N })
    const svg = sceneSvg({ workers: ws, usage: usageOf([{ kind: 'seven_day', pct: 30, resetsAt: R }]), turn: TURN, stats: STATS, now: N, motion: true, W, H }).svg
    // the whole card may drop its model line in a very crowded pane: the tooltip always names it
    expect(svg).toMatch(/Opus 6/)
    expect(svg).toMatch(/GPT-7/)
    // a 'say' bubble (warn or plain): within the desk cell it stands over
    const rects = [...svg.matchAll(/<rect x="([-\d.]+)" y="([-\d.]+)" width="([\d.]+)" height="([\d.]+)" rx="[\d.]+" fill="(#FEF3C7|#EDE6D8)" stroke="#2A2522"/g)].map(m => ({ x: Number(m[1]), y: Number(m[2]), w: Number(m[3]) }))
    for (const b of rects.filter(r => r.y >= L.zones.floor.y - 1)) {
      const home = L.cells.find(c => b.y >= c.box.y - 1 && b.y <= c.box.y + c.box.h && b.x >= c.box.x - 0.6 && b.x + b.w <= c.box.x + c.box.w + 0.6)
      if (!home) throw new Error(`${W}x${H}: a bubble at ${b.x},${b.y} (w ${b.w}) leaves its desk cell`)
    }
    // the door says how many are inside, readable
    expect(svg).toMatch(/>\d+(\/\d+)?</)
  }
})

test('2.1.1: a full office (workers wait outside) offers no empty desk; its spare cells are plants', () => {
  const L = layoutOffice({ workers: crew(40), W: 1400, H: 900, now: N })
  expect(L.hidden).toBeGreaterThan(0)
  expect(L.cells.some(c => c.kind === 'free')).toBe(false)
  const few = layoutOffice({ workers: crew(5), W: 1400, H: 900, now: N })
  expect(few.cells.some(c => c.kind === 'plants')).toBe(false)
})

test('2.1.1: a tall narrow pane stands its rows right under the boss’s room, the spare floor at the foot, the door under the last row', () => {
  const L = layoutOffice({ workers: crew(6), W: 320, H: 1600, now: N })
  const top = Math.min(...L.cells.map(c => c.box.y))
  const bottom = Math.max(...L.cells.map(c => c.box.y + c.box.h))
  expect(top - L.zones.floor.y).toBeLessThan(12)
  expect(L.door[1]).toBeLessThan(bottom + 20)
  expect(L.SH - 40 - bottom).toBeGreaterThan(40)
})

// —— 7. yorgunluk animasyonları faz kilidine uyar ————————————————————————————————————

test('2.1.1: one second later every looping animation (the yawn and the sweat of tired desks too) is exactly one second on, nothing jumps', () => {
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
  const draw = (now: number) => hudSvg({ workers: ws, feed: [], usage, turn: TURN, stats: STATS, now, motion: true, width: 1100, fill: 760, lastFrameAt: now - 1000 }).svg
  // each looping animation, known by its element and what follows it (its place), with its delay
  const loops = (svg: string) => {
    const m = new Map<string, number[]>()
    for (const x of svg.matchAll(/animation:([\w-]+) ([\d.]+)s (-?[\d.]+)s ([^;"]*infinite)(?=([^]{0,90}))/g)) {
      const key = `${x[1]}|${x[2]}|${x[5]}`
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
  expect(checked).toBeGreaterThan(20)
  expect(a.has([...a.keys()].find(k => k.startsWith('chyawn|')) ?? 'none')).toBe(true)
  expect(wrong).toEqual([])
})

// —— 8. İngilizcede Türkçe kalıntı yok (dil.ts'in sözcük listesiyle) ——————————————————

test('2.1.1: in English no word of the Turkish table shows (an empty feed, the office cat, a desk waiting for approval, the sign)', { timeoutMs: 20_000 }, () => {
  const lower = (s: string) => s.toLocaleLowerCase('tr-TR')
  const words = (s: string) => (s.replace(/\{\w+\}/g, ' ').match(/[A-Za-zÇĞİÖŞÜçğıöşüâÂ]+/g) ?? []).map(lower)
  const english = new Set(Object.values(EN).flatMap(words))
  const turkish = new Set<string>()
  for (const [tr, en] of Object.entries(EN)) if (tr !== en) for (const w of words(tr)) if (w.length >= 3 && !english.has(w)) turkish.add(w)
  expect(turkish.has('sessiz')).toBe(true)
  expect(turkish.has('kedisi')).toBe(true)
  const idle = boss({ activity: 'idle', since: N - 9 * 60_000 })
  const scenes: Array<[string, Worker[]]> = [
    ['empty office, empty feed, the cat', [idle]],
    ['waiting, failed, outside', [boss(), ...crew(5, i => (i === 0 ? { activity: 'waiting' as const } : i === 1 ? { activity: 'failed' as const } : i === 2 ? { activity: 'running' as const, kind: 'external' as const, platform: 'codex' as const, via: 'gpt' as const, model: 'gpt-7-nova' } : { activity: 'planning' as const })).slice(1)]],
  ]
  setDil('en')
  const wrong = new Set<string>()
  try {
    for (const [name, ws] of scenes) {
      for (const [W, H] of [[1400, 900], [900, 700], [380, 640]] as Array<[number, number]>) {
        const svg = sceneSvg({ workers: ws, usage: usageOf([{ kind: 'seven_day', pct: 38, resetsAt: R }]), turn: { ...TURN, active: false }, stats: STATS, now: N, motion: true, W, H, feed: [], daily: { day: '2026-12-02', usd: 3, sessions: 1, at: N } }).svg
        const said = [...svg.matchAll(/<text[^>]*>([^<]*)<\/text>|<title>([^<]*)<\/title>|<tspan[^>]*>([^<]*)<\/tspan>/g)].map(m => m[1] ?? m[2] ?? m[3] ?? '')
        for (const s of said) for (const w of words(s)) if (turkish.has(w)) wrong.add(`${name} ${W}x${H}: "${w}" in "${s}"`)
        // the sign says the panel's own name
        expect(svg).toContain('>Pixel Office<')
      }
    }
  } finally {
    setDil('tr')
  }
  expect([...wrong]).toEqual([])
})

// —— 9. model adları: harf+sayı kodları ve sözcük sırası ——————————————————————————————

test('2.1.1: names with a letter-and-number code or a version after the name keep their order; the short card name', () => {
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
  expect(modelShortLabel('claude-opus-6')).toBe('Opus 6')
  expect(modelShortLabel('gpt-7-nova')).toBe('GPT-7')
  expect(modelShortLabel('gemini-5-zircon-high')).toBe('Gemini 5')
  expect(modelShortLabel(undefined)).toBeUndefined()
})

// —— 10. açık temada "Sıradaki" okunur ———————————————————————————————————————

/** WCAG contrast of two #RRGGBB colours. */
function contrast(a: string, b: string): number {
  const lum = (h: string) => {
    const [r, g, bl] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)) as [number, number, number]
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl
  }
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p) as [number, number]
  return (x + 0.05) / (y + 0.05)
}

test('2.1.1: the "next one here" card reads on the light floor (contrast at least 4.5 : 1)', () => {
  for (const lang of ['tr', 'en'] as const) {
    setDil(lang)
    const svg = sceneSvg({ workers: crew(1), usage: usageOf([{ kind: 'seven_day', pct: 30, resetsAt: R }]), turn: TURN, stats: STATS, now: N, motion: true, W: 900, H: 640, theme: 'light' }).svg
    const next = texts(svg).find(t => /^(Sıradaki|Next)/.test(t.s))
    expect(next).toBeDefined()
    expect(contrast(next?.fill ?? '#FFFFFF', palette('light').floor)).toBeGreaterThanOrEqual(4.5)
  }
  setDil('tr')
})

// 3.1: bildirilen hatalar (sıçrama, kapı, taşma, boş kenar, etiketsiz sayı), modelden bağımsız tanıma ve masalar.
import { expect } from 'claude-code/testing'
import type { Usage, Worker } from '../types'
import { hudSvg } from '../hooks/hud'
import { adOf, modelOf, sadeAdlar } from '../hooks/kisi'
import { mascotFor, titleFor } from '../hooks/logic'
import { ISLER, MASA_MS, gorevIsi, isOf, masaIlerlet } from '../hooks/masa'
import { OZEL_AD } from '../hooks/maskotlar'
import { test } from './zaman'

const N = Date.UTC(2026, 11, 22, 11, 24, 0)
const GUN = 86_400_000
const kur = (o: Partial<Worker>): Worker => ({
  id: 'x', n: 0, name: 'Yazılımcı', role: 'general-purpose', task: '', color: '#6A9BCC', seat: 0, activity: 'writing', bubble: '', detail: '', tools: 3, tokensOut: 0,
  since: N - 120_000, joinedAt: N - 540_000, model: 'claude-opus-5-6', ...o,
})
const patron = (o: Partial<Worker> = {}): Worker => kur({ id: 'boss', n: -1, name: 'Patron', role: 'Patron', activity: 'thinking', ...o })
const kullanim = (kalan: number | null, gecen = 0.45, o: Partial<Usage> = {}): Usage =>
  ({
    ctxPct: 46, ctxTokens: 460_000, ctxWindow: 1_000_000, usd: 1, at: N, history: [],
    limits: kalan === null ? [] : [{ kind: 'seven_day', pct: 100 - kalan, resetsAt: new Date(N + (1 - gecen) * 7 * GUN).toISOString() }],
    ...o,
  }) as unknown as Usage
const turn = { active: true, startedAt: N, steps: 1, turns: 1, plan: { done: 3, total: 7 } }
const ciz = (workers: Worker[], W: number, H: number, o: Partial<Parameters<typeof hudSvg>[0]> = {}) =>
  hudSvg({ workers, usage: kullanim(60), turn, now: N, motion: false, width: W, fill: H, ...o })

// ——— B ————————————————————————————————————————————————————————

test('B: yarının uydurma kimlikleri: doğru sağlayıcı ve okunur ad; tanınmayan sağlayıcı Diğer karakterini alır', () => {
  const dis = (model: string): Worker => kur({ kind: 'external', model })
  const beklenen: Array<[string, string, string]> = [
    ['claude-saga-7-2', 'claude', 'Saga 7.2'],
    ['claude-opus-6-1-20270301', 'claude', 'Opus 6.1'],
    ['gpt-7.4-lyra', 'gpt', 'GPT-7.4 Lyra'],
    ['gpt-8-nova-high', 'gpt', 'GPT-8 Nova'],
    ['gemini-6-xenon', 'agy', 'Gemini 6 Xenon'],
    ['gemini-7.5-krypton-flash', 'agy', 'Gemini 7.5 Krypton Flash'],
    ['glm-7.1', 'harici', 'GLM-7.1'],
    ['zephyr-orbit-3-2', 'diger', 'Zephyr Orbit 3.2'],
  ]
  for (const [id, tur, ad] of beklenen) {
    expect(mascotFor(dis(id)), id).toBe(tur as never)
    expect(modelOf(dis(id)), id).toBe(ad)
  }
  // bugünküler
  expect(['claude-opus-5-6', 'claude-sonnet-5-6', 'claude-haiku-5-5'].map(m => modelOf(kur({ model: m })))).toEqual(['Opus 5.6', 'Sonnet 5.6', 'Haiku 5.5'])
  // bilinmeyen sağlayıcı da çizilir
  expect(ciz([patron(), dis('zephyr-orbit-3-2')], 520, 560).svg).toContain('id="robot-')
})

test('B: dış ajanın adı sağlayıcısıdır; numara yalnız aynı adda birden çok kişi varken yazılır', () => {
  const d = (o: Partial<Worker>) => titleFor({ kind: 'external', task: 'Kodu incele', activity: 'running', ...o })
  expect([d({ via: 'gpt' }), d({ via: 'agy' }), d({ via: 'harici' }), d({ platform: 'claude_dis' }), d({ model: 'gemini-4-argon' }), d({ model: 'zephyr-3' })]).toEqual(['Codex', 'Antigravity', OZEL_AD.kisa, 'Claude', 'Gemini', 'Dış Uzman'])
  const iki = [kur({ id: 'a', name: 'Codex', title: 'Codex' }), kur({ id: 'b', name: 'Codex 2', title: 'Codex' })]
  expect(sadeAdlar(iki).map(adOf)).toEqual(['Codex', 'Codex 2'])
  expect(sadeAdlar(iki.slice(1)).map(adOf)).toEqual(['Codex'])
})

// ——— D ————————————————————————————————————————————————————————

test('D: on altı işin on altı ayrı masası var; her iş bir araç çağrısından ya da görev adından gelir', () => {
  expect(ISLER.length).toBeGreaterThanOrEqual(12)
  const resim = new Set(ISLER.map(is => ciz([patron(), kur({ id: 'a', duty: 'builder', masa: { is, at: 0 } })], 700, 560).svg))
  expect(resim.size).toBe(ISLER.length)
  const s = (activity: Worker['activity'], label = '', o: Partial<Worker> = {}) => isOf({ activity, screen: { kind: 'tool', label, at: 0 }, ...o } as Worker)
  expect([s('writing', 'a.ts'), s('writing', 'a.md'), s('writing', 'a.css'), s('writing', 'a.png'), s('writing', 'a.wav'), s('writing', 'a.mp4'), s('writing', 'a.csv')]).toEqual(['kod', 'yazi', 'tasarim', 'gorsel', 'ses', 'video', 'veri'])
  expect([s('reading', 'a.ts'), s('reading', '', { tool: 'Grep' }), s('reading', 'a.ts', { duty: 'critic' }), s('running', 'npm test'), s('running', 'git status'), s('web'), s('planning'), s('delegating'), s('messaging'), s('thinking')]).toEqual([
    'okuma', 'arama', 'inceleme', 'test', 'komut', 'web', 'plan', 'ise-alma', 'mesaj', undefined,
  ])
  expect(['Testleri koş', 'Arayüz tasarımı', 'Kod incelemesi', 'Web araştırması', 'Yol haritası planı', 'Rapor yazımı', 'Seslendirme', 'Video kurgusu'].map(gorevIsi)).toEqual(['test', 'tasarim', 'inceleme', 'web', 'plan', 'yazi', 'ses', 'video'])
})

test('D: masa titremez: yeni iş 8 sn sürerse ya da ikinci çağrıda gelirse değişir', () => {
  const w = kur({ duty: 'builder', activity: 'writing', screen: { kind: 'file-write', label: 'a.ts', at: 0 }, tools: 1, masa: { is: 'kod', at: 0 } })
  const oku = { ...w, activity: 'reading' as const, tools: 2 }
  const m1 = masaIlerlet(oku, 1000)
  expect([m1.is, m1.sonraki]).toEqual(['kod', 'okuma'])
  // hemen geri dönerse hiç değişmez
  expect(masaIlerlet({ ...w, tools: 3, masa: m1 }, 2000)).toEqual({ is: 'kod', at: 0 })
  expect(masaIlerlet({ ...oku, masa: m1 }, 1000 + MASA_MS - 1).is).toBe('kod')
  expect(masaIlerlet({ ...oku, masa: m1 }, 1000 + MASA_MS).is).toBe('okuma')
  expect(masaIlerlet({ ...oku, tools: 3, masa: m1 }, 1500).is).toBe('okuma')
  // düşünme masayı bozmaz; aynı durum aynı nesnedir
  const d = { ...w, activity: 'thinking' as const }
  expect(masaIlerlet(d, 9000)).toBe(d.masa as never)
})

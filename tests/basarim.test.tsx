// 3.1 H: boşta az iş, panel kapalıyken çizim 0, kalabalıkta kare hızlı, modele çağrı yok.
import type { EngineInterface } from 'claude-code'
import { atom, update } from 'claude-code'
import { type TestBody, expect, mock } from 'claude-code/testing'
import type { Usage, Worker } from '../types'
import { type Snap, kareSayisi, paint, present } from '../hooks/cizim'
import { DURUM } from '../hooks/durum'
import { hamSahne, hudSvg, useHudTheme } from '../hooks/hud'
import { type OdaBellek, ilerlet } from '../hooks/oda-yol'
import { DILIM_MS } from '../hooks/olay'
import { test } from './zaman'

const workersA = atom({ plugin: 'piksel-ofis', key: 'workers' } as const, DURUM.workers.ilk, DURUM.workers.sekil)
const N = Date.UTC(2026, 11, 22, 11, 24, 0)
const ISLER = ['writing', 'reading', 'running', 'web', 'thinking', 'delegating', 'waiting', 'failed', 'done', 'compacting', 'idle'] as const
const ekip = (n: number, now: number): Worker[] =>
  Array.from({ length: n + 1 }, (_, i) => ({
    id: i === 0 ? 'boss' : `a${i}`, n: i - 1, name: i === 0 ? 'Patron' : `Yazılımcı ${i}`, role: '', task: '', color: '#6A9BCC', seat: 0, bubble: '', detail: '', tools: 3, tokensOut: 0,
    activity: ISLER[i % ISLER.length] as Worker['activity'], since: now - 90_000, joinedAt: now - 540_000, model: ['claude-opus-5-6', 'claude-haiku-5-5', 'gpt-6.1-sol', 'gemini-4-pro', 'glm-6'][i % 5] as string,
    ...(i % 5 > 1 ? { kind: 'external' as const } : {}),
    ...(ISLER[i % ISLER.length] === 'waiting' ? { wait: { kind: 'izin' as const, tool: 'Bash', at: now - 60_000 } } : {}),
    ...(ISLER[i % ISLER.length] === 'done' ? { endedAt: now - 20_000 } : {}),
  })) as Worker[]
/** Panelin bir karesi, baştan sona: durum → sahne → yerler → resim. */
const kare = (n: number, now: number, W: number, H: number, once?: OdaBellek) => {
  const workers = ekip(n, now)
  const usage = { ctxPct: 46, limits: [{ kind: 'seven_day', pct: 88, resetsAt: new Date(now + 3 * 864e5).toISOString() }], samples: {} } as unknown as Usage
  const g = { workers, usage, turn: { active: true, steps: 1, turns: 1, plan: { done: 3, total: 7 } }, now, motion: true, width: W, fill: H }
  const ham = hamSahne(g)
  const { gelenler, ...oda } = ham
  const bellek = ilerlet(once, oda, gelenler, now)

  return { bellek, svg: hudSvg({ ...g, bellek }, ham).svg }
}

test('K11: 20 ajanın karesi en çok 8 ms, 100 ajanın karesi en çok 25 ms; 150 ajan bile motorun boy sınırında', { timeoutMs: 60_000 }, () => {
  useHudTheme('dark')
  for (const [n, sinir] of [[20, 8], [100, 25]] as const) {
    let b: OdaBellek | undefined
    // günün ışığı da değişir: her ölçüm başka bir andır
    for (let i = 0; i < 30; i++) b = kare(n, N + i * DILIM_MS, 1100, 760, b).bellek
    // makinede o sırada başka iş de döner ve süreyi yalnız uzatır: beş turun en iyisinin ortancası karenin kendi bedelidir
    const turlar = Array.from({ length: 5 }, () => {
      const sure = Array.from({ length: 40 }, (_, i) => {
        const a = performance.now()
        b = kare(n, N + (30 + i) * DILIM_MS, 1100, 760, b).bellek

        return performance.now() - a
      })

      return sure.sort((a, c) => a - c)[20] as number
    })
    expect(Math.min(...turlar), `${n} ajan, tur ortancaları ${turlar.map(x => x.toFixed(1)).join(' ')} ms`).toBeLessThanOrEqual(sinir)
  }
  let en = 0
  for (const n of [30, 40, 120, 150]) for (let i = 0; i < 6; i++) for (const [W, H] of [[320, 560], [760, 560], [1520, 936], [1880, 1100]] as const) en = Math.max(en, kare(n, N + i * DILIM_MS, W, H).svg.length)
  expect(en).toBeLessThan(131_072)
})

type On = Parameters<TestBody>[1]
const PANE = { plugin: 'piksel-ofis', component: 'Pane', surface: 'desktop', requestId: 'piksel-ofis', viewport: { columns: 160, rows: 60 }, props: { title: 'Ofis', isFocused: false, bodyColumns: 120, placement: 'right', scroll: { offset: 0, bodyRows: 50 }, view: {} } } as never
function motor(on: On): Record<string, number> {
  const say: Record<string, number> = { stat: 0, read: 0, list: 0, run: 0, prompt: 0 }
  const s = (k: string): void => void (say[k] = (say[k] ?? 0) + 1)
  const tema = (p: unknown): boolean => /config\.json/.test(String(p))
  on('command.register', () => ({ value: { command: 'ofis' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.surfaces', () => ({ value: ['desktop'] }))
  on('session.id', () => ({ value: 'c1' }))
  on('session.usage', () => ({ value: { startedAt: 0, context: { window: 1_000_000, tokens: 211_000, percent: 21 }, rateLimits: [{ kind: 'seven_day', percentUsed: 55, resetsAt: new Date(N + 3 * 864e5).toISOString() }] } }) as never)
  on('agent.list', () => ({ value: [] as never }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('env.get', (_, e) => ({ value: ({ LOCALAPPDATA: 'C:/u/L', APPDATA: 'C:/u/R', USERPROFILE: 'C:/u' } as Record<string, string>)[e.name] }))
  on('fs.stat', (_, e) => {
    s('stat')
    if (!tema(e.path)) throw new Error('missing')

    return { value: { kind: 'file' as const, size: 30, mtimeMs: 5, isLink: false } }
  })
  on('fs.read', (_, e) => {
    s('read')
    if (!tema(e.path)) throw new Error('missing')

    return { value: '{"userThemeMode":"dark"}' }
  })
  on('fs.list', () => {
    s('list')

    return { value: [] as never }
  })
  on('process.run', () => {
    s('run')

    return { value: { exitCode: 0, stdout: '', stderr: '' } } as never
  })
  on('prompt.submit', () => {
    s('prompt')

    return {} as never
  })
  on('tool.call', () => ({ result: {} }) as never)

  return say
}

// 2.5.3 aynı düzende, aynı yarım saatte: 1282 stat, 340 okuma, 2202 listeleme
test('H: yarım saat boşta: dosya işi 2.5.3 ün yarısından az, açık panel en çok 8 kez yenilenir, modele hiçbir şey gitmez', { timeoutMs: 60_000 }, async ($, on) => {
  const clock = mock.clock(on, { now: N })
  const say = motor(on)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await clock.advance(120_000)
  const ui = await $.ui.mount(PANE)
  const resim = async (): Promise<string> => String((await ui.find({ type: 'Svg' }))?.props.source)
  let son = await resim()
  let yeni = 0
  for (const k of Object.keys(say)) say[k] = 0
  for (let i = 0; i < 30; i++) {
    await clock.advance(60_000)
    const r = await resim()
    if (r !== son) yeni++
    son = r
  }
  expect(say.stat, JSON.stringify(say)).toBeLessThan(1282 / 2)
  expect(say.read).toBeLessThan(340 / 2)
  expect(say.list).toBeLessThan(2202 / 2)
  expect(say.run).toBeLessThanOrEqual(3)
  expect(say.prompt).toBe(0)
  expect(yeni).toBeLessThanOrEqual(8)
  await ui.unmount()
})

test('H: panel kapalıyken çizim 0; yeniden açılınca güncel resim gelir', async () => {
  // ofisin kendi durumu ve saati, bellekte: çizilen kare sayısı bu dosyanın yüklediği modülden okunur
  let an = N
  const durum = new Map<string, { value: unknown; version: number }>()
  const $ = {
    clock: { now: async () => an },
    state: {
      get: async (r: { key: string }) => durum.get(r.key) ?? { value: undefined, version: 0 },
      set: async (r: { key: string }, value: unknown) => {
        durum.set(r.key, { value, version: (durum.get(r.key)?.version ?? 0) + 1 })

        return { isSet: true, version: durum.get(r.key)?.version }
      },
    },
  } as unknown as EngineInterface
  const veri = (i: number) => ({ workers: ekip(1 + (i % 3), N), usage: { ctxPct: 20 + i, limits: [], samples: {} }, turn: { active: true, steps: i, turns: 1 }, costs: {} }) as unknown as Snap
  const BOY = { width: 760, fill: 560, theme: 'dark', motion: true } as const
  const yaz = async (i: number): Promise<void> => {
    await update($, workersA, () => veri(i).workers)
    an += 30_000
    await paint($)
  }
  // hiç açılmadı: iş sürer, çizim yok
  for (let i = 0; i < 5; i++) await yaz(i)
  expect(kareSayisi()).toBe(0)
  // açıldı: çizilir ve değişen iş yeni kare doğurur
  await present($, veri(0), BOY)
  const acik = kareSayisi()
  expect(acik).toBeGreaterThan(0)
  await yaz(1)
  const son = kareSayisi()
  expect(son).toBeGreaterThan(acik)
  // o kareyi isteyen olmadı (panel kapandı): bundan sonra tek çizim yok
  for (let i = 2; i < 40; i++) await yaz(i)
  expect(kareSayisi()).toBe(son)
  // yeniden açıldı: o anki ekiple çizilir ve sürer
  expect((await present($, veri(2), BOY)).svg).toContain('Yazılımcı 2')
  await yaz(1)
  expect(kareSayisi()).toBeGreaterThan(son + 1)
})

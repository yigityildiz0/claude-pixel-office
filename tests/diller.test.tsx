// 3.1: beş dil: her görünen sözün karşılığı var, en uzun dilde de hiçbir yazı taşmaz, seçim kalıcı, ilk dil uygulamanınki.
import { type TestBody, expect, mock } from 'claude-code/testing'
import type { Usage, Worker } from '../types'
import { DILLER, EN, type Lang, dilOf, setLang, t, tx } from '../hooks/dil'
import { EN as SOZLUK } from '../hooks/dil-sozluk'
import { UC_ANAHTAR, ucDil } from '../hooks/dil-uc'
import { hudSvg, useHudTheme } from '../hooks/hud'
import { tercihOf } from '../hooks/tercih'
import { test } from './zaman'

const N = Date.UTC(2026, 11, 22, 11, 24, 0)
const kur = (o: Partial<Worker>): Worker => ({
  id: 'x', n: 0, name: 'Yazılımcı', role: 'general-purpose', task: '', color: '#6A9BCC', seat: 0, activity: 'writing', bubble: '', detail: '', tools: 3, tokensOut: 0,
  since: N - 120_000, joinedAt: N - 540_000, model: 'claude-opus-5-6', ...o,
})
const ADLAR = ['Test Mühendisi', 'Değerlendirici', 'Dedektif', 'Seslendirmen', 'Yazılımcı', 'Planlamacı', 'Dış Uzman', 'Kontrolcü']
const HALLER: Array<Partial<Worker>> = [
  { duty: 'evaluator', activity: 'running' },
  { duty: 'critic', activity: 'thinking' },
  { duty: 'explorer', activity: 'delegating' },
  { duty: 'general', activity: 'idle', stopped: 1, endedAt: N - 9000 },
  { duty: 'builder', activity: 'failed', fault: 'zaman-asimi' },
  { duty: 'planner', activity: 'waiting', wait: { kind: 'plan', at: N - 60_000 } },
  { duty: 'general', activity: 'web', kind: 'external' },
  { duty: 'critic', activity: 'done', endedAt: N - 9000 },
]
const ekip = (n: number): Worker[] => [
  kur({ id: 'boss', n: -1, name: 'Patron', role: 'Patron', activity: 'compacting' }),
  ...Array.from({ length: n }, (_, i) => kur({ id: `a${i}`, n: i, name: ADLAR[i % 8] as string, ...HALLER[i % 8] })),
]
const kullanim = (kalan: number): Usage =>
  ({
    ctxPct: 46, ctxTokens: 460_000, ctxWindow: 1_000_000, usd: 1, at: N, history: [],
    limits: [{ kind: 'seven_day', pct: 100 - kalan, resetsAt: new Date(N + 3.4 * 86_400_000).toISOString() }],
  }) as unknown as Usage

test('G: görünen her sözün Almancası, İspanyolcası ve Fransızcası var; yer tutucular ve sonek ünlemleri korunur', () => {
  const eksik = [...new Set([...Object.values(EN), ...Object.values(SOZLUK)])].filter(v => !UC_ANAHTAR.has(v))
  // dil adları kendi dilinde yazılır, tabloya girmez
  expect(eksik.filter(v => !/Turkish|English|Work it out now/.test(v))).toEqual([])
  for (const en of UC_ANAHTAR)
    for (const d of ['de', 'es', 'fr'] as const) {
      const s = ucDil(en, d) as string
      expect(s.trim().length, `${d} ${en}`).toBeGreaterThan(0)
      expect((s.match(/\{\w+\}/g) ?? []).sort().join(), `${d} ${en}`).toBe((en.match(/\{\w+\}/g) ?? []).sort().join())
      // Fransızcada iki noktanın ve ünlemin önünde boşluk olur, ötekilerde olmaz
      if (d !== 'fr') expect(/ [!?:]/.test(s), `${d} ${s}`).toBe(false)
      else expect(/[^\s][!?](?:$|\s)/.test(s), `fr ${s}`).toBe(false)
    }
  for (const [d, son] of [['tr', 'Çalışıyor'], ['en', 'Working'], ['de', 'Arbeitet'], ['es', 'Trabajando'], ['fr', 'Au travail']] as Array<[Lang, string]>) {
    setLang(d)
    expect(t('Çalışıyor')).toBe(son)
    expect(tx('Ofis', 'Office')).toBe({ tr: 'Ofis', en: 'Office', de: 'Büro', es: 'Oficina', fr: 'Bureau' }[d])
  }
  setLang('tr')
})

test('G + A3: beş dilde, 280-1880 px ve 1-20 ajanda hiçbir yazı taşmaz, binmez, yarım kalmaz', { timeoutMs: 120_000 }, () => {
  useHudTheme('dark')
  const kotu: string[] = []
  let adet = 0
  for (const d of DILLER) {
    setLang(d)
    for (const [W, H] of [[280, 420], [320, 560], [520, 560], [760, 560], [1100, 760], [1880, 1100]] as const)
      for (const n of [1, 4, 10, 20])
        for (const kalan of [60, 12, 0]) {
          const w = ekip(n)
          const h = hudSvg({ workers: w, usage: kullanim(kalan), turn: { active: true, steps: 1, turns: 1, plan: { done: 3, total: 7 } }, now: N, motion: true, width: W, fill: H })
          const ad = `${d} ${W}×${H} ${n} %${kalan}`
          if (h.svg.length >= 131_072) kotu.push(`${ad} uzunluk ${h.svg.length}`)
          h.yazilar.forEach((y, i) => {
            if (y.x < 0 || y.x + y.w > h.width + 0.5 || y.y < 0 || y.y + y.h > h.height) kotu.push(`${ad} taşan: ${y.s}`)
            // kısaltma yalnız dar odadaki uzun kişi adında olur; göstergelerin sözü hep tamdır
            if (/…$/.test(y.s) && W >= 520 && n <= 4) kotu.push(`${ad} yarım: ${y.s}`)
            for (const z of h.yazilar.slice(i + 1)) if (y.x < z.x + z.w && z.x < y.x + y.w && y.y < z.y + z.h && z.y < y.y + y.h) kotu.push(`${ad} binen: ${y.s} / ${z.s}`)
          })
          adet++
        }
  }
  setLang('tr')
  expect(kotu.slice(0, 15), `${kotu.length}`).toEqual([])
  expect(adet).toBe(360)
})

test('G: dil ayarı tanınır: kod, yerel ad ve İngilizce ad; tanınmayan boş döner', () => {
  expect(['tr-TR', 'en_US.UTF-8', 'Deutsch', 'spanish', 'français', 'de', 'Türkçe', 'ja-JP', '', undefined, 'entropy', 'destek'].map(dilOf)).toEqual(['tr', 'en', 'de', 'es', 'fr', 'de', 'tr', undefined, undefined, undefined, undefined, undefined])
  expect(tercihOf({ lang: 'fr' })).toEqual({ lang: 'fr' })
  expect(tercihOf({ lang: 'xx' })).toEqual({})
})

type On = Parameters<TestBody>[1]
const DESK = { plugin: 'piksel-ofis', component: 'Pane', surface: 'desktop', requestId: 'piksel-ofis', viewport: { columns: 160, rows: 60 }, props: { title: 'Ofis', isFocused: true, bodyColumns: 120, placement: 'right', scroll: { offset: 0, bodyRows: 50 } } } as never
function motor(on: On, depo: Map<string, unknown>, dosya?: string, ayar?: string) {
  on('command.register', () => ({ value: { command: 'ofis' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.surfaces', () => ({ value: ['desktop'] }))
  on('session.usage', () => ({ value: { startedAt: 0, context: { window: 1_000_000, tokens: 211_000, percent: 21 }, rateLimits: [] } }) as never)
  on('agent.list', () => ({ value: [] as never }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('store.get', (_, e) => (e.isVersioned ? { value: depo.get(e.key), version: depo.has(e.key) ? 1 : 0 } : { value: depo.get(e.key) }) as never)
  on('store.set', (_, e) => {
    const { key, value } = e as unknown as { key: string; value: unknown }
    depo.set(key, value)

    return { value: { isSet: true, version: 1 } } as never
  })
  on('settings.read', () => ({ value: ayar === undefined ? {} : { language: ayar } }) as never)
  mock.env(on, { APPDATA: 'C:/veri' })
  const oku = (path: string): string => {
    if (dosya === undefined || !path.replace(/\\/g, '/').endsWith('Claude/config.json')) throw new Error('missing')

    return dosya
  }
  on('fs.stat', (_, e) => ({ value: { kind: 'file' as const, size: oku(e.path).length, mtimeMs: 1, isLink: false } }))
  on('fs.read', (_, e) => ({ value: oku(e.path) }))
}
const ofisAdi = async (ui: { find(q: never): Promise<{ props: Record<string, unknown> } | undefined> }): Promise<string> => String((await ui.find({ key: 'tab-ofis' } as never))?.props.label)

for (const [ad, depo, dosya, ayar, beklenen] of [
  ['seçilmemişse uygulamanın dili', {}, '{"locale":"fr-FR"}', undefined, 'Bureau'],
  ['Claude’un dil ayarı uygulamanınkinden önce gelir', {}, '{"locale":"fr-FR"}', 'german', 'Büro'],
  ['kayıtlı seçim hepsinden önce gelir', { tercih: { lang: 'es' } }, '{"locale":"fr-FR"}', 'german', 'Oficina'],
  ['hiçbiri yoksa Türkçe', {}, undefined, undefined, 'Ofis'],
] as const)
  test(`G: ilk dil: ${ad}`, async ($, on) => {
    mock.clock(on)
    const d = new Map<string, unknown>(Object.entries(depo))
    motor(on, d, dosya, ayar)
    await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
    const ui = await $.ui.mount(DESK)
    expect(await ofisAdi(ui as never)).toBe(beklenen)
    // uygulamadan gelen dil kaydedilmez: uygulama değişince o da değişir; elle seçilen kalır
    expect((d.get('tercih') as { lang?: string } | undefined)?.lang).toBe((depo as { tercih?: { lang: string } }).tercih?.lang)
    await ui.press({ key: 'settings' } as never)
    await ui.press({ key: 'lang' } as never)
    expect((d.get('tercih') as { lang?: string }).lang).toBe(DILLER[(DILLER.indexOf(({ Bureau: 'fr', Büro: 'de', Oficina: 'es', Ofis: 'tr' } as const)[beklenen]) + 1) % 5] as string)
    await ui.unmount()
    setLang('tr')
  })

// 4.1 denetimi: bağımsız denetçinin yeniden ürettiği hatalar.
import { expect, mock } from 'claude-code/testing'
import type { EngineInterface } from 'claude-code'
import type { Usage, Worker } from '../types'
import { anlariIsle } from '../hooks/anlar'
import { bul } from '../hooks/defter'
import { gercekVar, gosteriEkibi, gosteriTuru, surenGosteri } from '../hooks/gosteri'
import { hamSahne } from '../hooks/hud'
import { MASA_UST } from '../hooks/oda-esya'
import { UST } from '../hooks/oda-plan'
import { ilerlet } from '../hooks/oda-yol'
import { olcuOf } from '../hooks/panel'
import { bolgeler, yama } from '../hooks/yama'
import { test } from './zaman'

const N = Date.UTC(2026, 11, 22, 11, 24, 0)
const boss = { id: 'boss', n: -1, name: 'Patron', role: 'Patron', task: '', color: '#D97757', seat: -1, activity: 'idle', bubble: '', detail: '', tools: 0, tokensOut: 0, since: N - 5000, joinedAt: N - 900_000 } as Worker
const usage = { ctxPct: 30, limits: [{ kind: 'seven_day', pct: 40, resetsAt: new Date(N + 3 * 864e5).toISOString() }] } as unknown as Usage

/** Belli boydaki panelde gösteri ekibiyle dolu oda. */
function oda(sutun: number, satir: number, n: number, motion = true) {
  const o = olcuOf(sutun, satir, 1)
  const now = N + 40_000
  const g = { n, bas: N }
  const i = { workers: gosteriEkibi(g, boss, now), usage, turn: gosteriTuru(g, now), now, motion, width: o.sahneEn, fill: o.sahneBoy }
  const { gelenler, ...ham } = hamSahne(i)
  const bellek = ilerlet(undefined, ham, gelenler, now, false)

  return { i: { ...i, bellek }, bellek }
}

test('D41-1: panel kapalıyken gelip biten gerçek ajandan sonra gösteri geri dönmez', async ($, on) => {
  const clock = mock.clock(on, { now: N })
  let dogan = 0
  on('command.register', () => ({ value: { command: 'ofis' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.surfaces', () => ({ value: ['desktop'] }))
  on('session.id', () => ({ value: 'c1' }))
  on('session.usage', () => ({ value: { startedAt: 0, context: { window: 1_000_000, tokens: 1000, percent: 1 }, rateLimits: [] } }))
  on('agent.list', () => ({ value: [] as never }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('env.get', () => ({ value: undefined }) as never)
  on('fs.stat', () => { throw new Error('missing') })
  on('fs.read', () => { throw new Error('missing') })
  on('fs.list', () => ({ value: [] as never }))
  on('fs.write', () => ({ value: undefined }))
  on('process.run', () => ({ value: { exitCode: 0, stdout: '', stderr: '' } }) as never)
  on('agent.spawn', () => ({ model: 'claude-opus-5-6', agentId: `a${++dogan}` }))
  on('classic.SubagentStop', () => ({}))
  type Kos = { session: { start: (e: unknown) => Promise<unknown> }; command: { run: (e: unknown) => Promise<unknown> }; agent: { spawn: (e: unknown) => Promise<unknown> }; classic: { SubagentStop: (e: unknown) => Promise<unknown> } }
  const k = $ as unknown as Kos
  const bekle = async (ms: number) => { for (let t = 0; t < ms; t += 1000) await clock.advance(1000) }
  await k.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await bekle(3000)
  await k.command.run({ command: 'ofis', args: 'demo 6' })
  await bekle(30_000)
  await k.agent.spawn({ prompt: 'x', description: 'Logları tara', subagentType: 'Explore' })
  await bekle(5000)
  await k.classic.SubagentStop({ stop_hook_active: false, agent_id: 'a1', agent_transcript_path: '', agent_type: 'Explore', last_assistant_message: 'bitti' })
  await bekle(5000)
  const ui = await $.ui.mount({ plugin: 'piksel-ofis', component: 'Pane', surface: 'desktop', requestId: 'piksel-ofis', viewport: { columns: 160, rows: 60 }, props: { title: 'Ofis', isFocused: false, bodyColumns: 120, placement: 'right', scroll: { offset: 0, bodyRows: 50 }, view: {} } } as never)
  await bekle(5000)
  expect(JSON.stringify(await ui.findAll({ type: 'Button' }))).not.toMatch(/gosteri-dur/)
  await ui.unmount()
})

test('D41-2: kutlama sürerken biri seni beklemeye başlarsa kutlama kalkar, sonra da dönmez', () => {
  const tur = { active: true, startedAt: N, steps: 1, turns: 1 } as never
  const hak = (pct: number, son: number): Usage => ({ limits: [{ kind: 'seven_day', pct, resetsAt: new Date(son).toISOString() }] }) as unknown as Usage
  const calisan = { ...boss, activity: 'thinking' } as Worker
  let b = anlariIsle(undefined, { workers: [calisan], usage: hak(60, N + 1e6), turn: tur }, 1, N)
  b = anlariIsle(b, { workers: [calisan], usage: hak(1, N + 9e8), turn: tur }, 1, N + 1000)
  expect(b.suren.map(a => a.ad)).toEqual(['koli'])
  const bekleyen = { ...boss, activity: 'waiting', wait: { kind: 'izin', tool: 'Bash', at: N + 2000 } } as Worker
  b = anlariIsle(b, { workers: [bekleyen], usage: hak(1, N + 9e8), turn: tur }, 1, N + 2000)
  expect(b.suren).toEqual([])
  b = anlariIsle(b, { workers: [calisan], usage: hak(1, N + 9e8), turn: tur }, 1, N + 3000)
  expect(b.suren).toEqual([])
})

test('D41-3: aynı anda bulunan iki sürprizin ikisi de depoya yazılır', async () => {
  const durum = new Map<string, { value: unknown; version: number }>()
  let depo: unknown
  const $ = {
    state: {
      get: async (r: { key: string }) => durum.get(r.key) ?? { value: undefined, version: 0 },
      // motorunki gibi: sürüm tutmuyorsa yazmaz, `update` yeniden dener
      set: async (r: { key: string }, value: unknown, o?: { ifVersion?: number }) => {
        const surum = durum.get(r.key)?.version ?? 0
        if (o?.ifVersion !== undefined && o.ifVersion !== surum) return { isSet: false, version: surum }
        durum.set(r.key, { value, version: surum + 1 })

        return { isSet: true, version: surum + 1 }
      },
    },
    // depo okuması zaman alır: iki yazan da eski hâli görebilir
    store: { get: async () => { const v = depo; for (let i = 0; i < 100; i++) await null; return v }, set: async (_: string, v: unknown) => { depo = v } },
  } as unknown as EngineInterface
  await Promise.all([bul($, 'ozelgun', 0), bul($, 'ufo', 0)])
  expect([...(depo as string[])].sort()).toEqual(['ozelgun', 'ufo'])
})

test('D41-4: hareket kapalıyken dokunma resminde hiçbir şey kıpırdamaz', () => {
  const { i, bellek } = oda(72, 30, 6, false)
  const kipirdayan = new Set<string>()
  for (const z of bolgeler(bellek, i, false).flat()) for (let n = 1; n <= 8; n++) for (const tur of z.kisi === undefined ? (['esya'] as const) : (['soz', 'kirbac'] as const)) {
    const y = yama(i, bellek, z, { hedef: z.hedef, tur, no: n % 3 === 0 ? z.adet - 1 : n % z.adet, at: i.now - 100, n }, i.now, n === 1)
    // `gor` ve `giz` yalnız gösterip gizler; duraklatılmış döngü de durur
    for (const m of y.svg.matchAll(/animation:([\w-]+) [^;"}]*/g)) if (m[1] !== 'gor' && m[1] !== 'giz' && !m[0].includes('paused')) kipirdayan.add(`${z.kisi === undefined ? z.hedef : 'kisi'} ${tur} ${m[1]}`)
  }
  expect([...kipirdayan]).toEqual([])
})

test('D41-5: her dokunma alanının hedefi ayrıdır; aynı hizadaki iki saksıdan dokunulan karşılık verir', () => {
  for (const [sutun, satir, n] of [[34, 50, 12], [34, 80, 30], [40, 30, 60], [40, 80, 0], [45, 18, 60]] as const) {
    const { i, bellek } = oda(sutun, satir, n)
    const l = bolgeler(bellek, i, false).flat()
    expect([sutun, satir, n, l.length - new Set(l.map(z => z.hedef)).size]).toEqual([sutun, satir, n, 0])
    for (const z of l.filter(z => z.kisi === undefined)) {
      const y = yama(i, bellek, z, { hedef: z.hedef, tur: 'esya', no: 0, at: i.now - 100, n: 1 }, i.now)
      // karşılık dokunulan yerde durur: resim alana değer ya da balon payı kadar yakınındadır
      const bosluk = Math.max(0, z.y - (y.y + y.h), y.y - (z.y + z.h))
      expect([z.hedef, bosluk <= 40]).toEqual([z.hedef, true])
    }
  }
})

test('D41-6: kişinin dokunma alanı başını da kapsar (üstteki eşya alanı kişiyi aşağı itmez)', () => {
  for (const [sutun, satir, n] of [[80, 30, 3], [80, 40, 3], [70, 50, 5], [90, 30, 1], [100, 50, 3], [100, 30, 5]] as const) {
    const { i, bellek } = oda(sutun, satir, n)
    const L = bellek.plan
    const l = bolgeler(bellek, i, false).flat()
    for (const q of L.yerler) {
      const id = q.tur === 'patron' ? 'boss' : q.tur === 'ayrilmis' ? undefined : q.kisi?.id
      if (!id) continue
      const z = l.find(z => z.kisi === id)!
      const y0 = (q.y - UST) * L.k
      const y1 = (q.y + MASA_UST + L.on + 2) * L.k
      const oran = Math.max(0, Math.min(y1, z.y + z.h) - Math.max(y0, z.y)) / (y1 - y0)
      expect([sutun, satir, n, id, oran >= 0.6]).toEqual([sutun, satir, n, id, true])
    }
  }
})

test('D41-7: hak bitince ya da giriş düşünce gösteri çekilir, kilit kartı görünür', () => {
  const g = { n: 6, bas: N }
  for (const id of ['kota-haftalik', 'kota-oturum', 'giris-gerek', 'hesap-kilit', 'kredi-bitti']) {
    const kilitli = { ...boss, act: { at: N, seen: N, loops: [{ id, at: N, until: N + 60_000, global: true }] } } as unknown as Worker
    expect([id, gercekVar([kilitli], N + 1000), surenGosteri(g, [kilitli], N + 1000)]).toEqual([id, true, undefined])
    // kilit kalkınca yeniden denenebilir
    expect([id, gercekVar([kilitli], N + 61_000)]).toEqual([id, false])
  }
  expect(surenGosteri(g, [boss], N + 1000)).toEqual(g)
})

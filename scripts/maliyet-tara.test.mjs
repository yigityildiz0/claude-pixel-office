// node --test scripts/maliyet-tara.test.mjs : the cost scanner with several chats at once (no plugin engine needed).
import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync, appendFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { fileURLToPath } from 'node:url'

// (decoded: a folder with a space or a non-ASCII letter in its name is a valid place to run it from)
const SCRIPT = fileURLToPath(new URL('./maliyet-tara.mjs', import.meta.url))
const dir = mkdtempSync(join(tmpdir(), 'maliyet-'))
after(() => rmSync(dir, { recursive: true, force: true }))

const DAY = Date.UTC(2026, 11, 6)
const line = (id, t, out) => JSON.stringify({ timestamp: new Date(t).toISOString(), requestId: id, message: { id, model: 'claude-opus-5-5', usage: { input_tokens: 10, output_tokens: out, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 } } }) + '\n'

function world(name) {
  const root = join(dir, name, 'projects', 'p')
  mkdirSync(root, { recursive: true })
  // chat A and chat B: A has a message from before the window (last month) and one today
  writeFileSync(join(root, 'sohbetA.jsonl'), line('a-old', DAY - 40 * 86_400_000, 100) + line('a-new', DAY + 1000, 7))
  writeFileSync(join(root, 'sohbetB.jsonl'), line('b-new', DAY + 2000, 5))

  return { root: join(dir, name, 'projects'), cache: join(dir, name, 'veri', 'onbellek.json'), a: join(root, 'sohbetA.jsonl') }
}

const argv = (w, session) => [SCRIPT, '--root', w.root, '--cache', w.cache, '--day', String(DAY), '--week', String(DAY - 6 * 86_400_000), '--month', String(DAY - 5 * 86_400_000), '--session', session]
const run = (w, session) => {
  const r = spawnSync(process.execPath, argv(w, session), { encoding: 'utf8' })
  assert.equal(r.status, 0, r.stderr)

  return JSON.parse(r.stdout)
}
const outOf = x => Object.values(x).reduce((n, v) => n + v.o, 0)

test('chats taking turns: each keeps its whole life, and none is read whole again every time', () => {
  const w = world('sirayla')
  const a1 = run(w, 'sohbetA')
  assert.equal(outOf(a1.sohbet), 107)
  const b1 = run(w, 'sohbetB')
  assert.equal(outOf(b1.sohbet), 5)
  // A comes back: its old message was kept (B's pass did not drop it) and nothing is read again
  const a2 = run(w, 'sohbetA')
  assert.equal(outOf(a2.sohbet), 107)
  assert.equal(a2.bytes, 0)
  // B again, nothing new either
  assert.equal(run(w, 'sohbetB').bytes, 0)
  // a new line in A is the only thing read
  appendFileSync(w.a, line('a-more', DAY + 3000, 3))
  const a3 = run(w, 'sohbetA')
  assert.equal(outOf(a3.sohbet), 110)
  assert.ok(a3.bytes > 0 && a3.bytes < 400, `read ${a3.bytes} bytes`)
  assert.equal(outOf(a3.bugun), 7 + 5 + 3)
})

test('chats that count the week from different moments take turns: nothing is read twice, each figure is its own', () => {
  const w = world('pencere')
  writeFileSync(join(w.root, 'p', 'eski.jsonl'), line('e-1', DAY - 7 * 86_400_000, 20))
  const from = (session, days) => {
    const a = argv(w, session)
    a[a.indexOf('--week') + 1] = String(DAY - days * 86_400_000)
    const r = spawnSync(process.execPath, a, { encoding: 'utf8' })
    assert.equal(r.status, 0, r.stderr)

    return JSON.parse(r.stdout)
  }
  assert.equal(outOf(from('sohbetA', 9).hafta), 7 + 5 + 20)
  assert.equal(outOf(from('sohbetB', 6).hafta), 7 + 5)
  for (let i = 0; i < 2; i++) {
    const wide = from('sohbetA', 9)
    assert.equal(outOf(wide.hafta), 7 + 5 + 20)
    assert.equal(wide.bytes, 0)
    assert.equal(from('sohbetB', 6).bytes, 0)
  }
})

test('a window that moves back reads what it had skipped and keeps what it knew; every kept chat has its total', () => {
  const w = world('geriye')
  run(w, 'sohbetA')
  const before = JSON.parse(readFileSync(w.cache, 'utf8'))
  // a chat whose log is gone since: its messages stay counted
  before.msgs.kayip = { t: DAY + 1, m: 'claude-opus-5-5', i: 0, o: 50, w5: 0, w1: 0, r: 0, s: 'giden' }
  writeFileSync(w.cache, JSON.stringify(before))
  writeFileSync(join(w.root, 'p', 'eski.jsonl'), line('e-1', DAY - 20 * 86_400_000, 20))
  const a = argv(w, 'sohbetB')
  a[a.indexOf('--month') + 1] = String(DAY - 30 * 86_400_000)
  const r = JSON.parse(spawnSync(process.execPath, a, { encoding: 'utf8' }).stdout)
  assert.equal(outOf(r.ay), 7 + 5 + 20 + 50)
  assert.equal(outOf(r.sohbetler.sohbetA), 107)
  assert.equal(outOf(r.sohbetler.sohbetB), 5)
})

test('a branched chat copies the first one\'s lines: their cost stays with the first chat, and is counted once', () => {
  const w = world('catal')
  assert.equal(outOf(run(w, 'sohbetA').sohbet), 107)
  // the branch: A's lines, then one of its own (its name sorts before A's, and after)
  for (const name of ['aDal', 'zDal']) {
    writeFileSync(join(w.root, 'p', `${name}.jsonl`), readFileSync(w.a, 'utf8') + line(`${name}-yeni`, DAY + 5000, 11))
    assert.equal(outOf(run(w, name).sohbet), 11)
    assert.equal(outOf(run(w, 'sohbetA').sohbet), 107)
  }
  assert.equal(outOf(run(w, 'sohbetA').bugun), 7 + 5 + 11 + 11)
})

test('a chat gone from the kept few is read whole again, and its figures are whole', () => {
  const w = world('eskiyen')
  run(w, 'sohbetA')
  for (let i = 0; i < 9; i++) run(w, `baska-${i}`)
  const again = run(w, 'sohbetA')
  assert.equal(outOf(again.sohbet), 107)
})

test('two scans started together: both answer alike, the cache is whole JSON, the lock is gone', async () => {
  const w = world('birlikte')
  const go = session =>
    new Promise((resolve, reject) => {
      const p = spawn(process.execPath, argv(w, session), { stdio: ['ignore', 'pipe', 'pipe'] })
      let out = ''
      p.stdout.on('data', d => (out += d))
      p.on('error', reject)
      p.on('close', code => (code === 0 ? resolve(JSON.parse(out)) : reject(new Error(`exit ${code}`))))
    })
  const [x, y] = await Promise.all([go('sohbetA'), go('sohbetB')])
  assert.equal(outOf(x.sohbet), 107)
  assert.equal(outOf(y.sohbet), 5)
  assert.equal(outOf(x.bugun), outOf(y.bugun))
  JSON.parse(readFileSync(w.cache, 'utf8'))
  assert.equal(existsSync(`${w.cache}.kilit`), false)
})

test('a lock left by a dead scan does not hold the next one for good', () => {
  const w = world('olu-kilit')
  mkdirSync(join(dir, 'olu-kilit', 'veri'), { recursive: true })
  const lock = `${w.cache}.kilit`
  writeFileSync(lock, '')
  const old = new Date(Date.now() - 30 * 60_000)
  // (an hour-old lock)
  return import('node:fs').then(fs => {
    fs.utimesSync(lock, old, old)
    assert.equal(outOf(run(w, 'sohbetA').sohbet), 107)
    assert.equal(existsSync(lock), false)
  })
})

// —— resource limits (2.4.2) ——

test('a ceiling on the cache: 12 000 messages with a 5 000 ceiling keep the newest 5 000, say what was dropped, and the file stays small', () => {
  const w = world('tavan')
  const big = join(dir, 'tavan', 'projects', 'p', 'buyuk.jsonl')
  let text = ''
  for (let i = 0; i < 12_000; i++) text += line(`m-${i}`, DAY + i * 1000, 1)
  writeFileSync(big, text)
  const r = spawnSync(process.execPath, [...argv(w, 'sohbetA'), '--max-msgs', '5000'], { encoding: 'utf8' })
  assert.equal(r.status, 0, r.stderr)
  const out = JSON.parse(r.stdout)
  assert.ok(out.kirpildi >= 7_000, `trimmed ${out.kirpildi}`)
  const cache = JSON.parse(readFileSync(w.cache, 'utf8'))
  assert.ok(Object.keys(cache.msgs).length <= 5_000)
  // the newest stay (the oldest of the 12 000 are the ones dropped)
  assert.ok(cache.msgs['m-11999'])
  assert.ok(!cache.msgs['m-0'])
  assert.ok(readFileSync(w.cache).length < 5_000 * 400)
})

test('an unchanged cache is not written again (no tens of MB to disk every three minutes)', () => {
  const w = world('degismez')
  run(w, 'sohbetA')
  const first = statSync(w.cache).mtimeMs
  const bytesFirst = readFileSync(w.cache).length
  const second = run(w, 'sohbetA')
  assert.equal(second.bytes, 0)
  assert.equal(statSync(w.cache).mtimeMs, first)
  assert.equal(readFileSync(w.cache).length, bytesFirst)
  // a new line is a change: written
  appendFileSync(w.a, line('a-yeni', DAY + 9000, 2))
  run(w, 'sohbetA')
  assert.ok(readFileSync(w.cache).includes('a-yeni'))
})

test('a pass cut by its time budget keeps its place: the next pass reads the rest, and the totals are the same as one whole pass', () => {
  const w = world('sure')
  const root = join(dir, 'sure', 'projects', 'q')
  mkdirSync(root, { recursive: true })
  for (let i = 0; i < 300; i++) writeFileSync(join(root, `s${i}.jsonl`), line(`q-${i}`, DAY + i * 10, 3))
  const cut = spawnSync(process.execPath, [...argv(w, 'sohbetA'), '--max-ms', '1'], { encoding: 'utf8' })
  assert.equal(cut.status, 0, cut.stderr)
  const first = JSON.parse(cut.stdout)
  // (a very fast machine may finish inside the millisecond: then there is nothing left to continue)
  if (first.kismi) assert.ok(outOf(first.bugun) < 7 + 5 + 300 * 3)
  const done = run(w, 'sohbetA')
  assert.ok(!done.kismi)
  assert.equal(outOf(done.bugun), 7 + 5 + 300 * 3)
  // and once more: whole, nothing read again
  assert.equal(run(w, 'sohbetA').bytes, 0)
})

test('the scanner leaves no temporary file behind', () => {
  const w = world('izsiz')
  run(w, 'sohbetA')
  const left = readdirSync(join(dir, 'izsiz', 'veri'))
  assert.deepEqual(left.sort(), ['onbellek.json'])
})

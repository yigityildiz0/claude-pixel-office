#!/usr/bin/env node
// Claude Code günlüklerinden (projects/**/*.jsonl, alt ajan günlükleri dahil) token toplamı: ARTIMLI tarama.
// Yalnız assistant.message.usage, message.model, message.id ve timestamp alanları okunur; mesaj metni
// çözülmez, saklanmaz, yazılmaz. Fiyat bilgisi burada yoktur: çıktı model başına token toplamlarıdır,
// dolara çevirme hooks/fiyat.ts'tedir (fiyat tablosu tek yerde durur).
//
// Kullanım: node maliyet-tara.mjs --root <projects klasörü> --cache <önbellek.json> --day <ms> --week <ms>
//           --month <ms> [--session <sohbet kimliği>] [--max-ms <süre bütçesi>] [--max-msgs <kayıt tavanı>]
// Çıktı (stdout): tek satır JSON { v, at, bas, files, bytes, bugun, hafta, ay, sohbet, sohbetler } ve her biri
// { "<model>|S" | "<model>|L": { i, o, w5, w1, r, n } } (L: istemi 100 bin tokenı aşan istek).
//
// Kaynak sınırları (modun şişirmemesi için): süre bütçesi (varsayılan 150 sn: dolunca kalan günlüklere sonraki geçişte
// devam edilir, çıktıda `kismi: true`), önbellek kayıt tavanı (varsayılan 250 bin ileti: aşılırsa en eski ileti
// düşer, çıktıda `kirpildi: <sayı>`), değişmeyen önbellek yeniden yazılmaz (her taramada onlarca MB yazma yok).
import { closeSync, mkdirSync, openSync, readSync, readdirSync, renameSync, statSync, unlinkSync, writeFileSync, readFileSync } from 'node:fs'
import { dirname, join, sep } from 'node:path'

const arg = name => {
  const i = process.argv.indexOf(`--${name}`)

  return i >= 0 ? process.argv[i + 1] : undefined
}
const root = arg('root')
const cachePath = arg('cache')
const dayStart = Number(arg('day'))
const weekStart = Number(arg('week'))
const monthStart = Number(arg('month'))
const session = arg('session')
const positive = (v, dflt) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : dflt)
const MAX_MS = positive(arg('max-ms'), 150_000)
const MAX_MSGS = positive(arg('max-msgs'), 250_000)
let startedAt = Date.now()
if (!root || !cachePath || ![dayStart, weekStart, monthStart].every(Number.isFinite)) {
  process.stderr.write('eksik argüman\n')
  process.exit(2)
}
const windowStart = Math.min(dayStart, weekStart, monthStart)
const CHUNK = 8 * 1024 * 1024
const NEEDLE = Buffer.from('"usage"')

// One scan at a time per cache: every chat of the machine runs this on its own timer over the same cache file. A
// second copy started while one runs waits for it (then its own pass is the short, incremental one) instead of
// reading the same logs again and writing over the other's cache. A lock older than the longest scan is a scan
// that died; one that is still held after the wait is left alone and the pass goes on without it.
const LOCK_STALE_MS = 12 * 60_000
const LOCK_WAIT_MS = 150_000
const lockPath = `${cachePath}.kilit`
let locked = false
try {
  mkdirSync(dirname(cachePath), { recursive: true })
  const until = Date.now() + LOCK_WAIT_MS
  for (;;) {
    try {
      closeSync(openSync(lockPath, 'wx'))
      locked = true
      break
    } catch (error) {
      if (!error || error.code !== 'EEXIST') break
      let age
      try {
        age = Date.now() - statSync(lockPath).mtimeMs
      } catch {
        continue
      }
      if (age > LOCK_STALE_MS) {
        try {
          unlinkSync(lockPath)
        } catch {
          // another copy removed it first
        }
        continue
      }
      if (Date.now() > until) break
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 400)
    }
  }
} catch {
  // no folder to lock in: the pass goes on without
}
const release = () => {
  if (!locked) return
  locked = false
  try {
    unlinkSync(lockPath)
  } catch {
    // already gone
  }
}
process.on('exit', release)
// (the time budget counts from here: the wait for another scan's lock is no scanning)
startedAt = Date.now()

// Whether the cache changed since it was read: an unchanged cache is not written again.
let dirty = false

// `sessions`: the chats whose logs have been read whole (their cost is their whole life, so what they hold from
// before the window stays); the last few only, so a chat that comes back after a while is read whole again.
const SESSIONS_KEPT = 8
// How far back the cache reaches (`cover`): chats count from slightly different moments (one knows when the week renews,
// another does not yet), so a window that starts a little later keeps the earlier reach. Were it cut to each chat's own,
// two chats taking turns would read every log anew each time.
const COVER_SLACK_MS = 8 * 86_400_000
let cover = windowStart
let cache = { v: 1, win: windowStart, files: {}, msgs: {}, sessions: {} }
try {
  const c = JSON.parse(readFileSync(cachePath, 'utf8'))
  // a window that moved back past the cache's reach (a new month's first days may) reads the logs again, because what
  // lies before was skipped; the messages and the chats already read stay
  if (c && c.v === 1 && c.files && c.msgs) {
    cache = c
    if (!(c.win <= windowStart)) cache.files = {}
    else if (windowStart - c.win <= COVER_SLACK_MS) cover = c.win
    // (an older cache named its one chat: that chat's read stands)
    cache.sessions = c.sessions && typeof c.sessions === 'object' ? c.sessions : c.sess ? { [c.sess]: Date.now() } : {}
    delete cache.sess
  }
} catch {
  // first run
}

/** every .jsonl under the projects folder */
function* walk(dir) {
  let list
  try {
    list = readdirSync(dir, { withFileTypes: true })
  } catch {
    return
  }
  for (const e of list) {
    const p = join(dir, e.name)
    if (e.isDirectory()) yield* walk(p)
    else if (e.isFile() && e.name.endsWith('.jsonl')) yield p
  }
}

/** the chat a log belongs to: <chat>.jsonl, or <chat>/subagents/<agent>.jsonl */
function chatOf(path) {
  const parts = path.split(sep)
  const file = parts[parts.length - 1].replace(/\.jsonl$/, '')
  const at = parts.lastIndexOf('subagents')

  return at > 0 ? parts[at - 1] : file
}

const num = v => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0)

function take(line, chat) {
  let o
  try {
    o = JSON.parse(line.toString('utf8'))
  } catch {
    return
  }
  const m = o && o.message
  if (!m || typeof m !== 'object' || !m.usage || typeof m.usage !== 'object') return
  const model = typeof m.model === 'string' ? m.model : ''
  if (!model || model.startsWith('<')) return
  const id = typeof m.id === 'string' ? m.id : typeof o.requestId === 'string' ? `r:${o.requestId}` : ''
  const t = typeof o.timestamp === 'string' ? Date.parse(o.timestamp) : NaN
  if (!id || !Number.isFinite(t) || (t < cover && chat !== session && !cache.sessions[chat])) return
  const u = m.usage
  const cc = u.cache_creation && typeof u.cache_creation === 'object' ? u.cache_creation : undefined
  let w5 = cc ? num(cc.ephemeral_5m_input_tokens) : 0
  const w1 = cc ? num(cc.ephemeral_1h_input_tokens) : 0
  if (!cc || (w5 === 0 && w1 === 0)) w5 = num(u.cache_creation_input_tokens)
  const rec = { t, m: model, i: num(u.input_tokens), o: num(u.output_tokens), w5, w1, r: num(u.cache_read_input_tokens), s: chat }
  // one request streams in several lines with growing counts: the largest (the last) stands. A branched chat's log
  // begins with a copy of the first one's lines: the message stays with the chat it was first seen in
  const had = cache.msgs[id]
  if (had) rec.s = had.s
  if (!had || rec.o >= had.o) {
    cache.msgs[id] = rec
    dirty = true
  }
}

let bytes = 0
let files = 0
let partial = false
const seen = new Set()
for (const path of walk(root)) {
  // the time budget: what is left is read by the next pass (its offsets are kept as they are)
  if (Date.now() - startedAt > MAX_MS) {
    partial = true
    break
  }
  let st
  try {
    st = statSync(path)
  } catch {
    continue
  }
  const chat = chatOf(path)
  // not written since the window began: nothing in it can fall inside (this chat's own logs are read whole: its cost is its whole life)
  if (st.mtimeMs < cover && chat !== session) continue
  seen.add(path)
  files++
  const prev = cache.files[path]
  let off = prev && prev.size <= st.size ? prev.off : 0
  // a chat not read whole yet (or not for a while) was only read inside the window: read whole now
  if (chat === session && !cache.sessions[session]) off = 0
  else if (prev && prev.size === st.size && prev.mtime === st.mtimeMs) continue
  let fd
  try {
    fd = openSync(path, 'r')
  } catch {
    continue
  }
  try {
    let carry = Buffer.alloc(0)
    let pos = off
    const buf = Buffer.allocUnsafe(CHUNK)
    for (;;) {
      const n = readSync(fd, buf, 0, CHUNK, pos)
      if (n <= 0) break
      pos += n
      bytes += n
      let data = carry.length ? Buffer.concat([carry, buf.subarray(0, n)]) : buf.subarray(0, n)
      let start = 0
      for (let nl = data.indexOf(10, start); nl >= 0; nl = data.indexOf(10, start)) {
        const line = data.subarray(start, nl)
        if (line.indexOf(NEEDLE) >= 0) take(line, chat)
        start = nl + 1
      }
      carry = Buffer.from(data.subarray(start))
      // a half line is read again next time: the offset stops at its start
      off = pos - carry.length
    }
    // a last line without a newline at the end of a finished file: a whole line when it parses
    if (carry.length && carry.indexOf(NEEDLE) >= 0) {
      try {
        JSON.parse(carry.toString('utf8'))
        take(carry, chat)
        off = pos
      } catch {
        // still being written
      }
    }
  } finally {
    closeSync(fd)
  }
  const meta = cache.files[path]
  if (!meta || meta.size !== st.size || meta.mtime !== st.mtimeMs || meta.off !== off) dirty = true
  cache.files[path] = { size: st.size, mtime: st.mtimeMs, off }
}
// (a pass cut short has not seen every file: it forgets none of them)
if (!partial) {
  for (const k of Object.keys(cache.files)) {
    if (!seen.has(k)) {
      delete cache.files[k]
      dirty = true
    }
  }
}
if (session) {
  // (a chat already kept only moves its time: written again when the kept time is ten minutes old)
  if (cache.sessions[session] === undefined || Date.now() - cache.sessions[session] > 600_000) dirty = true
  cache.sessions[session] = Date.now()
}
for (const k of Object.keys(cache.sessions).sort((a, b) => cache.sessions[b] - cache.sessions[a]).slice(SESSIONS_KEPT)) {
  delete cache.sessions[k]
  dirty = true
}
for (const [k, v] of Object.entries(cache.msgs)) {
  if (v.t < cover && !cache.sessions[v.s]) {
    delete cache.msgs[k]
    dirty = true
  }
}
// the ceiling: past it the oldest messages go first (a long month's figure then runs a little short; `kirpildi` says so)
let trimmed = 0
const ids = Object.keys(cache.msgs)
if (ids.length > MAX_MSGS) {
  ids.sort((a, b) => cache.msgs[a].t - cache.msgs[b].t)
  for (const k of ids.slice(0, ids.length - MAX_MSGS)) {
    delete cache.msgs[k]
    trimmed++
  }
  dirty = true
}
if (cache.win !== cover) dirty = true
cache.win = cover

// `bas`: what the figures count from; `sohbetler`: every kept chat's own total, so one scan answers for all of them
const sohbetler = Object.fromEntries(Object.keys(cache.sessions).map(s => [s, {}]))
const out = { v: 1, at: Date.now(), bas: [dayStart, weekStart, monthStart], files, bytes, bugun: {}, hafta: {}, ay: {}, sohbet: (session && sohbetler[session]) || {}, sohbetler, ...(partial ? { kismi: true } : {}), ...(trimmed > 0 ? { kirpildi: trimmed } : {}) }
const add = (bucket, key, r) => {
  const x = (bucket[key] ??= { i: 0, o: 0, w5: 0, w1: 0, r: 0, n: 0 })
  x.i += r.i
  x.o += r.o
  x.w5 += r.w5
  x.w1 += r.w1
  x.r += r.r
  x.n += 1
}
for (const r of Object.values(cache.msgs)) {
  const key = `${r.m}|${r.i + r.w5 + r.w1 + r.r > 100_000 ? 'L' : 'S'}`
  if (r.t >= dayStart) add(out.bugun, key, r)
  if (r.t >= weekStart) add(out.hafta, key, r)
  if (r.t >= monthStart) add(out.ay, key, r)
  if (sohbetler[r.s]) add(sohbetler[r.s], key, r)
}
if (dirty) {
  const tmp = `${cachePath}.${process.pid}.tmp`
  try {
    mkdirSync(dirname(cachePath), { recursive: true })
    writeFileSync(tmp, JSON.stringify(cache))
    renameSync(tmp, cachePath)
  } catch {
    // the next run scans again; a half-written file is never left behind
    try {
      unlinkSync(tmp)
    } catch {
      // not there
    }
  }
}
release()
process.stdout.write(JSON.stringify(out))

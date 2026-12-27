// Gösteri (`/ofis demo`): gerçek ajan olmadan, token harcamadan odayı dolduran uydurma ekip. Yalnız çizilen kareye
// girer; çalışanların kaydına, sayaçlara ve maliyete yazılmaz. Ekip saatin işlevidir: aynı anda hep aynı kare çıkar.
import type { GosteriDurumu, Turn, Worker } from '../types'
import { sec } from './dil'
import { durumOf, kilitOf } from './kisi'

export type Gosteri = GosteriDurumu
/** Gösteri kendiliğinden bu kadar sonra biter. */
export const GOSTERI_MS = 3 * 60_000
export const EN_COK = 150
const VARSAYILAN = 12

export type Komut = { tur: 'ac' } | { tur: 'basla'; n: number } | { tur: 'dur' } | { tur: 'yardim' }
/** `/ofis` komutunun yanına yazılan: boş, `demo`, `demo 40`, `demo dur`. Motor yazılanı olduğu gibi verir. */
export function komutOf(args: string | undefined): Komut {
  const [ilk = '', ikinci, ucuncu] = (args ?? '').trim().toLocaleLowerCase('en').split(/\s+/)
  if (!ilk) return { tur: 'ac' }
  if (!/^(demo|gösteri|gosteri|vorführung|démo)$/.test(ilk) || ucuncu !== undefined) return { tur: 'yardim' }
  if (ikinci === undefined) return { tur: 'basla', n: VARSAYILAN }
  if (/^(dur|durdur|bitir|kapat|stop|off|end|stopp|parar|fin|arrêter|arreter)$/.test(ikinci)) return { tur: 'dur' }

  // sıfır kişilik gösteri olmaz: ne yazılacağını söyler
  return /^\d{1,6}$/.test(ikinci) && Number(ikinci) > 0 ? { tur: 'basla', n: Math.min(EN_COK, Number(ikinci)) } : { tur: 'yardim' }
}

export const gosteriYazisi = (): string => sec('Gösteri, gerçek değil', 'Demo, not real', 'Vorführung, nicht echt', 'Demostración, no es real', 'Démo, rien de réel')
export const gosteriKisisi = (w: Pick<Worker, 'id'>): boolean => w.id.startsWith('gosteri-')

/** Gerçekten çalışan bir alt ajan, seni bekleyen biri ya da kilit (hak bitti, giriş düştü) varsa gösteri onu gizlememeli. */
export const gercekVar = (workers: readonly Worker[], now: number): boolean =>
  kilitOf(workers, now) !== undefined || workers.some(w => (w.id === 'boss' ? durumOf(w, now) === 'bekliyor' : w.endedAt === undefined && w.activity !== 'leaving'))
/** Süren gösteri; süresi dolduysa, saat geri alındıysa ya da gerçek iş geldiyse yoktur. */
export const surenGosteri = (g: Gosteri | null | undefined, gercek: readonly Worker[], now: number): Gosteri | undefined =>
  g && now - g.bas < GOSTERI_MS && now - g.bas > -2000 && !gercekVar(gercek, now) ? g : undefined

// ---------------------------------------------------------------- ekip
const UNVAN = ['Yazılımcı', 'Dedektif', 'Sınayıcı', 'Yazar', 'Tasarımcı', 'Araştırmacı', 'Planlayıcı', 'Eleştirmen'] as const
type Is = Pick<Worker, 'activity' | 'screen' | 'duty'> & { is: string }
const IS = (at: number): readonly Is[] => [
  { duty: 'builder', activity: 'writing', screen: { kind: 'file-write', label: 'app.ts', at }, is: 'kod' },
  { duty: 'explorer', activity: 'reading', screen: { kind: 'file-read', label: 'events.ts', at }, is: 'okuma' },
  { duty: 'evaluator', activity: 'running', screen: { kind: 'cmd', label: 'npm test', at }, is: 'test' },
  { duty: 'builder', activity: 'writing', screen: { kind: 'file-write', label: 'README.md', at }, is: 'yazi' },
  { duty: 'builder', activity: 'writing', screen: { kind: 'file-write', label: 'theme.css', at }, is: 'tasarim' },
  { duty: 'explorer', activity: 'web', screen: { kind: 'site', label: 'docs', at }, is: 'web' },
  { duty: 'planner', activity: 'planning', is: 'plan' },
  { duty: 'critic', activity: 'reading', screen: { kind: 'file-read', label: 'scene.ts', at }, is: 'inceleme' },
  { duty: 'general', activity: 'running', screen: { kind: 'cmd', label: 'build.py', at }, is: 'komut' },
  { duty: 'general', activity: 'thinking', is: 'veri' },
]
/** Odadaki bütün karakterler görünsün: her onda beşi Claude, gerisi ötekiler. */
const MODEL: readonly Partial<Worker>[] = [
  { model: 'claude-opus-5-6' }, { model: 'claude-sonnet-5-6' }, { model: 'gpt-6.1-sol', via: 'gpt', kind: 'external' }, { model: 'claude-haiku-5-5' }, { model: 'gemini-4-pro', via: 'agy', kind: 'external' },
  { model: 'claude-opus-5-6' }, { model: 'deepseek-v4.1' }, { model: 'claude-sonnet-5-6' }, { model: 'glm-5.3' }, { model: 'claude-opus-5-6' }, { model: 'qwen-4-max' }, { model: 'claude-haiku-5-5' }, { model: 'kimi-k3' }, { model: 'claude-opus-5-6' }, { model: 'grok-5' }, { model: 'llama-5' },
]
const SN = 1000
/** Kapıdan sırayla girenler: ekibin sonundan birkaç kişi; kalanı baştan yerindedir. */
const gelenSayisi = (n: number): number => (n <= 3 ? n : Math.min(8, Math.ceil(n * 0.3)))

/** O andaki ekip. `patron` sohbetin gerçek patronudur: adı ve geliş anı onundur, işi gösterinindir. */
export function gosteriEkibi(g: Gosteri, patron: Worker | undefined, now: number): Worker[] {
  const t = Math.max(0, now - g.bas)
  const an = (sn: number): number => g.bas + sn * SN
  const evrede = (a: number, b: number): boolean => t >= a * SN && t < b * SN
  const donem = (16 + g.n * 0.4) * SN
  const ilkGelen = g.n - gelenSayisi(g.n)
  const out: Worker[] = []
  if (patron) {
    const { wait: _w, fault: _f, act: _a, plan: _p, endedAt: _e, ...p } = patron
    out.push({ ...p, activity: 'delegating', since: g.bas, bubble: '', detail: '' })
  }
  for (let i = 0; i < g.n; i++) {
    const gelis = i < ilkGelen ? undefined : an(3 + (i - ilkGelen) * 2.5)
    if (gelis !== undefined && now < gelis) continue
    const kay = (i * 1700) % donem
    const tur = Math.floor((t + kay) / donem)
    const bas = Math.max(g.bas - 60 * SN, g.bas + tur * donem - kay)
    const { is, ...q } = IS(bas)[(i * 3 + tur * (1 + (i % 3))) % 10]!
    const no = Math.floor(i / UNVAN.length) + 1
    const unvan = UNVAN[i % UNVAN.length]!
    const w: Worker = {
      id: `gosteri-${i}`, n: i, name: no > 1 ? `${unvan} ${no}` : unvan, title: unvan, role: unvan, task: '', color: '#5B8FC7', seat: i, bubble: '', detail: '',
      tools: 2 + tur, tokensOut: 0, since: bas, joinedAt: gelis ?? g.bas - (12 + ((i * 7) % 40)) * 60 * SN, masa: { is, at: bas }, ...MODEL[i % MODEL.length], ...q,
    }
    const kur = (o: Partial<Worker>): void => { Object.assign(w, o) }
    // sahnenin değişmez anları: kırılıp düzelen test, izin isteyen, bitirip dinlenen, takılıp kalan, yayına alan
    if (i === 2) {
      kur({ activity: 'running', duty: 'evaluator', screen: { kind: 'cmd', label: 'npm test', at: g.bas }, masa: { is: 'test', at: g.bas }, since: g.bas })
      if (evrede(35, 55)) kur({ activity: 'failed', fault: 'test-kirik', since: an(35) })
      if (t >= 35 * SN) kur({ trail: [{ t: an(35), id: 'test-tube', f: 1 }, ...(t >= 55 * SN ? [{ t: an(55), s: 'ok' as const }] : [])] })
    } else if (i === 3 && t >= 45 * SN) kur(t < 65 * SN ? { activity: 'done', since: an(45), endedAt: an(45) } : { activity: 'idle', since: an(65) })
    else if (i === 4 && evrede(75, 100)) kur({ activity: 'waiting', since: an(75), wait: { kind: 'izin', tool: 'Bash', at: an(75) } })
    else if (i === 5) kur({ activity: 'idle', since: g.bas - 60 * SN })
    else if (i === 1 && t >= 115 * SN) kur({ trail: [{ t: an(115), id: 'deploy-rocket' }] })
    else if (i === 7 && evrede(105, 150)) kur({ act: { at: an(105), seen: an(105), loops: [{ id: 'hata-serisi', at: an(105), until: an(150) }] } })
    else if (i > 12 && i % 13 === 7 && evrede(20, 130)) kur({ activity: 'failed', fault: 'arac-hata', since: an(20) })
    else if (i > 12 && i % 11 === 6 && t >= 30 * SN) kur({ activity: 'idle', since: an(30) })
    else if (i > 12 && i % 9 === 5) kur({ activity: 'done', since: g.bas - 20 * SN, endedAt: g.bas - 20 * SN })
    out.push(w)
  }

  return out
}
/** Gösterinin turu ve planı: plan ilerler, sonuna doğru biter. */
export const gosteriTuru = (g: Gosteri, now: number): Turn => ({ active: true, startedAt: g.bas, steps: 1, turns: 1, plan: { done: Math.max(0, Math.min(5, Math.floor((now - g.bas) / (25 * SN)))), total: 5 } })

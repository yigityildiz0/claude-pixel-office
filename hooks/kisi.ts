// Bir çalışanın ekrandaki hâli: durumu, adı ve birkaç sözcükle işi. Sahne döşemeye, panel listeye buradan yazar;
// ikisi aynı kişiyi hep aynı sözle anlatır. Metinler çizim anında, seçili dilde kurulur.
import type { FaultCode, Worker } from '../types'
import { ACT_LABEL, activeLoop, globalLoopOf } from './activities'
import { hazirSoz } from './cetvel'
import { dil, L, t, tx, sec } from './dil'
import { bekleyisAt, seniBekler } from './bekleyis'
import { activityLabel, cumle, fmtDuration, istanbul, kisaIs, modelLabel } from './logic'

export { bekleyisAt, seniBekler }

export type Durum = 'takildi' | 'bekliyor' | 'calisiyor' | 'bosta' | 'bitti'

/** Sürerken işi durduran döngüler: ajan kendi başına ilerleyemiyor. */
const TAKAN: ReadonlySet<string> = new Set(['sonsuz-dongu', 'hata-serisi', 'baglam-asildi', 'queue-ticket', 'asiri-yuk-529', 'ag-kopuk', 'zaman-asimi'])
/** Bütün ofisi durduran kilitler. */
const KILIT: ReadonlySet<string> = new Set(['giris-gerek', 'hesap-kilit', 'kota-haftalik', 'kota-oturum', 'kredi-bitti'])

const takan = (w: Worker, now: number): string | undefined => {
  const id = activeLoop(w.act, now)?.id

  return id && (TAKAN.has(id) || KILIT.has(id)) ? id : undefined
}

export function durumOf(w: Worker, now: number): Durum {
  if (seniBekler(w)) return 'bekliyor'
  if (w.activity === 'failed') return 'takildi'
  if (w.activity === 'done' || w.activity === 'leaving' || w.endedAt !== undefined) return 'bitti'
  if (takan(w, now)) return 'takildi'

  return w.activity === 'idle' || w.activity === 'waiting' ? 'bosta' : 'calisiyor'
}

/** Motorun kendiliğinden yeniden denediği hâller: yoğunluk, kopan ağ, zaman aşımı. */
const DENEYEN: ReadonlySet<string> = new Set(['queue-ticket', 'asiri-yuk-529', 'ag-kopuk', 'zaman-asimi'])
export const deneyen = (w: Worker, now: number): boolean => w.activity !== 'failed' && durumOf(w, now) === 'takildi' && DENEYEN.has(takan(w, now) ?? '')

/** Kota, giriş ya da kredi kilidi: bütün binanın ışığı söner. */
export function kilitOf(workers: readonly Worker[], now: number): { neden: string; resetAt?: number } | undefined {
  const l = globalLoopOf(workers, now)

  return l && KILIT.has(l.id) ? { neden: t(ACT_LABEL[l.id] ?? 'Kota doldu'), resetAt: l.resetAt } : undefined
}
/** Claude'un kendi ajanı: Claude'un kilidi onu durdurur, dış çalıştırmayı durdurmaz. */
const claudeAjani = (w: Worker): boolean => w.kind !== 'external' && !w.via
/** Kilit varken çalışır görünen Claude ajanları boşta sayılır: hak ya da giriş yokken kimse ilerlemez. */
export function kilitli(workers: Worker[], now: number): Worker[] {
  if (!kilitOf(workers, now)) return workers

  return workers.map(w => (w.id !== 'boss' && claudeAjani(w) && durumOf(w, now) === 'calisiyor' ? { ...w, activity: 'idle' as const } : w))
}
/** Kilitte uyuyan: seni bekleyen kapıdadır, dış çalıştırma işini sürdürür. */
export const uyur = (w: Worker, now: number): boolean => claudeAjani(w) && durumOf(w, now) !== 'bekliyor'
/** İstanbul saati: '14:24'. */
export const saatYazisi = (at: number): string => istanbul(at).text.slice(0, 5)

export const adOf = (w: Worker): string => L(w.name)
/** Numara yalnız aynı adda birden çok kişi varken kalır: 'Yazılımcı 2' tek kaldıysa 'Yazılımcı'. */
export function sadeAdlar(workers: Worker[]): Worker[] {
  const kok = (s: string): string => s.replace(/ \d{1,3}$/, '')
  const say = new Map<string, number>()
  for (const w of workers) say.set(kok(w.name), (say.get(kok(w.name)) ?? 0) + 1)

  return workers.map(w => (kok(w.name) !== w.name && say.get(kok(w.name)) === 1 && w.title === kok(w.name) ? { ...w, name: kok(w.name) } : w))
}

/** Neden takıldı: katalogdaki kısa adı ('Zaman aşımı'); bilinmiyorsa boş. */
function neden(w: Worker, now: number): string {
  const id: string | FaultCode | undefined = takan(w, now) ?? w.fault

  if (id && ACT_LABEL[id]) return t(ACT_LABEL[id])
  switch (id) {
    case 'hiz-429':
      return tx('İstek sınırı', 'Rate limited')
    case 'izin-red':
      return tx('İzin verilmedi', 'Permission denied')
    case 'arac-hata':
      return tx('Araç hatası', 'Tool error')
    case 'askida':
      return tx('Yanıt gelmiyor', 'Not responding')
    default:
      return ''
  }
}

/** Döşemedeki söz: en çok birkaç sözcük. Kapı doluysa bekleyen odasında kalır (`odada`). */
export function kisaSoz(w: Worker, now: number, odada = false): string {
  switch (durumOf(w, now)) {
    case 'bekliyor':
      return odada ? tx('bekliyor', 'waiting') : t('kapıda')
    case 'takildi':
      return deneyen(w, now) ? tx('yeniden deniyor', 'retrying') : t('takıldı')
    case 'bitti':
      return w.activity === 'leaving' ? tx('çıkıyor', 'leaving') : w.stopped ? tx('durduruldu', 'stopped') : tx('bitti', 'done')
    case 'bosta':
      return tx('boşta', 'idle')
    default:
      return w.activity === 'compacting' ? t('toparlıyor') : kisaIs(w) || kucuk(L(activityLabel(w)))
  }
}
/** Almanca büyük harfle başlayan adları korur. */
const kucuk = (s: string): string => (dil() === 'de' ? s : s.charAt(0).toLocaleLowerCase(dil()) + s.slice(1))

/** Senden ne istiyor. */
export function istek(w: Worker): string {
  const arac = w.wait?.tool
  if (w.wait?.kind === 'soru') return tx('Sorusuna yanıt bekliyor', 'Waiting for your answer')
  if (w.wait?.kind === 'plan') return tx('Planını onaylamanı bekliyor', 'Waiting for you to approve its plan')

  return arac ? sec(`${arac} için izin istiyor`, `Asks permission for ${arac}`, `Bittet um Erlaubnis für ${arac}`, `Pide permiso para ${arac}`, `Demande la permission pour ${arac}`) : tx('İznini bekliyor', 'Asks for your permission')
}

/** Kapıdaki levhanın sözü. */
export const istekKisa = (w: Worker): string =>
  w.wait?.kind === 'soru'
    ? tx('Yanıt bekliyor', 'Has a question')
    : w.wait?.kind === 'plan'
      ? tx('Plan onayı bekliyor', 'Plan to approve')
      : tx('İzin bekliyor', 'Needs permission')

/** Nasıl bitti: iş tamamlandı, durduruldu ya da kendiliğinden kapandı (süre, sessizlik, kapanan görev ya da hat). */
function nasilBitti(w: Worker): string {
  if (/^Süre doldu/.test(w.bubble)) return tx('Süre doldu', 'Time is up')
  if (!w.stopped) return tx('Bitti', 'Done')
  if (/^Sessiz kaldım/.test(w.bubble)) return tx('Sessiz kaldı', 'Went quiet')

  return w.bubble === 'Görev kapandı' || w.bubble === 'Hat kapandı' ? L(w.bubble) : tx('Durduruldu', 'Stopped')
}

/** Listedeki satır: şu an ne yapıyor, sonra neyin parçası. */
export function satir(w: Worker, now: number): string {
  const d = durumOf(w, now)
  if (d === 'bekliyor') return istek(w)
  const is = cumle(w)
  if (d === 'takildi') return [neden(w, now) || L(w.bubble) || tx('Takıldı', 'Stuck'), is].filter(Boolean).join(' · ')
  if (d === 'bitti') return [nasilBitti(w), is].filter(Boolean).join(' · ')
  if (d === 'bosta') return tx('Boşta', 'Idle')
  const neyi = kisaIs(w)
  const ne =
    neyi && w.activity !== 'thinking' && w.screen?.kind === 'search'
      ? tx('Arıyor', 'Searching')
      : neyi && w.screen?.kind === 'tool'
        ? tx('Kullanıyor', 'Using')
        : L(activityLabel(w))
  const hazir = w.kind === 'external' ? hazirSoz(w.bubble) : ''
  const simdi = hazir ? L(hazir) : !neyi || neyi === ne || neyi === L('Plan') ? ne : /^Plan /.test(neyi) ? `${ne} · ${neyi}` : `${ne}: ${neyi}`

  return [simdi, is === simdi || is === neyi ? '' : is].filter(Boolean).join(' · ')
}

/** Modelin okunur adı; model henüz bilinmiyorsa platformun adı, o da yoksa boş. */
export const modelOf = (w: Worker): string =>
  w.model ? L(modelLabel(w.model, w.via)) : w.via === 'agy' ? 'Antigravity' : w.via === 'harici' ? L(modelLabel(undefined, w.via)) : w.via === 'gpt' ? 'Codex' : ''

const DK = 60_000
/** Ne zamandır (bekleyende beklemenin süresi); dakikalar bütün satırlarda aynı anda ilerler. */
export function sureOf(w: Worker, now: number): string {
  const bas = seniBekler(w) ? bekleyisAt(w) : w.joinedAt
  const dk = w.endedAt !== undefined ? Math.floor((w.endedAt - bas) / DK) : Math.floor(now / DK) - Math.floor(bas / DK)

  return dk < 1 ? tx('<1dk', '<1m') : fmtDuration(dk * DK)
}

export type Ozet = { calisan: number; takilan: number; bekleyen: Worker[]; biten: number; bosta: number }
/** Ekibin özeti; patron yalnız seni bekliyorsa ya da takıldıysa sayılır. */
export function ozetOf(workers: readonly Worker[], now: number): Ozet {
  const o: Ozet = { calisan: 0, takilan: 0, bekleyen: [], biten: 0, bosta: 0 }
  for (const w of workers) {
    const d = durumOf(w, now)
    if (d === 'bekliyor') o.bekleyen.push(w)
    else if (d === 'takildi') o.takilan++
    else if (w.id === 'boss') continue
    else if (d === 'calisiyor') o.calisan++
    else if (d === 'bitti') o.biten++
    else o.bosta++
  }
  o.bekleyen.sort((a, b) => bekleyisAt(a) - bekleyisAt(b))

  return o
}

/** Liste sırası: takılan, bekleyen, patron, çalışan, boşta, biten; aynı durumdakiler geliş sırasında kalır. */
export function sirala(workers: readonly Worker[], now: number): Worker[] {
  const derece = (w: Worker): number => {
    const d = durumOf(w, now)

    return d === 'takildi' ? 0 : d === 'bekliyor' ? 1 : w.id === 'boss' ? 2 : d === 'calisiyor' ? 3 : d === 'bosta' ? 4 : 5
  }

  return workers
    .map((w, i) => ({ w, i, d: derece(w) }))
    .sort((a, b) => a.d - b.d || a.i - b.i)
    .map(x => x.w)
}

/** Listenin görünen bütün sözleri: değişmedikçe panel yeniden çizilmez. */
export const listeImzasi = (workers: readonly Worker[], now: number): string =>
  workers.map(w => `${w.id}|${durumOf(w, now)}|${adOf(w)}|${modelOf(w)}|${w.effort ?? ''}|${sureOf(w, now)}|${satir(w, now)}`).join('\n')

// Tek odanın yerleşimi: 0 kişiden 100'ün üstüne, dar panelden tam ekrana aynı kural.
// Ölçüler sanat pikselidir; ekrandaki boy = ölçü × k. Yazılar ekran pikseliyle ölçülür, k'den bağımsızdır.
import type { Hal } from './turler'
import type { IsAraci } from './oda-esya'
import type { MaskotAdi } from './maskot-ortak'

export type Durum = 'calisiyor' | 'dusunuyor' | 'bekliyor' | 'takildi' | 'bitti' | 'bos'
export type OdaKisi = { id: string; ad: string; is?: string; arac: IsAraci; maskot: MaskotAdi; durum: Durum; /** İşi durduruldu ya da kendiliğinden yeniden deniyor. */ ek?: 'iptal' | 'deneyen'; hal?: Hal; /** Üst üste hata aldı: masasında lastik ördek. */ ordek?: true; /** Uzun süredir çalışıyor: biriken fincan sayısı. */ fincan?: 1 | 2 | 3; /** Yeni gelenin masası boştur (0), zamanla dolar (1); yerleşmişte yazılmaz. */ kidem?: 0 | 1 }
/** Odanın kaç kişilik kurulduğu: kişi sayısı oynadıkça değişmez, yerler numaralıdır (oda-yol.ts). */
export type Kapasite = { masa: number; koltuk: number; banko: number }
export type OdaGirdi = {
  W: number
  H: number
  patron: { ad: string; is: string; maskot: MaskotAdi; durum: Durum; hal?: Hal }
  kisiler: readonly OdaKisi[]
  /** Verilirse oda boş kurulur; kişileri `oturt` numaralı yerlerine koyar. */
  kap?: Kapasite
  yazi: {
    pencere: string
    saat: string
    baglam: string
    /** Uzundan kısaya; duvarda sığan ilki yazılır. */
    hak: readonly string[]
    plan?: string
    /** Uzundan kısaya üçlüler: şimdi, biter, yenilenir. */
    hafta: readonly (readonly [string, string, string])[]
    /** Haftanın günleri, haftanın başladığı günden: 7 kısa ad. */
    gunler: readonly string[]
    kapida: string
    bekleyenYok: string
    bosMasa: string
    /** Hak bitince kapıdaki ışıklı levha: iki kısa satır (gün, saat). */
    kapi?: readonly [string, string]
  }
}
export type Yer = { tur: 'patron' | 'masa' | 'ayrilmis' | 'bosMasa' | 'banko' | 'kanepe'; kisi?: OdaKisi; x: number; y: number; w: number; sira: number }
export type DuvarKalem = { tur: 'pencere' | 'tahta' | 'cizelge' | 'saat' | 'sebil' | 'erzak' | 'kapi' | 'tablo' | 'raf' | 'sarmasik'; x: number; w: number; yazi: readonly string[]; no: number }
export type Esya = { ad: string; x: number; y: number; w: number; h: number; no: number }
export type Hali = { x: number; y: number; w: number; h: number; renk: number; tur: 'hali' | 'karo' | 'minder' | 'kapi' }
export type OdaPlan = {
  k: number
  w: number
  h: number
  /** Resmin ekran ölçüsü; oda uzadıysa H girdiden büyüktür. */
  W: number
  H: number
  etiket: 0 | 1 | 2
  on: number
  nesneH: number
  duvarH: number
  yaziH: number
  duvar: DuvarKalem[]
  pano?: { y: number; kalemler: DuvarKalem[] }
  yerler: Yer[]
  esyalar: Esya[]
  halilar: Hali[]
  kanepeler: { x: number; y: number; w: number }[]
  bankolar: { x: number; y: number; w: number; n: number }[]
}

// ---------------------------------------------------------------- yazı ölçüsü
const DAR = new Set([...'iıljtfr.,:;|!\'()[] ·'])
const GENIS = new Set([...'mwMW%@'])
/** Latin dışı harfin eni (em): birleşen işaret yer tutmaz, Doğu Asya harfi tam, emoji ondan da geniştir. */
const genisEn = (c: number): number =>
  c < 0x370 || (c >= 0x200b && c <= 0x200f) || (c >= 0xfe00 && c <= 0xfe0f) ? 0
    : c >= 0x1f000 && c < 0x20000 ? 1.3
      : (c >= 0x2600 && c < 0x27c0) || (c >= 0x1100 && c < 0x1160) || (c >= 0x2e80 && c < 0xa4d0) || (c >= 0xac00 && c < 0xd7a4) || (c >= 0xf900 && c < 0xfb00) || (c >= 0xff00 && c < 0xff61) || c >= 0x20000 ? 1.05 : 0.52
/** Resmin içine konan yazı: işaretler kaçırılır; XML'in kabul etmediği denetim karakteri ve yarım harf (resmi hiç açtırmaz) atılır. */
export const svgYazi = (s: string): string =>
  s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\uFFFE\uFFFF]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
export const yaziEn = (s: string, px: number, kalin = false): number => {
  let e = 0
  for (const c of s) e += c >= '\u0300' && c !== '…' && c !== '’' ? genisEn(c.codePointAt(0) as number) : DAR.has(c) ? 0.3 : GENIS.has(c) ? 0.8 : c >= 'A' && c <= 'Z' ? 0.6 : 0.52
  return e * px * (kalin ? 1.05 : 1)
}
export const kisalt = (s: string, px: number, en: number, kalin = false): string => {
  if (yaziEn(s, px, kalin) <= en) return s
  // harf harf kısalır: emoji ortasından bölünmez
  const q = [...s]
  while (q.length > 1 && yaziEn(q.join('') + '…', px, kalin) > en) q.pop()
  return q.join('').replace(/[\s\u200d]+$/, '') + '…'
}
/** Yazı boyları: [ad, iş, duvar etiketi]. */
export const yaziBoyu = (k: number): readonly [number, number, number] => (k >= 4 ? [17, 14, 13.5] : k >= 3 ? [14, 12, 12] : [11, 10, 10.5])

// ---------------------------------------------------------------- sabitler
/** Figürün masa arka kenarının üstünde kalan boyu (en uzun baş). */
export const UST = 27
const MASA_D = 9
export const KENAR = 5
/** Dar paneldeki ikinci panonun nesne boyu. */
export const panoBoy = (k: number): number => (k === 1 ? 38 : 29)
const ALT = 5
/** Dar paneldeki panonun sağında bırakılan geçit. */
export const PANO_GECIT = 15

// ---------------------------------------------------------------- süs ve bölge modülleri
type Modul = { ad: string; w: number; h: number; ic: readonly (readonly [string, number, number, number])[]; zemin?: { renk: number; tur: Hali['tur'] } }
/** ic: [eşya, x, genişlik, yükseklik]; hepsi aynı taban çizgisine oturur. */
const MODUL: Record<string, Modul> = {
  mutfak: { ad: 'mutfak', w: 81, h: 33, ic: [['mutfak60', 0, 60, 33], ['buzdolabi', 61, 19, 29]], zemin: { renk: 0, tur: 'karo' } },
  mutfakDar: { ad: 'mutfak', w: 46, h: 33, ic: [['mutfak46', 0, 46, 33]], zemin: { renk: 0, tur: 'karo' } },
  kitaplik: { ad: 'kitaplik', w: 84, h: 35, ic: [['kitaplik46', 0, 46, 35], ['okumaKoltugu', 49, 20, 18], ['lambader', 70, 14, 18]], zemin: { renk: 2, tur: 'hali' } },
  kitaplikDar: { ad: 'kitaplik', w: 46, h: 35, ic: [['kitaplik46', 0, 46, 35]], zemin: { renk: 2, tur: 'hali' } },
  sunucu: { ad: 'sunucu', w: 88, h: 36, ic: [['sunucu2', 0, 35, 36], ['testTezgahi', 38, 50, 31]], zemin: { renk: 3, tur: 'minder' } },
  sunucuDar: { ad: 'sunucu', w: 35, h: 36, ic: [['sunucu2', 0, 35, 36]], zemin: { renk: 3, tur: 'minder' } },
  cizim: { ad: 'cizim', w: 66, h: 33, ic: [['cizimMasasi', 0, 44, 33], ['fikus', 48, 16, 19]], zemin: { renk: 4, tur: 'hali' } },
  toplanti: { ad: 'toplanti', w: 62, h: 34, ic: [['toplanti62', 0, 62, 34]], zemin: { renk: 1, tur: 'hali' } },
  atari: { ad: 'atari', w: 44, h: 28, ic: [['atari', 0, 20, 28], ['yazici', 23, 20, 18]] },
  yesil: { ad: 'yesil', w: 36, h: 21, ic: [['devetabani', 0, 20, 21], ['pasakilici', 23, 12, 17]] },
  depo: { ad: 'depo', w: 33, h: 12, ic: [['koli', 0, 16, 10], ['cop', 20, 11, 9]] },
  tenis: { ad: 'tenis', w: 62, h: 30, ic: [['masaTenisi', 0, 62, 30]], zemin: { renk: 3, tur: 'hali' } },
  akvaryum: { ad: 'akvaryum', w: 55, h: 32, ic: [['akvaryum', 0, 36, 32], ['armut', 38, 18, 12]] },
  armut: { ad: 'armut', w: 18, h: 12, ic: [['armut', 0, 18, 12]] },
  isik: { ad: 'isik', w: 14, h: 18, ic: [['lambader', 0, 14, 18]] },
  robot: { ad: 'robot', w: 12, h: 8, ic: [['supurge', 0, 12, 8]] },
  dinlenme: { ad: 'dinlenme', w: 62, h: 18, ic: [['okumaKoltugu', 0, 20, 18], ['sehpa', 23, 26, 9], ['pasakilici', 51, 12, 17]], zemin: { renk: 4, tur: 'hali' } },
  bitki: { ad: 'bitki', w: 20, h: 21, ic: [['devetabani', 0, 20, 21]] },
  bitki2: { ad: 'bitki2', w: 12, h: 17, ic: [['pasakilici', 0, 12, 17]] },
  bitki3: { ad: 'bitki3', w: 16, h: 19, ic: [['fikus', 0, 16, 19]] },
}
const SIRA = ['mutfak', 'mutfakDar', 'kitaplik', 'sunucu', 'tenis', 'cizim', 'akvaryum', 'toplanti', 'kitaplikDar', 'atari', 'dinlenme', 'sunucuDar', 'yesil', 'depo']
const DOLGU = ['bitki', 'isik', 'bitki3', 'armut', 'bitki2', 'robot']

/** Bir şeride 4'er kişilik koltuklarla kaç kişi oturur (kolçak 12, ara 8). */
const koltukSay = (en: number, kp: number): number => {
  let t = 0
  let x = 0
  for (;;) { const q = Math.min(4, Math.floor((en - x - 12) / kp)); if (q < 1) return t; t += q; x += q * kp + 20 }
}

type Dene = { k: number; et: 0 | 1 | 2; orta: boolean; yan?: boolean; mw?: number }

export const odaPlan = (g: OdaGirdi): OdaPlan => {
  const bekleyen = g.kisiler.filter(p => p.durum === 'bekliyor')
  const bos = g.kisiler.filter(p => p.durum === 'bos')
  const masali = g.kisiler.filter(p => p.durum !== 'bos')
  const masaN = g.kap?.masa ?? masali.length
  const bosN = g.kap?.koltuk ?? bos.length
  const bekN = g.kap?.banko ?? bekleyen.length
  const dar = g.W < 480
  const adaylar: Dene[] = []
  // sıra tercih sırasıdır: önce büyük figür ve tam yazı, sonra sıklaşma. yan: koltuk son sıranın yanında durur.
  for (const k of [4, 3, 2]) for (const yan of [false, true]) for (const orta of [false, true]) adaylar.push({ k, et: 2, orta, yan })
  for (const yan of [false, true]) for (const orta of [false, true]) adaylar.push({ k: 2, et: 1, orta, yan })
  // 60 kişiden sonra iş yazısı listede okunur
  if (masaN <= 60) for (const orta of [false, true]) adaylar.push({ k: 1, et: 2, orta })
  if (masaN <= 80) for (const mw of [95, 84, 74]) for (const orta of [false, true]) adaylar.push({ k: 1, et: 1, orta, mw })
  for (const mw of [62, 56, 50, 46, 42]) for (const orta of [false, true]) adaylar.push({ k: 1, et: 0, orta, mw })

  const hesap = (d: Dene) => {
    const { k, et, orta } = d
    const [bAd, bIs, bDuvar] = yaziBoyu(k)
    const w = Math.ceil(g.W / k)
    const h = Math.ceil(g.H / k)
    const ic = w - 2 * KENAR
    const on = et === 2 ? Math.ceil((bAd + bIs + 6) / k) : et === 1 ? Math.ceil(16 / k) : 5
    const mw = d.mw ?? Math.max(46, Math.ceil((bAd * 8.6) / k))
    const ara = et ? 4 : 3
    const modulH = UST + MASA_D + on + 2
    const yaziH = Math.ceil((bDuvar + 4.5) / k) + 1
    const nesneMin = 28
    const nesneMax = Math.max(nesneMin, Math.min(40, Math.floor((0.2 * g.H - 18) / k) - 4))
    const patronW = Math.max(66, Math.ceil(116 / k))
    const patronB = patronW + 16
    const kapiB = ic >= patronB + mw + 42 ? 30 : 0
    // danışma bankosu: bekleyen herkes için bir yer, en az bir
    const yer = Math.max(1, Math.floor((ic - patronB - kapiB - 6) / mw))
    const nBanko = Math.max(1, Math.min(yer, bekN))
    const bankoW = nBanko * mw
    const ortaW = ic - patronB - kapiB - bankoW - 14
    const nOrta = orta ? Math.max(0, Math.floor((ortaW + ara) / (mw + ara))) : 0
    const kp = Math.max(34, et ? Math.ceil(84 / k) : 34)
    const kanepeN = Math.max(2, bosN)
    const yan = !!d.yan && bosN <= 3
    const yanEn = yan ? kanepeN * kp + 12 : 0
    const sigan = (en: number) => { let c = 0; for (let n = 1; n < 60; n++) if (n * mw + (n - 1) * ara + Math.floor((n - 1) / 4) * 8 <= en) c = n; return c }
    const sutun = Math.max(1, sigan(ic - 6))
    // koltuk son sıranın yanındaysa o sıraya daha az masa girer
    const sutunSon = yan ? sigan(ic - 6 - yanEn - 10) : sutun
    const D = Math.max(masaN, Math.min(4, yan && masaN <= sutunSon ? sutunSon : sutun))
    const kalanD = Math.max(0, D - nOrta)
    const satirMin = yan && !sutunSon ? 99 : Math.ceil((kalanD + sutun - sutunSon) / sutun)
    // kanepe
    const kanepeSira = Math.max(1, koltukSay(ic - 13, kp))
    const kanepeSatir = yan ? 0 : Math.ceil(kanepeN / kanepeSira)
    const cH = Math.max(39, UST + 8 + on + 4)
    // duvar kalemleri tek sıraya sığıyor mu?
    const D1 = duvarKur(g, k, ic, nesneMin)
    const panoH = D1.pano ? panoBoy(k) + yaziH + 7 : 0
    const aUst = 30
    const aH = aUst + MASA_D + on + 2
    const top = (satir: number) => nesneMin + yaziH + 8 + aH + 4 + panoH + satir * (modulH + 3) + kanepeSatir * (cH + 2) + ALT
    return { ...d, w, h, ic, on, mw, ara, modulH, yaziH, nesneMin, nesneMax, patronW, patronB, kapiB, nBanko, bankoW, ortaW, nOrta, sutun, D, kalanD, satirMin, sutunSon, kp, kanepeSira, kanepeN, kanepeSatir, cH, D1, panoH, aUst, aH, top, yan, yanEn }
  }
  type Hesap = ReturnType<typeof hesap>
  let s: Hesap | undefined
  for (const d of adaylar) {
    const q = hesap(d)
    const pay = dar && d.k <= 2 ? 1.75 : 1
    if (q.ic < q.patronB + q.bankoW + 4) continue
    if (q.top(q.satirMin) <= q.h * pay) { s = q; break }
  }
  s ??= hesap({ k: 1, et: 0, orta: false, mw: 42 })
  const { k, et, w, ic, on, mw, ara, modulH, yaziH, sutun, D, kp, cH } = s

  // ---------------------------------------------------------------- satır sayısı ve boş yerin paylaşımı
  let satir = s.satirMin
  const ideal = Math.max(3, Math.round(sutun * (et ? 0.7 : 0.86)))
  while (satir < Math.ceil(s.kalanD / ideal) && s.top(satir + 1) <= s.h) satir++
  let kalan = Math.max(0, s.h - s.top(satir))
  let nesneH = s.nesneMin
  const buyut = Math.min(kalan, s.nesneMax - nesneH)
  nesneH += buyut
  kalan -= buyut
  const duvarH = nesneH + yaziH + 8
  // fazla boy: yeni bölge bandı
  let ekBant = 0
  while (kalan >= 50 && ekBant < 4) { ekBant++; kalan -= 41 }
  // orta fazlalık: alçak eşyalı bir dinlenme şeridi
  const alcakBant = !ekBant && kalan >= 28
  if (alcakBant) kalan -= 25
  const boslukSay = 2 + satir + s.kanepeSatir + ekBant + (s.panoH ? 1 : 0) + (alcakBant ? 1 : 0)
  const pay = Math.floor(kalan / boslukSay)
  let artan = kalan - pay * boslukSay
  const al = () => { if (artan > 0) { artan--; return pay + 1 } return pay }

  const yerler: Yer[] = []
  const esyalar: Esya[] = []
  const halilar: Hali[] = []
  const kanepeler: OdaPlan['kanepeler'] = []
  const bankolar: OdaPlan['bankolar'] = []
  const x0 = KENAR
  const x1 = w - KENAR

  // ---------------------------------------------------------------- modül kuyruğu
  const kuyruk = [...SIRA]
  let dolguNo = 0
  const kullanilan = new Set<string>()
  const cek = (en: number, boy: number, yalniz?: readonly string[]): Modul | undefined => {
    for (const a of yalniz ?? kuyruk) {
      const m = MODUL[a]!
      if (kullanilan.has(m.ad) || m.w > en || m.h > boy) continue
      kullanilan.add(m.ad)
      return m
    }
    return undefined
  }
  const koy = (m: Modul, x: number, taban: number) => {
    if (m.zemin) halilar.push({ x: x - 4, y: taban - Math.min(m.h, 26) + (m.zemin.tur === 'karo' ? -4 : 2), w: m.w + 8, h: Math.min(m.h, 26) + (m.zemin.tur === 'karo' ? 8 : 2), renk: m.zemin.renk, tur: m.zemin.tur })
    for (const [ad, dx, ew, eh] of m.ic) esyalar.push({ ad, x: x + dx, y: taban, w: ew, h: eh, no: esyalar.length })
  }
  const ikinciTur = ['kitaplikDar', 'dinlenme', 'toplanti', 'akvaryum', 'cizim', 'atari']
  const dolgu = () => MODUL[DOLGU[dolguNo++ % DOLGU.length]!]!
  /** Bir şeridi modüllerle doldurur; modül kalmadıysa duvar dibine küçük bir küme koyar, gerisi açık zemindir. */
  const doldur = (a: number, b: number, taban: number, boy: number, yalniz?: readonly string[]) => {
    const secim: Modul[] = []
    let en = b - a
    for (;;) {
      let m = cek(en - 8, boy, yalniz)
      if (!m && !yalniz && en >= 70 && boy >= 30) {
        const i = ikinciTur.findIndex(q => MODUL[q]!.w <= en - 8 && MODUL[q]!.h <= boy)
        if (i >= 0) m = MODUL[ikinciTur.splice(i, 1)[0]!]
      }
      if (!m) break
      secim.push(m)
      en -= m.w + 10
      if (yalniz) break
    }
    if (!secim.length) {
      const solda = a <= x0 + 1
      let x = solda ? a + 6 : b - 6
      for (let i = 0; i < 3; i++) {
        const m = dolgu()
        if ((solda ? b - x : x - a) < m.w + 5 || m.h > boy) break
        if (!solda) x -= m.w
        koy(m, x, taban - (i % 2) * 3)
        x += solda ? m.w + 5 : -5
      }
      return
    }
    for (let i = Math.min(secim.length + 1, Math.floor(en / 30)); i > 0; i--) {
      const m = dolgu()
      if (m.h > boy) continue
      if (i % 2) secim.push(m)
      else secim.unshift(m)
    }
    const top = secim.reduce((t, m) => t + m.w, 0)
    const bosluk = (b - a - top) / (secim.length + 1)
    let x = a + bosluk
    for (const m of secim) { koy(m, Math.round(x), taban); x += m.w + bosluk }
  }

  // ---------------------------------------------------------------- A bandı: patron, orta, danışma ve kapı
  let y = duvarH + al()
  const aY = y + s.aUst
  const px = x0 + 7
  yerler.push({ tur: 'patron', x: px, y: aY, w: s.patronW, sira: -1 })
  halilar.push({ x: x0 + 1, y: aY - 17, w: s.patronW + 12, h: 17 + MASA_D + on + 8, renk: 0, tur: 'hali' })
  const bx = x1 - s.kapiB - 2 - s.bankoW
  bankolar.push({ x: bx, y: aY, w: s.bankoW, n: s.nBanko })
  halilar.push({ x: bx - 4, y: aY - 15, w: s.bankoW + 8 + s.kapiB, h: 15 + MASA_D + on + 7, renk: 0, tur: 'kapi' })
  if (g.kap) for (let i = 0; i < s.nBanko; i++) yerler.push({ tur: 'banko', x: bx + i * mw, y: aY, w: mw, sira: i })
  else bekleyen.slice(0, s.nBanko).forEach((p, i) => yerler.push({ tur: 'banko', kisi: p, x: bx + i * mw, y: aY, w: mw, sira: i }))
  const kayan = dar || s.top(satir) > s.h
  const onem = (p: OdaKisi) => (p.durum === 'bekliyor' && !bekleyen.slice(0, s!.nBanko).includes(p) ? 0 : p.durum === 'takildi' ? 1 : 2)
  const oturan = kayan ? [...masali].sort((a, b) => onem(a) - onem(b)) : [...masali]
  const bankoda = new Set(bekleyen.slice(0, s.nBanko).map(p => p.id))
  let no = 0
  const otur = (x: number, yy: number) => {
    const p = g.kap ? undefined : oturan[no]
    yerler.push(p ? { tur: bankoda.has(p.id) ? 'ayrilmis' : 'masa', kisi: p, x, y: yy, w: mw, sira: no } : { tur: 'bosMasa', x, y: yy, w: mw, sira: no })
    no++
  }
  const ortaA = px + s.patronW + 9
  const ortaB = bx - 5
  if (s.nOrta) {
    const n = Math.min(s.nOrta, D)
    const tw = n * mw + (n - 1) * ara
    const ox = Math.round((ortaA + ortaB - tw) / 2)
    halilar.push({ x: ox - 4, y: aY - 13, w: tw + 8, h: 13 + MASA_D + on + 5, renk: 3, tur: 'hali' })
    for (let i = 0; i < n; i++) otur(ox + i * (mw + ara), aY)
  } else if (ortaB - ortaA >= 24) {
    const taban = aY + MASA_D + on + 2
    if (ortaB - ortaA >= 54 && s.yan) doldur(ortaA, ortaB, taban, 38, ['mutfak', 'mutfakDar'])
    else if (ortaB - ortaA >= 74) doldur(ortaA, ortaB, taban, 38, ['toplanti'])
    else doldur(ortaA, ortaB, taban, 38, [])
  }
  y = aY + MASA_D + on + 2 + 4

  // ---------------------------------------------------------------- dar panelde ikinci pano
  let pano: OdaPlan['pano']
  if (alcakBant) { y += al() + 1; doldur(x0, x1, y + 23, 21); y += 24 }
  if (s.D1.pano) { y += al(); pano = { y, kalemler: s.D1.pano }; y += s.panoH }

  let oturanBos = 0
  const koltukKoy = (x: number, sy: number, q: number) => {
    const en = q * kp + 12
    kanepeler.push({ x, y: sy, w: en })
    halilar.push({ x: x - 3, y: sy - 8, w: en + 6, h: 8 + on + 16, renk: 2, tur: 'hali' })
    for (let j = 0; j < q; j++) { const p = g.kap ? undefined : bos[oturanBos]; if (p || g.kap) yerler.push({ tur: 'kanepe', kisi: p, x: x + 6 + j * kp, y: sy, w: kp, sira: oturanBos }); oturanBos++ }
    return en
  }
  // ---------------------------------------------------------------- B: çalışma adaları
  const sonda = Math.min(s.sutunSon, Math.ceil(s.kalanD / satir))
  const satirda = (r: number) => {
    if (satir === 1) return s!.kalanD
    if (s!.yan) return r === satir - 1 ? sonda : Math.floor((s!.kalanD - sonda) / (satir - 1)) + (r < (s!.kalanD - sonda) % (satir - 1) ? 1 : 0)
    return Math.floor(s!.kalanD / satir) + (r < s!.kalanD % satir ? 1 : 0)
  }
  for (let r = 0; r < satir; r++) {
    y += al() + 3
    const n = satirda(r)
    const yy = y + UST
    const taban = yy + MASA_D + on + 2
    const buyuk = et === 0 ? 6 : 4
    // adalar: en çok 4 kişilik, sıra değiştikçe büyük ada yer değiştirir
    const adet = Math.max(1, Math.ceil(n / buyuk))
    const ada = Array.from({ length: adet }, (_, i) => Math.floor(n / adet) + (i < n % adet ? 1 : 0))
    if (r % 2) ada.reverse()
    const net = n * mw + (n - adet) * ara
    const enDar = net + (adet - 1) * 12
    const bosEn = ic - 4 - enDar
    const kanepeli = s.yan && r === satir - 1
    const yanBolge = bosEn >= 30 || kanepeli
    const solda = kanepeli || !(r % 2)
    let gx: number
    let aradaki: number
    if (yanBolge) { aradaki = 12; gx = solda ? x0 + 6 : x1 - 6 - enDar } else {
      aradaki = adet > 1 ? Math.min(20, 12 + Math.floor((bosEn - 4) / adet)) : 0
      gx = x0 + Math.max(3, Math.round((ic - net - (adet - 1) * aradaki) / 2))
    }
    ada.forEach((q, i) => {
      const en = q * mw + (q - 1) * ara
      halilar.push({ x: gx - 4, y: yy - 13, w: en + 8, h: 13 + MASA_D + on + 5, renk: (r * 2 + i + 1) % 5, tur: 'hali' })
      for (let j = 0; j < q; j++) otur(gx + j * (mw + ara), yy)
      if (i < adet - 1) esyalar.push({ ad: 'bolme', x: gx + en + Math.round((aradaki - 8) / 2), y: taban, w: 8, h: MASA_D + on + 10, no: r + i })
      gx += en + aradaki
    })
    if (kanepeli) {
      const kx = x1 - 6 - s.yanEn
      koltukKoy(kx, yy + 1, Math.max(2, bosN))
      doldur(x0 + 6 + enDar + 6, kx - 2, taban, modulH - 2)
    } else if (yanBolge) { const yol = bosEn >= 78 ? 20 : 6; if (solda) doldur(x0 + 6 + enDar + yol, x1, taban, modulH - 2); else doldur(x0, x1 - 6 - enDar - yol, taban, modulH - 2) }
    y = taban
  }

  // ---------------------------------------------------------------- C: koltuklar, mutfak, kitaplık
  for (let r = 0; r < s.kanepeSatir; r++) {
    y += al() + 2
    const taban = y + cH - 2
    let n = Math.min(s.kanepeSira, s.kanepeN - oturanBos)
    let x = x0 + 5 + (r % 2 ? 6 : 0)
    while (n > 0) {
      const q = Math.min(n, 4, Math.floor((x1 - 2 - x - 12) / kp))
      if (q < 1) break
      const en = q * kp + 12
      koltukKoy(x, taban - (8 + on + 2), q)
      x += en + 8
      n -= q
    }
    doldur(x - 2, x1, taban, cH)
    y = taban
  }
  for (let r = 0; r < ekBant; r++) {
    y += al() + 2
    const taban = y + 39
    doldur(x0, x1, taban, 39)
    y = taban
  }

  const h = Math.max(s.h, y + ALT)
  const D1 = duvarKur(g, k, ic, nesneH)
  return {
    k, w, h, W: g.W, H: Math.max(g.H, h * k), etiket: et, on, nesneH, duvarH, yaziH,
    duvar: D1.duvar, ...(pano ? { pano: { y: pano.y, kalemler: D1.pano ?? pano.kalemler } } : {}),
    yerler, esyalar, halilar, kanepeler, bankolar,
  }
}

// ---------------------------------------------------------------- duvar: genişliği yazısı belirler
type Taslak = { tur: DuvarKalem['tur']; w: number; yazi: readonly string[] }
const duvarKur = (g: OdaGirdi, k: number, ic: number, _nesneH: number): { duvar: DuvarKalem[]; pano?: DuvarKalem[] } => {
  const b = yaziBoyu(k)[2]
  const en = (s: string) => Math.ceil((yaziEn(s, b, true) + 5) / k)
  const uclu = (a: readonly [string, string, string]) => Math.ceil((a.reduce((t, s) => t + yaziEn(s, b, true), 0) + 26) / k)
  const Y = g.yazi
  const hafta = Y.hafta
  const uz = (l: readonly string[], sinir: number) => l.find(s => en(s) <= sinir) ?? l[l.length - 1]!
  const pencere: Taslak = { tur: 'pencere', w: Math.max(k >= 3 ? 34 : 38, en(Y.pencere)), yazi: [Y.pencere] }
  const sebil: Taslak = { tur: 'sebil', w: Math.max(16, en(Y.baglam)), yazi: [Y.baglam] }
  const kapi: Taslak = { tur: 'kapi', w: 28, yazi: [] }
  const tahta: Taslak | undefined = Y.plan ? { tur: 'tahta', w: Math.max(k >= 3 ? 28 : 32, en(Y.plan)), yazi: [Y.plan] } : undefined
  const erz = (sinir: number): Taslak => { const s = uz(Y.hak, sinir); return { tur: 'erzak', w: Math.max(42, en(s)), yazi: [s] } }
  const ciz = (sinir: number): Taslak => { const u = hafta.find(a => uclu(a) <= sinir) ?? hafta[hafta.length - 1]!; return { tur: 'cizelge', w: Math.max(56, uclu(u)), yazi: u } }
  const G = 3
  const yerlestir = (l: readonly Taslak[], sinir: number): DuvarKalem[] => {
    const top = l.reduce((t, q) => t + q.w, 0)
    const bosluk = (sinir - top) / (l.length + 1)
    let x = KENAR + bosluk
    let no = 0
    return l.map(q => { const r = { ...q, x: Math.round(x), no: no++ }; x += q.w + bosluk; return r })
  }
  const top = (l: readonly (Taslak | undefined)[]) => l.reduce((t, q) => t + (q ? q.w + G : 0), G)
  const kisa = ciz(0)
  const tek = [pencere, tahta, kisa, sebil, erz(0), kapi]
  if (top(tek) > ic) {
    const e = erz(ic - top([pencere, sebil, kapi]) - G)
    const p = (tahta ? [tahta] : [])
    // panonun sağında geçit kalır
    const ip = ic - PANO_GECIT
    const c = ciz(ip - top(p) - G - 6)
    return { duvar: yerlestir([pencere, sebil, e, kapi], ic), pano: yerlestir([...p, { ...c, w: Math.max(c.w, Math.min(150, ip - top(p) - G - 6)) }], ip) }
  }
  // bol duvar: önce uzun yazılar, sonra saat, pencere, tablo, raf
  let bos = ic - top(tek)
  // önce çizelgenin üç yazısı da görünsün, sonra hakkın uzun adı, sonra çizelgenin uzun yazısı
  const uc = hafta.filter(a => a[0]).at(-1)
  const c1 = ciz(Math.min(kisa.w + bos, uc ? Math.max(56, uclu(uc)) : 56))
  bos -= c1.w - kisa.w
  const e = erz(42 + bos)
  bos -= e.w - erz(0).w
  const c0 = ciz(c1.w + Math.max(0, bos))
  bos -= c0.w - c1.w
  const buyu = Math.max(0, Math.min(150 - c0.w, Math.floor(bos * 0.3)))
  const c = { ...c0, w: c0.w + buyu }
  bos -= buyu
  const sol: Taslak[] = [pencere]
  const orta: Taslak[] = []
  const sag: Taslak[] = []
  const ek = (t: Taslak, nereye: Taslak[]) => { if (bos >= t.w + G + 2) { nereye.push(t); bos -= t.w + G; return true } return false }
  ek({ tur: 'saat', w: Math.max(15, en(Y.saat)), yazi: [Y.saat] }, orta)
  const pen = { ...pencere, yazi: [] as string[] }
  const dizi: [Taslak, Taslak[]][] = [[pen, orta], [{ tur: 'tablo', w: 16, yazi: [] }, sol], [{ tur: 'sarmasik', w: 14, yazi: [] }, sag], [pen, sag], [{ tur: 'raf', w: 25, yazi: [] }, sol], [pen, sol], [{ tur: 'tablo', w: 16, yazi: [] }, sag], [pen, orta], [{ tur: 'raf', w: 25, yazi: [] }, sag], [pen, sag], [{ tur: 'tablo', w: 16, yazi: [] }, orta], [pen, sol], [pen, orta], [pen, sag]]
  for (const [t, n] of dizi) ek(t, n)
  return { duvar: yerlestir([...sol, ...(tahta ? [tahta] : []), c, ...orta, sebil, e, ...sag, kapi], ic) }
}

/** Kurulu odaya kişileri yerleştirir: `yer` kişinin masa, koltuk ve banko numarasını söyler. */
export const oturt = (plan: OdaPlan, kisiler: readonly OdaKisi[], yer: (id: string) => { masa?: number; koltuk?: number; banko?: number } | undefined): OdaPlan => {
  const masa = new Map<number, OdaKisi>()
  const koltuk = new Map<number, OdaKisi>()
  const banko = new Map<number, OdaKisi>()
  const ayrilan = new Set<number>()
  for (const p of kisiler) {
    const q = yer(p.id)
    if (q?.masa !== undefined) masa.set(q.masa, p)
    if (q?.koltuk !== undefined) koltuk.set(q.koltuk, p)
    if (q?.banko !== undefined) { banko.set(q.banko, p); if (q.masa !== undefined) ayrilan.add(q.masa) }
  }
  const yerler = plan.yerler.map((q): Yer => {
    if (q.tur === 'patron') return q
    const p = (q.tur === 'banko' ? banko : q.tur === 'kanepe' ? koltuk : masa).get(q.sira)
    if (q.tur === 'banko' || q.tur === 'kanepe') return p ? { ...q, kisi: p } : q
    return p ? { ...q, kisi: p, tur: ayrilan.has(q.sira) ? 'ayrilmis' : 'masa' } : { ...q, tur: 'bosMasa' }
  })
  return { ...plan, yerler }
}

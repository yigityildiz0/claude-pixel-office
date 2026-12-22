// Kim nerede oturur ve nasıl yürür. Kişinin masası numarasıyla sabittir; yeri değişen kapıdan, koridordan ve
// masaların arasından yürür. Hiç kimse bir yerden ötekine sıçramaz: hedef yolda değişirse bulunduğu noktadan döner.
import { MASA_UST } from './oda-esya'
import { KENAR, PANO_GECIT, odaPlan, oturt } from './oda-plan'
import type { Kapasite, OdaGirdi, OdaKisi, OdaPlan } from './oda-plan'
import type { MaskotAdi } from './maskot-ortak'

export type Yon = 'on' | 'arka' | 'sag' | 'sol'
/** Yolun düz bir parçası. `k`: bulunduğu koridor; `z`: çizim sırası (önündeki masa onu örter). */
export type Parca = { x0: number; y0: number; x1: number; y1: number; t0: number; t1: number; z: number; k: number; yon: Yon; molada?: true }
export type YerAdi = { tur: 'masa' | 'koltuk' | 'banko'; no: number }
export type KisiYeri = YerAdi & {
  /** Bankoya geçse de kendisine ayrılı duran masa. */
  masa?: number
  /** İşe alınma sırası: kimliği değişse de aynı kişidir. */
  n: number
  maskot: MaskotAdi
  yol?: Parca[]
  /** Yola çıkana dek durduğu yer. */
  eski?: YerAdi
  bosAt?: number
  /** Yol bir gezintidir: başlayana dek kişi yerinde, bitince yine yerindedir. */
  gezi?: true
}
export type Giden = { maskot: MaskotAdi; yol: Parca[]; eski?: YerAdi; n: number }
export type OdaBellek = {
  /** Bu hâlin anı. */
  at: number
  kap: Kapasite
  /** Oda bu andan beri gereğinden büyük. */
  azAt?: number
  boyut: string
  /** Eşyanın yerini belirleyen her şey; değişince oda yeniden dizilmiş demektir. */
  yapi: string
  kur: OdaPlan
  plan: OdaPlan
  kisi: ReadonlyMap<string, KisiYeri>
  giden: ReadonlyMap<string, Giden>
  /** Kapıdan son girenin anı. */
  kapi: number
  /** Oda yeniden dizildi: eşya eski yerinden kayar. */
  dizildi?: { at: number; eski: ReadonlyMap<string, readonly [number, number]>; /** Duvar olduğu gibi kaldı. */ duvar: boolean }
}
/** Odaya giren kişi: `yeni` ilk karede de kapıdan girer; `bosta` koltuğa geçebilir. */
export type OdaGelen = OdaKisi & { n: number; yeni?: boolean; bosta?: boolean }

// ---------------------------------------------------------------- büyüklük basamakları
const MASA_BASAMAK = [4, 6, 8, 10, 12, 15, 18, 22, 26, 30, 36, 42, 50, 60, 70, 80, 100, 120, 150, 180, 220, 260, 300]
const KOLTUK_BASAMAK = [2, 3, 4, 6, 8, 10, 12, 16, 20, 26, 32, 40, 50, 64, 80, 100, 130, 160, 200, 250, 300]
const BANKO_BASAMAK = [1, 2, 3, 4, 6, 8]
const basamak = (l: readonly number[], n: number): number => l.find(q => q >= n) ?? Math.ceil(n / 50) * 50
export const kapasiteOf = (masa: number, koltuk: number, banko: number): Kapasite => ({ masa: basamak(MASA_BASAMAK, masa), koltuk: basamak(KOLTUK_BASAMAK, koltuk), banko: Math.min(8, basamak(BANKO_BASAMAK, banko)) })
/** Oda bu kadar süre büyük kalırsa küçülür. */
export const AZ_MS = 60_000
/** Odaya bu kadar bakılmadıysa (kapalı panel, uyku) arada olanlar yürüyüşle oynatılmaz: herkes yerindedir. */
export const ARA_MS = 120_000
/** Saat bundan çok geri alındıysa saklanan anların hiçbiri geçerli değildir. */
export const GERI_MS = 2000
/** Boşta kalan bu kadar sonra koltuğa geçer. */
export const KOLTUK_MS = 15_000
export const DIZ_MS = 700
/** Kapıdan art arda girenlerin arası: öndeki kendi eni kadar uzaklaşır. */
export const SIRA_MS = 520
/** Aynı anda en çok bu kadar kişi yürür; kalanı sırası gelene dek yerinde durur. */
export const YURUYEN = 16
/** Sanat pikseli/ms; hiçbir yürüyüş bu süreyi aşmaz. */
const HIZ = 0.072
export const YOL_MS = 6000
const YARIM = 13

// ---------------------------------------------------------------- koridorlar
export type Kat = { ky: number; taban: number; engel: (readonly [number, number])[] }
const KATLAR = new WeakMap<OdaPlan, Kat[]>()
export const katlar = (p: OdaPlan): Kat[] => {
  const v = KATLAR.get(p)
  if (v) return v
  const on = MASA_UST + p.on + 2
  const l: { y: number; taban: number; e: [number, number] }[] = [
    ...p.yerler.filter(q => q.tur !== 'banko' && q.tur !== 'kanepe').map(q => ({ y: q.y, taban: q.y + on, e: [q.x, q.x + q.w] as [number, number] })),
    ...p.bankolar.map(q => ({ y: q.y, taban: q.y + on, e: [q.x, q.x + q.w] as [number, number] })),
    ...p.kanepeler.map(q => ({ y: q.y, taban: q.y + 9 + p.on, e: [q.x, q.x + q.w] as [number, number] })),
  ].sort((a, b) => a.y - b.y)
  const out: (Kat & { y: number })[] = []
  for (const q of l) {
    const son = out[out.length - 1]
    if (son && q.y - son.y < 8) { son.engel.push(q.e); son.taban = Math.max(son.taban, q.taban) } else out.push({ y: q.y, ky: q.y - 2, taban: q.taban, engel: [q.e] })
  }
  if (p.pano) {
    const alt = p.pano.y + (p.k === 1 ? 38 : 29) + p.yaziH + 5
    out.push({ y: alt - 5, ky: alt - 6, taban: alt, engel: [[KENAR + 1, p.w - KENAR - 1 - PANO_GECIT]] })
    out.sort((a, b) => a.y - b.y)
  }
  out.push({ y: p.h - 5, ky: p.h - 7, taban: p.h - 5, engel: [] })
  // eşya, tabanının düştüğü sıraya aittir
  for (const e of p.esyalar) {
    const i = out.findIndex((q, j) => e.y <= (out[j + 1]?.ky ?? p.h) - 2)
    if (i >= 0 && i < out.length - 1) out[i]!.engel.push([e.x, e.x + e.w])
  }
  KATLAR.set(p, out)
  return out
}
/** Sırayı geçmek için en açık yer: masaya az değer, yolu az uzatır. */
export const gecit = (p: OdaPlan, k: number, xa: number, xb: number): number => {
  const e = katlar(p)[k]!.engel
  const adim = p.w > 500 ? 3 : 2
  let en = Infinity
  let v = p.w / 2
  for (let x = KENAR + YARIM; x <= p.w - KENAR - YARIM; x += adim) {
    let c = (Math.abs(x - xa) + Math.abs(x - xb)) * 0.13
    for (const [a, b] of e) {
      const ic = Math.min(x + 9, b) - Math.max(x - 9, a)
      if (ic > 0) c += ic * 5
      const dis = Math.min(x + YARIM, b) - Math.max(x - YARIM, a)
      if (dis > 0) c += dis * 1.5
    }
    if (c < en) { en = c; v = x }
  }
  return v
}

export type Konum = { k: number; x: number; y: number }
export const kapiKonum = (p: OdaPlan): Konum => {
  const q = p.duvar.find(d => d.tur === 'kapi')!
  return { k: 0, x: q.x + Math.floor(q.w / 2), y: p.duvarH + 1 }
}
export const yerKonum = (p: OdaPlan, y: YerAdi): Konum => {
  const q = p.yerler.find(d => (d.sira === y.no && (y.tur === 'masa' ? d.tur === 'masa' || d.tur === 'bosMasa' || d.tur === 'ayrilmis' : y.tur === 'koltuk' ? d.tur === 'kanepe' : d.tur === 'banko')))
  if (!q) return kapiKonum(p)
  const l = katlar(p)
  const k = l.findIndex(d => Math.abs(d.ky + 2 - q.y) < 8)
  return { k: Math.max(0, k), x: q.x + Math.floor(q.w / 2), y: l[Math.max(0, k)]!.ky }
}

type Duz = Omit<Parca, 't0' | 't1'>
/** a → b yolunun düz parçaları. */
export const rota = (p: OdaPlan, a: Konum, b: Konum): Duz[] => {
  const l = katlar(p)
  const out: Duz[] = []
  let { k, x, y } = a
  const git = (x1: number, y1: number, z: number, kk: number) => {
    if (Math.abs(x1 - x) + Math.abs(y1 - y) < 0.5) { x = x1; y = y1; return }
    const yon: Yon = Math.abs(x1 - x) > Math.abs(y1 - y) ? (x1 > x ? 'sag' : 'sol') : y1 > y ? 'on' : 'arka'
    out.push({ x0: x, y0: y, x1, y1, z, k: kk, yon })
    x = x1
    y = y1
  }
  const K = (i: number) => l[i]!
  // sıranın tam arasında kalan önce oradan çıkar
  if (y > K(k).ky + 0.5) {
    if (b.k > k) { git(x, K(k).taban, K(k).taban - 0.5, k); k++ } else git(x, K(k).ky, K(k).taban - 0.5, k)
  }
  while (k < b.k) {
    const g = gecit(p, k, x, b.x)
    if (Math.abs(g - x) > 0.5) { git(x, K(k).ky, K(k).ky, k); git(g, y, K(k).ky, k) }
    git(x, K(k).ky, K(k).ky, k)
    git(x, K(k).taban, K(k).taban - 0.5, k)
    k++
    git(x, k === b.k ? Math.max(y + 1, Math.min(K(k).ky, b.y)) : K(k).ky, K(k).ky, k)
  }
  while (k > b.k) {
    const g = gecit(p, k - 1, x, b.x)
    git(g, y, K(k).ky, k)
    git(x, K(k - 1).taban, K(k).ky, k)
    k--
    git(x, K(k).ky, K(k).taban - 0.5, k)
  }
  // aynı koridorda: yatay yol masalara yakın çizgide
  if (b.y > y) { git(x, b.y, K(k).ky, k); git(b.x, b.y, K(k).ky, k) } else { git(b.x, y, K(k).ky, k); git(b.x, b.y, K(k).ky, k) }
  return out
}
const uzunluk = (l: readonly Duz[]): number => l.reduce((t, q) => t + Math.abs(q.x1 - q.x0) + Math.abs(q.y1 - q.y0), 0)
/** Yolu saate bağlar: sabit hız, en uzun yolda biraz hızlı. */
export const zamanla = (l: readonly Duz[], at: number): Parca[] => {
  const hiz = Math.max(HIZ, uzunluk(l) / YOL_MS)
  let t = at
  return l.map(q => { const s = (Math.abs(q.x1 - q.x0) + Math.abs(q.y1 - q.y0)) / hiz; const r = { ...q, t0: Math.round(t), t1: Math.round(t + s) }; t += s; return r })
}
export const bitisi = (l: readonly Parca[] | undefined): number => l?.[l.length - 1]?.t1 ?? 0
export const baslangici = (l: readonly Parca[] | undefined): number => l?.[0]?.t0 ?? 0
/** O andaki yer: yola çıkmadıysa ya da vardıysa yok. */
export const konumAt = (l: readonly Parca[] | undefined, t: number): Konum | undefined => {
  if (!l?.length || t < l[0]!.t0 || t >= bitisi(l)) return undefined
  const q = l.find(d => t < d.t1) ?? l[l.length - 1]!
  const u = q.t1 > q.t0 ? Math.min(1, Math.max(0, (t - q.t0) / (q.t1 - q.t0))) : 1
  return { k: q.k, x: q.x0 + (q.x1 - q.x0) * u, y: q.y0 + (q.y1 - q.y0) * u }
}
/** Başka ölçüye kurulan odada aynı yerin karşılığı. */
const tasi = (c: Konum, a: OdaPlan, b: OdaPlan): Konum => {
  const la = katlar(a)
  const lb = katlar(b)
  const k = Math.min(c.k, lb.length - 1)
  const f = la[c.k]
  const x = Math.max(KENAR + YARIM, Math.min(b.w - KENAR - YARIM, (c.x / a.w) * b.w))
  return { k, x: Math.round(x), y: f && k === c.k && c.y > f.ky + 0.5 ? Math.min(lb[k]!.taban - 1, lb[k]!.ky + (c.y - f.ky)) : lb[k]!.ky }
}

// ---------------------------------------------------------------- yer tutma
const anahtar = (y: YerAdi): string => y.tur.charAt(0) + y.no
const ayni = (a: YerAdi, b: YerAdi): boolean => a.tur === b.tur && a.no === b.no
const yapiOf = (p: OdaPlan): string => `${p.k},${p.w},${p.h},${p.on};` + p.yerler.map(q => `${q.x},${q.y},${q.w}`).join(';') + '|' + p.esyalar.map(e => `${e.ad}${e.x},${e.y}`).join(';')

let kurulan: { imza: string; plan: OdaPlan } | undefined
/** Boş oda: ölçü, kapasite ve duvar yazıları aynıysa aynı nesnedir. */
export const odaKur = (g: Omit<OdaGirdi, 'kisiler' | 'patron'>, kap: Kapasite): OdaPlan => {
  const imza = JSON.stringify([g.W, g.H, kap, g.yazi])
  if (kurulan?.imza !== imza) kurulan = { imza, plan: odaPlan({ ...g, patron: { ad: '', is: '', maskot: 'claude', durum: 'bos' }, kisiler: [], kap }) }
  return kurulan.plan
}

/** `kapaliydi`: önceki hâlden beri panel kapalıydı. */
export const ilerlet = (gecen: OdaBellek | undefined, g: Omit<OdaGirdi, 'kisiler' | 'patron' | 'kap'>, gelenler: readonly OdaGelen[], now: number, hareket = true, kapaliydi = false): OdaBellek => {
  const once = gecen && now < gecen.at - GERI_MS ? undefined : gecen
  const bakilmadi = once !== undefined && (kapaliydi || now - once.at > ARA_MS)
  const eski = once?.kisi ?? new Map<string, KisiYeri>()
  const burada = new Set(gelenler.map(p => p.id))
  // kimliği değişen: aynı sırayla işe alınmış, bu karede kaybolmuş kişi
  const devir = new Map<string, KisiYeri>()
  const devreden = new Set<string>()
  for (const p of gelenler) {
    if (eski.has(p.id) || p.n < 0) continue
    for (const [id, y] of eski) if (y.n === p.n && !burada.has(id) && !devreden.has(id)) { devir.set(p.id, y); devreden.add(id); break }
  }
  const onceki = (id: string): KisiYeri | undefined => eski.get(id) ?? devir.get(id)
  // giden geri döndüyse yoldan döner
  const donen = (p: OdaGelen): Giden | undefined => { const q = once?.giden.get(p.id); return q && bitisi(q.yol) > now ? q : undefined }

  // ---- kim ne istiyor
  const kisi = new Map<string, KisiYeri>()
  const bosAt = (p: OdaGelen) => (p.bosta ? (onceki(p.id)?.bosAt ?? (once && !bakilmadi ? now : now - KOLTUK_MS)) : undefined)
  const koltukta = (p: OdaGelen) => { const t = bosAt(p); return t !== undefined && now - t >= KOLTUK_MS }
  const bekleyen = gelenler.filter(p => p.durum === 'bekliyor')
  const nKoltuk = gelenler.filter(koltukta).length
  // ---- odanın büyüklüğü
  const gerek = kapasiteOf(gelenler.length - nKoltuk, nKoltuk, bekleyen.length)
  const boyut = `${g.W}x${g.H}`
  let kap = gerek
  let azAt: number | undefined
  if (once && once.boyut === boyut) {
    const o = once.kap
    const buyuk: Kapasite = { masa: Math.max(o.masa, gerek.masa), koltuk: Math.max(o.koltuk, gerek.koltuk), banko: Math.max(o.banko, gerek.banko) }
    const az = buyuk.masa > gerek.masa || buyuk.koltuk > gerek.koltuk || buyuk.banko > gerek.banko
    azAt = az ? (once.azAt ?? now) : undefined
    const yururken = [...eski.values(), ...once.giden.values()].some(y => bitisi(y.yol) > now)
    // biri tam o anda kalkıyorsa oda onu bekler: kalktığı masa ayağının altından gitmez
    const kalkan = [...eski.keys()].some(id => !burada.has(id))
    if (az && now - (azAt as number) >= AZ_MS && !yururken && !kalkan) azAt = undefined
    else kap = buyuk
  }
  const kur = odaKur(g, kap)
  const nBanko = kur.bankolar[0]?.n ?? 1

  // ---- numaralar: herkes yerini korur, yeni gelen boş en küçük numarayı alır
  const dolu = { masa: new Set<number>(), koltuk: new Set<number>(), banko: new Set<number>() }
  // sırası gelmediği için hâlâ oturan giden, yerini bırakmış sayılmaz
  for (const q of once?.giden.values() ?? []) if (q.eski && baslangici(q.yol) > now) dolu[q.eski.tur].add(q.eski.no)
  const al = (tur: 'masa' | 'koltuk' | 'banko'): number => { let i = 0; while (dolu[tur].has(i)) i++; dolu[tur].add(i); return i }
  const tut = (tur: 'masa' | 'koltuk' | 'banko', no: number | undefined, sinir: number): number | undefined => {
    if (no === undefined || no >= sinir || dolu[tur].has(no)) return undefined
    dolu[tur].add(no)
    return no
  }
  const yerler = new Map<string, { masa?: number; koltuk?: number; banko?: number }>()
  for (const p of gelenler) {
    const o = onceki(p.id)
    const v: { masa?: number; koltuk?: number; banko?: number } = {}
    if (koltukta(p)) v.koltuk = tut('koltuk', o?.tur === 'koltuk' ? o.no : undefined, kap.koltuk)
    else v.masa = tut('masa', o?.masa, Math.max(kap.masa, 4))
    if (p.durum === 'bekliyor') v.banko = tut('banko', o?.tur === 'banko' ? o.no : undefined, nBanko)
    yerler.set(p.id, v)
  }
  for (const p of gelenler) {
    const v = yerler.get(p.id)!
    if (koltukta(p)) v.koltuk ??= al('koltuk')
    else v.masa ??= al('masa')
    if (p.durum === 'bekliyor' && v.banko === undefined && dolu.banko.size < nBanko) v.banko = al('banko')
  }
  const plan = oturt(kur, gelenler, id => yerler.get(id))
  const yapi = yapiOf(kur)
  const degisti = once !== undefined && once.yapi !== yapi

  // ---- yürüyüşler
  let kapi = once?.kapi ?? 0
  const bitisler: number[] = []
  const sirada = (at: number): number => {
    // aynı anda en çok YURUYEN kişi: kalan, birinin varmasını bekler
    const s = bitisler.filter(t => t > at).sort((a, b) => a - b)
    return s.length < YURUYEN ? at : Math.max(at, s[s.length - YURUYEN]!)
  }
  const yolla = (a: Konum, b: Konum, at: number): Parca[] => { const l = zamanla(rota(kur, a, b), at); bitisler.push(bitisi(l)); return l }
  const suanki = (y: { yol?: Parca[] } | undefined): Konum | undefined => { const c = konumAt(y?.yol, now); return c && degisti ? tasi(c, once!.kur, kur) : c }
  for (const y of [...eski.values(), ...(once?.giden.values() ?? [])]) if (!degisti && bitisi(y.yol) > now) bitisler.push(bitisi(y.yol))

  const varMi = (y: YerAdi): boolean => y.no < (y.tur === 'masa' ? kap.masa : y.tur === 'koltuk' ? kap.koltuk : nBanko)
  /** Kalktığı yer; yeni odada o yer yoksa eski odadaki yerinin karşılığı. */
  const kalktigi = (y: YerAdi): Konum => (varMi(y) || !once ? yerKonum(kur, y) : tasi(yerKonum(once.kur, y), once.kur, kur))
  for (const p of gelenler) {
    const v = yerler.get(p.id)!
    const yer: YerAdi = v.banko !== undefined ? { tur: 'banko', no: v.banko } : v.koltuk !== undefined ? { tur: 'koltuk', no: v.koltuk } : { tur: 'masa', no: v.masa! }
    const o = onceki(p.id)
    const taban: KisiYeri = { ...yer, masa: v.masa, n: p.n, maskot: p.maskot, bosAt: bosAt(p) }
    kisi.set(p.id, taban)
    if (!hareket || (bakilmadi && !p.yeni)) continue
    const suren = bitisi(o?.yol) > now
    if (o) {
      if (ayni(o, yer) && !(degisti && suren)) { if (suren) { taban.yol = o.yol; taban.eski = o.eski; if (o.gezi) taban.gezi = true } continue }
      if (!suren && degisti && ayni(o, yer)) continue
      const c = suanki(o)
      const kalkis: YerAdi | undefined = c ? undefined : suren ? o.eski : { tur: o.tur, no: o.no }
      // kapının dışında sırasını bekleyen, yine kapıdan girer
      if (!c && suren && !o.eski) { taban.yol = yolla(kapiKonum(kur), yerKonum(kur, yer), baslangici(o.yol)); continue }
      if (kalkis && ayni(kalkis, yer)) continue
      taban.yol = yolla(c ?? kalktigi(kalkis!), yerKonum(kur, yer), c ? now : sirada(now))
      taban.eski = kalkis
      continue
    }
    const d = donen(p)
    if (d) {
      const c = suanki(d)
      if (!c && d.eski && ayni(d.eski, yer)) continue
      taban.yol = yolla(c ?? kalktigi(d.eski ?? yer), yerKonum(kur, yer), c ? now : sirada(now))
      taban.eski = c ? undefined : d.eski
      continue
    }
    // yeni gelen: kapıdan, sırayla
    if (once || p.yeni) {
      const at = sirada(Math.max(now, kapi + SIRA_MS))
      kapi = at
      taban.yol = yolla(kapiKonum(kur), yerKonum(kur, yer), at)
    }
  }
  const giden = new Map<string, Giden>()
  if (hareket && !bakilmadi) {
    for (const [id, q] of once?.giden ?? []) {
      if (burada.has(id) || bitisi(q.yol) <= now) continue
      if (!degisti) { giden.set(id, q); continue }
      const c = suanki(q)
      giden.set(id, { ...q, yol: yolla(c ?? kalktigi(q.eski!), kapiKonum(kur), c ? now : baslangici(q.yol)) })
    }
    for (const [id, y] of eski) {
      if (burada.has(id) || devreden.has(id)) continue
      const c = suanki(y)
      const suren = bitisi(y.yol) > now
      // kapıdan hiç girmeden vazgeçen
      if (!c && suren && !y.eski) continue
      const kalkis: YerAdi | undefined = c ? undefined : suren ? y.eski : { tur: y.tur, no: y.no }
      giden.set(id, { maskot: y.maskot, n: y.n, eski: kalkis, yol: yolla(c ?? kalktigi(kalkis!), kapiKonum(kur), c ? now : sirada(now)) })
    }
  }
  // ---- oda yeniden dizildiyse eşya eski yerinden kayar
  let dizildi = once?.dizildi && now < once.dizildi.at + DIZ_MS ? once.dizildi : undefined
  if (degisti && hareket && !bakilmadi && once!.boyut === boyut) {
    const o = once!.kur
    const f = o.k / kur.k
    dizildi = { at: now, duvar: o.k === kur.k && JSON.stringify(o.duvar) === JSON.stringify(kur.duvar), eski: new Map(o.yerler.map(q => [q.tur === 'patron' ? 'p' : anahtar({ tur: q.tur === 'banko' ? 'banko' : q.tur === 'kanepe' ? 'koltuk' : 'masa', no: q.sira }), [Math.round(q.x * f), Math.round(q.y * f)] as const])) }
  }
  return { at: now, kap, azAt, boyut, yapi, kur, plan, kisi, giden, kapi, dizildi }
}

/** Yolda olan var mı; en son varışın anı. */
export const sonVaris = (b: OdaBellek, now: number): number | undefined => {
  let t = b.dizildi ? b.dizildi.at + DIZ_MS : 0
  for (const y of [...b.kisi.values(), ...b.giden.values()]) if (!('gezi' in y && y.gezi)) t = Math.max(t, bitisi(y.yol))
  return t > now ? t : undefined
}
export const yoldaMi = (b: OdaBellek, id: string, now: number): boolean => { const y = b.kisi.get(id); return bitisi(y?.yol) > now && !(y?.gezi && baslangici(y.yol) > now) }

/** Kahvenin başı: mutfak tezgâhının önü, yoksa su sebili. */
const kahveKonumu = (p: OdaPlan): Konum | undefined => {
  const l = katlar(p)
  const m = p.esyalar.find(e => e.ad.startsWith('mutfak'))
  const k = m ? l.findIndex(q => Math.abs(q.taban - m.y) < 6) : -1
  if (m && k >= 0 && k < l.length - 1) return { k: k + 1, x: m.x + 14, y: Math.min(m.y + 7, l[k + 1]!.ky) }
  const s = p.duvar.find(q => q.tur === 'sebil')
  return s && { k: 0, x: s.x + Math.floor(s.w / 2), y: p.duvarH + 4 }
}
/** Kişi `at` anında kahveye gider, içer, yerine döner; yoldayken işi değişirse bulunduğu yerden döner. */
export const gezdir = (b: OdaBellek, id: string, at: number, icis = 4000): OdaBellek => {
  const y = b.kisi.get(id)
  const c = kahveKonumu(b.kur)
  if (!y || !c || (y.yol && bitisi(y.yol) > at - 2000)) return b
  const yer = yerKonum(b.kur, y)
  const git = zamanla(rota(b.kur, yer, c), at)
  const v = bitisi(git)
  const dur: Parca = { x0: c.x, y0: c.y, x1: c.x, y1: c.y, t0: v, t1: v + icis, z: katlar(b.kur)[c.k]!.ky, k: c.k, yon: 'on', molada: true }
  const kisi = new Map(b.kisi)
  kisi.set(id, { ...y, yol: [...git, dur, ...zamanla(rota(b.kur, c, yer), v + icis)], eski: { tur: y.tur, no: y.no }, gezi: true })
  return { ...b, kisi }
}
/** Masaları yan yana olan, yerinde oturan çiftler (soldan sağa). */
export const komsular = (b: OdaBellek, now: number): [string, string][] => {
  const l = b.plan.yerler.filter(q => q.tur === 'masa' && q.kisi && !yoldaMi(b, q.kisi.id, now)).sort((x, y) => x.y - y.y || x.x - y.x)
  const out: [string, string][] = []
  for (let i = 1; i < l.length; i++) { const x = l[i - 1]!; const y = l[i]!; if (x.y === y.y && y.x - (x.x + x.w) < 10) out.push([x.kisi!.id, y.kisi!.id]) }
  return out
}

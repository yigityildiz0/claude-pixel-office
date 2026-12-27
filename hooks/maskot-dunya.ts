// Ünlü modellerin karakterleri: hepsi özgün çizim, ada gönderme yapar, hiçbir logonun kopyası değildir.
// Gövde ortak iskeletten gelir; burada yalnız kafa, renk ve karaktere özgü tek bir küçük hareket durur.
import { bas, cizgi, iz, kutu, nokta, oku, satirlar } from './piksel'
import type { Izgara } from './piksel'
import { ESYA, agiz, goz, iskelet } from './maskot-ortak'
import type { Ifade, Kafa, KisiHareketi, Maskot, Poz } from './maskot-ortak'

/**
 * Siluetten hacim: 'b' hücreleri sol üstten ışık alır (açık, taban, koyu), öteki harfler olduğu gibi
 * kalır, çevresine tek dış çizgi çekilir. Sonuç her yandan bir hücre büyüktür.
 */
export const hacim = (s: readonly string[], ton = 'lbd'): Izgara => {
  const w = Math.max(...s.map(r => r.length))
  const g = iz(w + 2, s.length + 2)
  const dolu = (x: number, y: number) => (s[y]?.[x] ?? '.') !== '.'
  s.forEach((r, y) => [...r].forEach((c, x) => {
    if (c === '.') return
    const ust = !dolu(x - 1, y - 2) || !dolu(x - 1, y)
    const alt = !dolu(x + 1, y + 2) || !dolu(x + 2, y + 1)
    nokta(g, x + 1, y + 1, c !== 'b' ? c : alt ? ton[2]! : ust ? ton[0]! : ton[1]!)
  }))
  return cizgi(g, '#')
}
/** Satır satır yarı genişlikten 26 sütunluk simetrik siluet. */
export const tablo = (h: readonly number[]): string[] => h.map(q => '.'.repeat(13 - q) + 'b'.repeat(q * 2) + '.'.repeat(13 - q))
/** hacim() bir hücre kenarlıdır: siluetin (0,0) noktasını verilen yere oturtur. */
const koy = (g: Izgara, x: number, y: number, s: Izgara, ayna = false) => bas(g, x - 1, y - 1, s, { ayna })
/** Yalnız kafanın içini boyar; yüz yana kayınca ayrıntı dış çizgiden taşmaz. */
export const icine = (g: Izgara, x: number, y: number, s: readonly string[]) => {
  s.forEach((r, j) => [...r].forEach((c, i) => {
    if (c === '.' || c === ' ') return
    const v = oku(g, x + i, y + j)
    if (v && v !== '#') nokta(g, x + i, y + j, c)
  }))
}
export const yanak = (g: Izgara, x: number, y: number, a: number, b: number) => { kutu(g, x + a, y, 2, 1, 'p'); kutu(g, x + b, y, 2, 1, 'p') }
/** Yana yürürken geniş yüz kenara dayanmasın diye kaymanın bir kısmı geri alınır. */
const yandaGeri = (p: Poz, n: number) => (p === 'yan1' || p === 'yan2' ? n : 0)
/** Pozu bilen karakter: özel hareket kafanın çizimine buradan girer. */
export const pozlu = (k: (p: Poz) => Kafa) => (p: Poz): Izgara => iskelet(k(p))(p)

// ---------------------------------------------------------------- balina (DeepSeek)
const BALINA = hacim(tablo([5, 8, 10, 11, 12, 13, 13, 13, 13, 13, 13, 12, 12, 11, 9]))
const KUYRUK = hacim(satirlar(`
bb.....bb
bbbb.bbbb
.bbbbbbb.
..bbbbb..
...bbb...
...bbb...
..bbbb...
.bbbbb...
bbbbb....`))
const KARIN = satirlar(`
KK......................KK
.fKKKK..............KKKKf.
.fffffKKKKKKKKKKKKKKfffff.
..ffgfffgfffgfffgfffgfff..
...fgfffgfffgfffgfffgff...
.....fffgfffgfffgffff.....`)
const FISKIYE = satirlar(`
.NN..NN.
NnnNNnnN
N.NnWN.N
..NnWN..
..NnWN..`)
/** Özel hareket: sevinince fıskiye patlar. */
const FISKIYE_BUYUK = satirlar(`
..NNN....NNN..
.NnnnN..NnnnN.
NnNNnWNNWnNNnN
NN..NnWWnN..NN
.....NnWN.....
.N...NnWN...N.`)
export const BALINA_MASKOT: Maskot = {
  ad: 'DeepSeek',
  tepe: 9,
  renk: { ...ESYA, '#': '#0B2C47', l: '#8ADAF5', b: '#2C9CD8', d: '#1C6CA6', e: '#0B2C47', K: '#0B2C47', f: '#EFFAFF', g: '#B5DDEF', p: '#FFA3B0', N: '#1F7FC4', n: '#A6E8FF' },
  ciz: pozlu(p => ({
    kafa: (g, x, y, arka) => {
      koy(g, arka ? x - 4 : x + 21, y - 1, KUYRUK, arka)
      if (p === 'sevin') bas(g, x + 6, y - 2, FISKIYE_BUYUK)
      else if (p !== 'uyu') bas(g, x + 9, y - 1, FISKIYE)
      koy(g, x, y + 4, BALINA)
      if (!arka) icine(g, x, y + 13, KARIN)
    },
    yuz: (g, x, y, i) => { goz(g, x - yandaGeri(p, 1), y + 7, 5, 18, i); yanak(g, x - yandaGeri(p, 2), y + 13, 3, 21); if (i === 'kis' || i === 'mutlu' || i === 'bekler') bas(g, x + 11, y + 12, i === 'mutlu' ? ['e..e', '.ee.'] : ['.ee.', '.ee.']) },
    amblem: (g, x, y) => bas(g, x, y, ['ffffff', 'gfgfgf', '.ffff.']),
  })),
}

// ---------------------------------------------------------------- yeşim golem (GLM: "golem"in ünsüzleri, alnında Z)
// Üst üste üç taş: alın, göz boşluğu, çene. Köşeler yuvarlanmaz; taş olduğu oradan okunur.
const GOLEM = hacim(satirlar(`
.....bbbbbbbbbbbbbbbb.....
..bbbbbbbbbbbbbbbbbbbbbb..
..bbbbbbbbbbbbbbbbbbbbbb..
..bbbbbbbbbbbbbbbbbbbbbb..
..bbbbbbbbbbbbbbbbbbbbbb..
bbbbbbbbbbbbbbbbbbbbbbbbbb
bbbbbbbbbbbbbbbbbbbbbbbbbb
bbbbbbbbbbbbbbbbbbbbbbbbbb
...bbbbbbbbbbbbbbbbbbbb...
...bbbbbbbbbbbbbbbbbbbb...
...bbbbbbbbbbbbbbbbbbbb...
...bbbbbbbbbbbbbbbbbbbb...
.bbbbbbbbbbbbbbbbbbbbbbbb.
.bbbbbbbbbbbbbbbbbbbbbbbb.
.bbbbbbbbbbbbbbbbbbbbbbbb.
.bbbbbbbbbbbbbbbbbbbbbbbb.
.bbbbbbbbbbbbbbbbbbbbbbbb.
...bbbbbbbbbbbbbbbbbbbb...`))
const GOZ_BOSLUGU = satirlar(`
ssssssssssssssssssss
ssssssssssssssssssss
ssssssssssssssssssss
ssssssssssssssssssss
ssssssssssssssssssss`)
const CATLAK_SOL = satirlar(`
s...
.s..
.ss.
...s`)
const CATLAK_SAG = satirlar(`
...s
..s.
.ss.
s...`)
const YOSUN = satirlar(`
...aaaaaa.
aaaaAaaaa.
aAaaaa.aA.
aaA.aa.A..
.a...A....
.A........`)
const CICEK = satirlar(`
.#W#.
#WWW#
WWyWW
#WWW#
.#W#.`)
const Z = satirlar(`
zzzzz
...zz
..zz.
.zz..
zzzzz`)
export const GOLEM_MASKOT: Maskot = {
  ad: 'GLM',
  tepe: 6,
  renk: { ...ESYA, '#': '#12332D', l: '#C3EBD2', b: '#82C3A0', d: '#4B9076', e: '#12332D', s: '#28594B', a: '#8CCB4A', A: '#5A9E3C', z: '#28594B', Z: '#FFF0A0', h: '#E9F7A0', p: '#F2A08C' },
  ciz: pozlu(p => ({
    kafa: (g, x, y, arka, yan) => {
      koy(g, x, y + 1, GOLEM)
      icine(g, x + 1, y + 1, YOSUN)
      bas(g, x + 3, y - 2, CICEK)
      icine(g, x + 19, y + 3, CATLAK_SAG); icine(g, x + 2, y + 14, CATLAK_SOL); icine(g, x + 1, y + 13, ['llllllllllllllllllllllll'])
      if (arka) { icine(g, x + 3, y + 9, ['ssssssssssssssssssss']); icine(g, x + 11, y + 14, CATLAK_SAG); return }
      icine(g, x + 3, y + 8, GOZ_BOSLUGU)
      // özel hareket: çalışırken alnındaki Z yanıp söner
      const zx = x + 11 + Math.min(yan, 2)
      if (p === 'yaz2') { icine(g, zx - 1, y + 2, ['.hhhhh.', 'hhhhhhh', 'hhhhhhh', 'hhhhhhh', 'hhhhhhh', '.hhhhh.']); bas(g, zx, y + 2, Z, { harf: { z: '#' } }) } else bas(g, zx, y + 2, Z)
    },
    yuz: (g, x, y, i) => {
      const u = x - yandaGeri(p, 1)
      goz(g, u, y + 8, 7, 16, i, 'Z')
      yanak(g, u, y + 14, 5, 19)
      if (i === 'kis') bas(g, u + 11, y + 14, ['.ee.', 'e..e', '.ee.'])
      else if (i === 'carpi') bas(g, u + 10, y + 15, ['.eeee.', 'e....e'])
      else if (i !== 'kapali') bas(g, u + 10, y + 15, i === 'normal' || i === 'mutlu' || i === 'bekler' || i === 'asagi' ? ['e....e', '.eeee.'] : ['.eeee.'])
    },
    amblem: (g, x, y) => bas(g, x, y, ['..s...', '.ss...', '.s..s.', '....ss']),
  })),
}

// ---------------------------------------------------------------- baykuş (Qwen: "bin soru")
const BAYKUS = hacim(satirlar(`
bb......................bb
bbbb..................bbbb
bbbbbb..bbbbbbbbbb..bbbbbb
.bbbbbbbbbbbbbbbbbbbbbbbb.
.bbbbbbbbbbbbbbbbbbbbbbbb.
.bbbbbbbbbbbbbbbbbbbbbbbb.
.bbbbbbbbbbbbbbbbbbbbbbbb.
bbbbbbbbbbbbbbbbbbbbbbbbbb
bbbbbbbbbbbbbbbbbbbbbbbbbb
bbbbbbbbbbbbbbbbbbbbbbbbbb
bbbbbbbbbbbbbbbbbbbbbbbbbb
bbbbbbbbbbbbbbbbbbbbbbbbbb
bbbbbbbbbbbbbbbbbbbbbbbbbb
.bbbbbbbbbbbbbbbbbbbbbbbb.
.bbbbbbbbbbbbbbbbbbbbbbbb.
..bbbbbbbbbbbbbbbbbbbbbb..
...bbbbbbbbbbbbbbbbbbbb...
.....bbbbbbbbbbbbbbbb.....`))
const YUZ_DISKI = satirlar(`
...fffff......fffff...
.fffffffff..fffffffff.
.ffffffffffffffffffff.
ffffffffffffffffffffff
ffffffffffffffffffffff
ffffffffffffffffffffff
ffffffffffffffffffffff
ffffffffffffffffffffff
.ffffffffffffffffffff.
.ggfffffffffffffffggg.
...ggggg......ggggg...`)
const baykusGoz = (g: Izgara, x: number, y: number, i: Ifade) => {
  if (i === 'normal' || i === 'yukari' || i === 'asagi' || i === 'bekler') for (const q of [5, 15]) {
    const dy = i === 'asagi' ? 1 : i === 'yukari' ? -1 : 0
    bas(g, x + q, y + 5, ['.yyyy.', 'yyyyyy', 'yyyyyy', 'yyyyyy', 'YyyyyY', '.YYYY.'])
    bas(g, x + q + 1, y + 6 + dy, ['.ee.', 'eeee', 'eeee', '.ee.']); nokta(g, x + q + 2, y + 6 + dy, 'W'); nokta(g, x + q + 2, y + 7 + dy, 'W')
  } else goz(g, x, y + 5, 6, 17, i)
  // açılan gaga: sevinç ve ürküntü
  bas(g, x + 11, y + 10, i === 'mutlu' || i === 'kis' ? ['.oo.', 'oooo', 'OrrO', '.OO.'] : ['.oo.', 'oooo', 'OooO', '.OO.'])
  yanak(g, x, y + 12, 3, 21)
}
export const BAYKUS_MASKOT: Maskot = {
  ad: 'Qwen',
  tepe: 6,
  renk: { ...ESYA, '#': '#2B0F3A', l: '#C77FDC', b: '#93449F', d: '#642878', e: '#2B0F3A', f: '#FBEBD6', g: '#DDBFC9', o: '#FFB13D', O: '#DB7B1F', p: '#FF9FAE' },
  ciz: pozlu(p => {
    const kafa = (g: Izgara, x: number, y: number, arka: boolean, yan: number) => {
      koy(g, x, y, BAYKUS)
      if (arka) icine(g, x + 6, y + 8, ['d...d...d...d', '.d.d.d.d.d.d.', '..d...d...d..'])
      else { icine(g, x + 2 + yan, y + 3, YUZ_DISKI); icine(g, x + 11 + yan, y + 1, ['.ll.', 'llll', '.ll.', '.bb.']) }
    }
    if (p !== 'dusun') return { kafa, yuz: baykusGoz, amblem: (g, x, y) => bas(g, x, y, ['f.ff.f', '.f..f.', 'f.ff.f']) }
    // özel hareket: düşünürken başını yana eğer
    return {
      kafa: (g, x, y) => {
        const t = iz(36, 24)
        kafa(t, 4, 2, false, 0); baykusGoz(t, 4, 2, 'yukari')
        for (let j = 0; j < t.h; j++) for (let i = 0; i < t.w; i++) { const c = oku(t, i, j + Math.round((15 - i) / 7)); if (c) nokta(g, x - 4 + i + Math.round((10 - j) / 6), y - 2 + j, c) }
      },
      yuz: () => {},
      amblem: (g, x, y) => bas(g, x, y, ['f.ff.f', '.f..f.', 'f.ff.f']),
    }
  }),
}

// ---------------------------------------------------------------- ay (Kimi / Moonshot)
/** Yuvarlak ay, sağ üstünden bir daire eksik: r büyüdükçe hilal incelir. */
const ay = (bx: number, by: number, r: number): Izgara => hacim(Array.from({ length: 20 }, (_, j) => Array.from({ length: 26 }, (_, i) => {
  const ic = ((i - 12.5) / 13) ** 2 + ((j - 9.5) / 10) ** 2 <= 1
  return ic && (i - bx) ** 2 + (j - by) ** 2 > r * r ? 'b' : '.'
}).join('')), 'ABC')
const AY = ay(24, 0, 10.4)
const HILAL = ay(19.5, 5.5, 10.2)
const KRATER = ['.cCC.', 'cCCCc', '.ccc.']
const YILDIZCIK = satirlar(`
...#...
..#y#..
.##y##.
#yyyyY#
.##Y##.
..#Y#..
...#...`)
export const AY_MASKOT: Maskot = {
  ad: 'Kimi',
  tepe: 6,
  renk: { ...ESYA, '#': '#241F4A', A: '#FFF3B8', B: '#FFD766', C: '#E0A63C', c: '#F0BE4E', l: '#8C95EA', b: '#5059B8', d: '#363B86', e: '#241F4A', p: '#FF9C7A', y: '#FFF7CF', Y: '#FFE27A' },
  ciz: pozlu(p => ({
    kafa: (g, x, y, arka) => {
      // özel hareket: uyuyunca hilale döner
      if (p === 'uyu') { koy(g, x, y, HILAL); return }
      koy(g, x, y, AY, arka)
      if (arka) { icine(g, x + 14, y + 5, KRATER); icine(g, x + 8, y + 12, KRATER) } else { icine(g, x + 5, y + 2, KRATER); icine(g, x + 17, y + 13, KRATER) }
      bas(g, x + (arka ? 0 : 19), y - 1, YILDIZCIK)
    },
    yuz: (g, x, y, i) => {
      if (p === 'uyu') { bas(g, x + 2, y + 11, ['e...e', '.eee.']); bas(g, x + 10, y + 14, ['e...e', '.eee.']); yanak(g, x, y + 14, 3, 8); return }
      const u = x - yandaGeri(p, 2)
      goz(g, u, y + 7, 4, 13, i)
      yanak(g, u, y + 12, 2, 16)
      agiz(g, u + 8, y + 12, i)
    },
    amblem: (g, x, y) => bas(g, x + 1, y, ['.AA.', 'AA..', 'AA..', '.AA.']),
  })),
}

// ---------------------------------------------------------------- astronot (Grok / xAI)
const KASK = hacim(tablo([6, 9, 10, 11, 12, 12, 13, 13, 13, 13, 13, 13, 12, 12, 11, 10, 8]))
const VIZOR = satirlar(`
....##############....
..##vvvvvvvvvvvvvv##..
.#vvvvvvvvvvvvvvvvvv#.
#vvvvvvvvvvvvvvvvvvvv#
#vvvvvvvvvvvvvvvvvvvv#
#vvvvvvvvvvvvvvvvvvvv#
#vvvvvvvvvvvvvvvvvvvv#
.#vvvvvvvvvvvvvvvvvv#.
.#vvvvvvvvvvvvvvvvvv#.
..##vvvvvvvvvvvvvv##..
....##############....`)
const ALEV = satirlar(`
yyyy
yWWy
ayya
.aa.`)
export const ASTRONOT_MASKOT: Maskot = {
  ad: 'Grok',
  tepe: 7,
  renk: { ...ESYA, '#': '#14161D', l: '#FFFFFF', b: '#E3E6EE', d: '#A3A9B8', e: '#FFFFFF', v: '#22252F', V: '#4A5063', s: '#8D94A8', p: '#C76A7E', a: '#FF8A3D' },
  ciz: pozlu(p => ({
    kafa: (g, x, y, arka, yan) => {
      // özel hareket: sevinince sırt roketi ateşlenir
      if (p === 'sevin') { bas(g, x + 1, y + 24, ALEV); bas(g, x + 21, y + 24, ALEV); tup(g, x + 1, y + 17); tup(g, x + 21, y + 17) }
      bas(g, x + 21, y - 2, ['.##.', '#ll#', '#ld#', '.##.', '.##.', '.##.'])
      koy(g, x, y + 2, KASK)
      if (arka) { icine(g, x + 7, y + 9, ['dddddddddddd', 'd..........d', 'd..........d', 'dddddddddddd']); return }
      const v = x + 2 + Math.min(yan, 1)
      icine(g, v, y + 5, VIZOR)
      icine(g, v + 2, y + 7, ['..VV', '.VV.', 'VV..', 'V...'])
      nokta(g, v + 17, y + 7, 's'); nokta(g, v + 15, y + 13, 's'); nokta(g, v + 10, y + 7, 's')
    },
    yuz: (g, x, y, i) => {
      const u = x - yandaGeri(p, 1)
      goz(g, u, y + 8, 7, 16, i, 'e', 'v')
      yanak(g, u, y + 13, 5, 19)
      agiz(g, u + 11, y + 12, i)
    },
    amblem: (g, x, y) => bas(g, x, y, ['..#...', '#####.', '.###..', '.#.#..']),
  })),
}
/** Sırt roketinin iki yandan görünen tüpü. */
const tup = (g: Izgara, x: number, y: number) => bas(g, x, y, ['.##.', '#ld#', '#ld#', '#ld#', '#ld#', '#dd#', '####'])

// ---------------------------------------------------------------- lama (Llama ve yerel modeller)
const KULAK = hacim(satirlar(`
bbb.....
bppbb...
bbpppb..
.bbpppb.
..bbppbb
...bbbbb
....bbbb`))
/** Özel hareket: takılınca kulakları iki yana düşer. */
const KULAK_DUSUK = hacim(satirlar(`
....bbbb
..bbppbb
.bpppbb.
bpppb...
bppb....
bbb.....`))
// Uzun dar yüz, tepede yün perçem, boyunda kabarık yaka: tavşandan ve köpekten böyle ayrılır.
const LAMA = hacim(satirlar(`
.........bbbb.bbb.........
.......bbbbbbbbbbbb.......
......bbbbbbbbbbbbbb......
......bbbbbbbbbbbbbb......
.....bbbbbbbbbbbbbbbb.....
.....bbbbbbbbbbbbbbbb.....
.....bbbbbbbbbbbbbbbb.....
.....bbbbbbbbbbbbbbbb.....
.....bbbbbbbbbbbbbbbb.....
.....bbbbbbbbbbbbbbbb.....
.....bbbbbbbbbbbbbbbb.....
.....bbbbbbbbbbbbbbbb.....
.....bbbbbbbbbbbbbbbb.....
.....bbbbbbbbbbbbbbbb.....
....bbbbbbbbbbbbbbbbbb....
....bbbbbbbbbbbbbbbbbb....
....bbbbbbbbbbbbbbbbbb....
.....bbb..bbbbbb..bbb.....`))
const LAMA_YUZ = satirlar(`
.fff......fff.
fffff.ff.fffff
ffffffffffffff
ffffffffffffff
ffffffffffffff
fffkkkkkkkkfff
ffkkkkkkkkkkff
.kkkkkkkkkkkk.
.kkkkkkkkkkkk.
.kkkkkkkkkkkk.
..gkkkkkkkkg..`)
const PUSKUL = satirlar(`
.##.
#rr#
#rR#
.##.
#yy#
.##.`)
export const LAMA_MASKOT: Maskot = {
  ad: 'Llama',
  tepe: 5,
  renk: { ...ESYA, '#': '#4A2B1E', l: '#FFFDF3', b: '#F3E3C6', d: '#CDAE86', e: '#3A2016', f: '#D79F63', g: '#B97F47', k: '#FBEAD0', p: '#EDB49B', t: '#2F9E96' },
  ciz: pozlu(p => ({
    kafa: (g, x, y, arka, yan) => {
      if (p === 'takil') { koy(g, x - 2, y + 4, KULAK_DUSUK); koy(g, x + 20, y + 4, KULAK_DUSUK, true) } else { koy(g, x - 2, y - 1, KULAK); koy(g, x + 20, y - 1, KULAK, true) }
      koy(g, x, y, LAMA)
      // yün kıvrımları
      icine(g, x + 7, y + 1, ['..dd...dd...', '.d..d.d..d..']); icine(g, x + 5, y + 15, ['.dd...dd...dd...', 'd..d.d..d.d..d..'])
      if (arka) icine(g, x + 7, y + 6, ['.dd...dd...', 'd..d.d..d..', '...........', '..dd...dd..', '.d..d.d..d.'])
      else icine(g, x + 6 + Math.min(yan, 2), y + 4, LAMA_YUZ)
      if (p !== 'takil') { bas(g, x + 1, y + 6, PUSKUL); bas(g, x + 21, y + 6, PUSKUL) }
    },
    yuz: (g, x, y, i) => {
      const u = x - yandaGeri(p, 1)
      goz(g, u, y + 4, 7, 16, i)
      bas(g, u + 10, y + 9, ['ee..ee', '.e..e.'])
      yanak(g, u, y + 10, 5, 19)
      if (i === 'carpi') bas(g, u + 10, y + 13, ['.eeee.', 'e....e'])
      else bas(g, u + 10, y + 12, i === 'kis' ? ['..ee..', '..ee..'] : i === 'yukari' || i === 'kapali' ? ['......', '.eeee.'] : i === 'mutlu' ? ['eeeeee', '.erre.', '..ee..'] : ['e....e', '.eeee.'])
    },
    // renkli dokuma örtü
    amblem: (g, x, y) => bas(g, x - 1, y, ['rrrrrrrr', 'yryryryr', 'tttttttt']),
  })),
}

/** Yerel ve yayın takımının ikisine de aynen giren altı karakter. */
export const DUNYA = { deepseek: BALINA_MASKOT, glm: GOLEM_MASKOT, qwen: BAYKUS_MASKOT, kimi: AY_MASKOT, grok: ASTRONOT_MASKOT, llama: LAMA_MASKOT } as const
/** Her iki kadroda da aynı olan karakterlerin kendi hareketi. */
export const DUNYA_HAREKET = {
  // balina su püskürtür, golem taş kesilir, baykuş başını çevirir, ay hilale döner, astronot havalanır, lama kulak indirir
  deepseek: { diz: ['sevin', 'dur'], ms: 400, ek: 'su' },
  glm: { diz: ['dur'], ms: 3200, css: 'tas' },
  qwen: { diz: ['dur', 'dusun', 'arka1', 'kirp'], ms: 400 },
  kimi: { diz: ['uyu'], ms: 3200, ek: 'parilti' },
  grok: { diz: ['sevin', 'el1'], ms: 400, css: 'hop', ek: 'alev' },
  llama: { diz: ['takil', 'dur'], ms: 500, css: 'salin' },
  // dört köşeli yıldız parlar
  argon: { diz: ['sevin', 'dur'], ms: 400, css: 'hop', ek: 'parilti' },
} as const satisfies Readonly<Record<string, KisiHareketi>>

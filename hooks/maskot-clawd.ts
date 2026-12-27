// Claude'un karakteri: Claude Code'un piksel yaratığı Clawd'ın ofis için elle çizilmiş sade yorumu. İki kadro da bunu kullanır.
// Clawd is Anthropic's character; this is a fan drawing made for this office, not an official asset.
import { bas, cizgi, iz, kutu, nokta } from './piksel'
import type { Izgara } from './piksel'
import { ESYA, TUVAL, kitap, kupa, ter } from './maskot-ortak'
import type { Maskot, Poz } from './maskot-ortak'

// ---------------------------------------------------------------- Clawd
// Aslının ölçüleri bire bir, her kare 2x2 piksel: gövde 12x8, iki yanda 2x2 kol (4. satır), dört
// 1x2 bacak (3, 5, 10, 12. sütun), 1x2 göz (4 ve 11. sütun, 2. satır). Yüzü aslı gibi sade: yalnız iki göz; ağız
// ve yanak ancak bir şey olunca çıkar (bitti, takıldı, irkildi, kahve). Eklenen: ince ton ve ofisin dış çizgisi.
const GX = 6
const GY = 15
const clawd = (p: Poz): Izgara => {
  const g = iz(TUVAL, TUVAL)
  const uyku = p === 'uyu'
  const dy = p === 'on1' || p === 'arka1' || p === 'yan1' ? -1 : p === 'sevin' ? -5 : uyku ? 4 : 0
  const x = GX
  const y = GY + dy
  const oturan = p === 'yaz1' || p === 'yaz2'
  // bacaklar (gövdenin altında)
  const bacak = (i: number, boy: number, dx = 0) => {
    kutu(g, x + i * 2 + dx, y + 16, 2, boy, 'b')
    kutu(g, x + i * 2 + 1 + dx, y + 16, 1, boy, 'd')
    kutu(g, x + i * 2 + dx, y + 16, 2, 1, 'd')
  }
  const B = [1, 3, 8, 10]
  if (!oturan && !uyku) {
    if (p === 'on1' || p === 'arka1') B.forEach((b, i) => bacak(b, i % 2 ? 3 : 5))
    else if (p === 'on2' || p === 'arka2') B.forEach((b, i) => bacak(b, i % 2 ? 4 : 2))
    else if (p === 'yan1') B.forEach((b, i) => { bacak(b, 3, i % 2 ? 1 : -1); kutu(g, x + b * 2 + (i % 2 ? 2 : -2), y + 18, 2, 3, i % 2 ? 'b' : 'd') })
    else if (p === 'yan2') B.forEach((b, i) => bacak(b, i % 2 ? 4 : 3, i % 2 ? -1 : 1))
    else if (p === 'sevin') B.forEach((b, i) => bacak(b, i === 0 || i === 3 ? 3 : 2, i < 2 ? -1 : 1))
    else B.forEach(b => bacak(b, 4))
  }
  // kollar
  const kol = (sol: boolean, ky: number, boy = 4, en = 4) => {
    const kx = sol ? x - en : x + 24
    kutu(g, kx, y + ky, en, boy, 'b')
    kutu(g, kx, y + ky, en, 1, 'l')
    kutu(g, kx, y + ky + boy - 1, en, 1, 'd')
    if (!sol) kutu(g, kx + en - 1, y + ky + 1, 1, boy - 1, 'd')
  }
  /** Kalkık kol: omuzdan dışa, sonra yukarı. */
  const kalkik = (sol: boolean, ky: number) => {
    const u = sol ? x - 5 : x + 25
    kutu(g, sol ? x - 3 : x + 24, y + 6, 3, 4, 'b'); kutu(g, sol ? x - 3 : x + 24, y + 9, 3, 1, 'd')
    kutu(g, u, y + ky, 4, 10 - ky, 'b'); kutu(g, u, y + ky, 4, 1, 'l'); kutu(g, u, y + ky, 1, 9 - ky, 'l'); kutu(g, u + 3, y + ky + 1, 1, 6 - ky, 'd'); kutu(g, u, y + 9, 3, 1, 'd')
  }
  if (oturan) { kol(true, p === 'yaz1' ? 8 : 10); kol(false, p === 'yaz1' ? 10 : 8) }
  else if (p === 'el1' || p === 'el2') { kalkik(true, p === 'el1' ? -1 : -3); kol(false, 8) }
  else if (p === 'sevin') { kalkik(true, -3); kalkik(false, -3) }
  else if (p === 'takil') { kol(true, 2, 8, 3); kol(false, 2, 8, 3) }
  else if (p === 'irkil') { kol(true, 5, 4, 3); kol(false, 5, 4, 3) }
  else if (p === 'yan1' || p === 'yan2') { kol(true, 8, 4, 2); kol(false, p === 'yan1' ? 7 : 9) }
  else if (p === 'on1' || p === 'arka1') { kol(true, 7); kol(false, 9) }
  else if (p === 'on2' || p === 'arka2') { kol(true, 9); kol(false, 7) }
  else if (p === 'dusun') kol(true, 8)
  else if (uyku) { kol(true, 11); kol(false, 11) }
  else { kol(true, 8); kol(false, 8) }
  // gövde ve gölgesi
  kutu(g, x, y, 24, 16, 'b')
  // ışık sol üstten: üstte ince ışık, altta ve sağda ince gölge
  kutu(g, x, y, 24, 1, 'l')
  kutu(g, x, y + 14, 24, 2, 'd')
  kutu(g, x + 23, y + 1, 1, 13, 'd')
  // köşeler bir piksel yuvarlak
  for (const [i, j] of [[0, 0], [23, 0], [0, 15], [23, 15]] as const) nokta(g, x + i, y + j, '~')
  cizgi(g, '#')
  // yüz
  const goz = (dx: number, gy: number, s: readonly string[], sag = s) => { bas(g, x + 4 + dx, y + gy, s); bas(g, x + 18 + dx, y + gy, sag) }
  // aslının dik gözü
  const DIK = ['ee', 'ee', 'ee', 'ee']
  const agiz = (dx: number, ay: number, s: readonly string[]) => bas(g, x + 12 - (s[0]?.length ?? 0) / 2 + dx, y + ay, s)
  const yanak = (dx: number, ay: number) => { kutu(g, x + 2 + dx, y + ay, 2, 1, 'p'); kutu(g, x + 20 + dx, y + ay, 2, 1, 'p') }
  const GULUS = ['e..e', '.ee.']
  if (p === 'arka1' || p === 'arka2') { /* arkadan yüz görünmez */ }
  else if (p === 'kirp') { goz(-1, 6, ['eeee']) }
  else if (uyku) { goz(-1, 7, ['e..e', '.ee.']) }
  else if (p === 'sevin') { goz(-1, 4, ['.ee.', 'eeee', 'e..e']); yanak(0, 8); agiz(0, 8, ['eeeeee', '.erre.', '..ee..']) }
  else if (p === 'kahve') { goz(-1, 4, ['.ee.', 'eeee', 'e..e']); yanak(0, 8); agiz(0, 8, GULUS) }
  else if (p === 'takil') { goz(-1, 3, ['e..e', '.ee.', '.ee.', 'e..e']); agiz(0, 9, ['.e..e.', 'e.ee.e']) }
  else if (p === 'irkil') { goz(-1, 4, ['ee..', '..ee', 'ee..'], ['..ee', 'ee..', '..ee']); yanak(0, 8); agiz(0, 8, ['.ee.', 'erre', '.ee.']) }
  else if (p === 'dusun') { goz(1, 2, DIK) }
  else if (oturan) { goz(0, 5, DIK) }
  else if (p === 'oku') { goz(0, 5, ['ee', 'ee', 'ee']) }
  else if (p === 'yan1' || p === 'yan2') { goz(2, 4, DIK) }
  else if (p === 'el1' || p === 'el2') { goz(0, 3, ['ee', 'ee', 'ee', 'ee', 'ee']) }
  else { goz(0, 4, DIK) }
  // öne gelen kollar ve eşya
  const el = (ex: number, ey: number, w = 5) => { kutu(g, ex, ey, w, 5, '#'); kutu(g, ex + 1, ey + 1, w - 2, 3, 'b'); kutu(g, ex + 1, ey + 1, w - 2, 1, 'l') }
  if (p === 'oku') { kitap(g, x + 5, y + 9); el(x + 1, y + 10); el(x + 19, y + 10) }
  else if (p === 'dusun') {
    el(x + 10, y + 9, 7); kutu(g, x + 16, y + 10, 9, 5, '#'); kutu(g, x + 16, y + 11, 8, 3, 'd'); kutu(g, x + 16, y + 11, 8, 1, 'b'); kutu(g, x + 24, y + 10, 1, 5, '#')
  } else if (p === 'takil') { el(x - 3, y - 2, 8); el(x + 19, y - 2, 8); ter(g, x + 11, y - 5)
  } else if (p === 'kahve') { kupa(g, x + 17, y + 9); el(x + 23, y + 10) }
  return g
}
export const CLAWD: Maskot = {
  ad: 'Claude',
  tepe: GY,
  renk: { ...ESYA, '#': '#4A1E14', l: '#EB9677', b: '#D97757', d: '#B9583B', p: '#F39A8C', e: '#1B100D' },
  ciz: clawd,
}

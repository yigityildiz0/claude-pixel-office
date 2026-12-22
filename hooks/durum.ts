import type { Breakdown, Costs, Defter, GosteriDurumu, TepkiDurumu, Turn, UiPrefs, Usage, Worker } from '../types'

// Ofisin durumu: motorun `$.state`'inde duran değerler (atomlar). `algilama.ts` yazar, `cizim.ts` ve `register.tsx` okur.

export const PANE = 'piksel-ofis'

/**
 * Her atomun ilk değeri ve biçim etiketi. Alanları değişen değerin etiketi de değişir: eski sürümün sakladığı, ilk
 * değer sayılır; burada adı geçmeyen eski kayıt (2.x'in `auto` ayarı) hiç okunmaz.
 *
 * Motor, atomun kullanıldığı dosyada yazılı olmasını ister (kaynaktan okur):
 * her dosya kendi `atom(...)` satırını yazar, değerler buradan gelir ki kopyalar ayrışmasın.
 */
export const DURUM = {
  workers: { ilk: [] as Worker[], sekil: { shape: 'workers-2' } },
  usage: { ilk: { ctxWindow: 0, limits: [], at: 0 } as Usage, sekil: { shape: 'usage-1' } },
  turn: { ilk: { active: false, steps: 0, turns: 0 } as Turn, sekil: { shape: 'turn-1' } },
  breakdown: { ilk: null as Breakdown | null, sekil: { shape: 'breakdown-1' } },
  prefs: { ilk: { tab: 'ofis', motion: true } as UiPrefs, sekil: { shape: 'prefs-1' } },
  // bumped when a held-back drawing is due, so the pane draws it
  frame: { ilk: 0, sekil: { shape: 'frame-1' } },
  // the app's own light or dark theme
  theme: { ilk: 'dark' as 'dark' | 'light', sekil: { shape: 'theme-1' } },
  costs: { ilk: { at: 0, chat: {}, today: {}, week: {}, month: {}, estimated: false, unknown: 0, weekStart: 0 } as Costs, sekil: { shape: 'costs-1' } },
  tepki: { ilk: {} as TepkiDurumu, sekil: { shape: 'tepki-1' } },
  // the demo asked for with `/ofis demo`: only drawn, never mixed into the workers above
  gosteri: { ilk: null as GosteriDurumu | null, sekil: { shape: 'gosteri-1' } },
  // the surprises found so far (their numbers only); the lasting copy is in the plugin's own store
  defter: { ilk: { bulunan: [] } as Defter, sekil: { shape: 'defter-1' } },
}

// the last news (someone waits for you, is stuck, came or went): the drawing hurries for it
let newsAt = 0
export const newsTime = (): number => newsAt
export function setNews(at: number): void {
  newsAt = at
}

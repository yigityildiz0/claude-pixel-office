// Karakterin türü (kendi sözü bundan seçilir) ve hareketlerin adları.
import type { MaskotAdi, Poz } from './maskot-ortak'

export type TurAdi = 'claude' | 'codex' | 'argon' | 'harici' | 'diger' | 'deepseek' | 'glm' | 'qwen' | 'kimi' | 'grok' | 'llama'
export const turOf = (m: MaskotAdi): TurAdi => (m === 'yildiz' ? 'argon' : m === 'gezegen' ? 'harici' : m === 'robot' ? 'diger' : m)

export type HareketAdi =
  | 'yuru' | 'otur' | 'kalk' | 'dur' | 'dinlen' | 'uyu'
  | 'yaz' | 'oku' | 'ara' | 'calistir' | 'dusun' | 'bekle' | 'ver'
  | 'izin' | 'soru' | 'plan' | 'hata' | 'bitti' | 'kutla' | 'selam'
  // küçük olaylar ve dokununca verilen tepkiler
  | 'kahve' | 'esne' | 'sasir' | 'gul' | 'utan' | 'omuz' | 'alkis' | 'hizli' | 'irkil' | 'dans' | 'ofla' | 'sus' | 'asker'

/** Tepkinin iki pozu ve ritmi (oda-ciz.ts desenleri). */
export const TEPKI_POZU: Readonly<Partial<Record<HareketAdi, readonly [Poz, Poz, string]>>> = {
  selam: ['el1', 'el2', 's0'], asker: ['el2', 'el2', 's0'], izin: ['el1', 'el2', 's0'], soru: ['el1', 'el2', 's0'],
  gul: ['sevin', 'dur', 's0'], alkis: ['sevin', 'dur', 'h'], kutla: ['sevin', 'dur', 's0'], bitti: ['sevin', 'dur', 's0'], dans: ['yan1', 'sevin', 's0'],
  sasir: ['el1', 'dur', 's0'], irkil: ['takil', 'takil', 's0'], hata: ['takil', 'takil', 's0'], ofla: ['uyu', 'kirp', 's0'], esne: ['kirp', 'dur', 's0'], uyu: ['uyu', 'uyu', 's0'],
  utan: ['kirp', 'dur', 's0'], omuz: ['dusun', 'dur', 's0'], sus: ['dusun', 'dusun', 's0'], dusun: ['dusun', 'dur', 's0'], plan: ['dusun', 'dur', 's0'],
  hizli: ['yaz1', 'yaz2', 'h'], yaz: ['yaz1', 'yaz2', 'h'], calistir: ['yaz1', 'yaz2', 'h'], oku: ['oku', 'oku', 's0'], ara: ['oku', 'dusun', 'u0'], kahve: ['kahve', 'kahve', 's0'],
  bekle: ['dusun', 'dur', 's0'], ver: ['el1', 'dur', 's0'],
}

/** Başına gelen bir şey: süresi varsa (`t1`) bir kez oynar, yoksa hâli sürdükçe sürer. */
export type Hal = { h: HareketAdi; t0?: number; t1?: number }

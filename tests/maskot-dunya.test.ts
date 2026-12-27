// Ünlü modellerin karakterleri: kimlikten tanıma, poz takımının tamlığı, yayın kopyasının temizliği.
import { expect } from 'claude-code/testing'
import { test } from './zaman'

import { MASKOTLAR as GENEL } from '../hooks/maskot-genel'
import { DUNYA } from '../hooks/maskot-dunya'
import { POZLAR, TUVAL } from '../hooks/maskot-ortak'
import type { Maskot, MaskotAdi } from '../hooks/maskot-ortak'
import { MASKOTLAR as YEREL } from '../hooks/maskotlar'
import { modelAyristir, modelMaskotu } from '../hooks/model'

test('model kimliği doğru karaktere gider', () => {
  const beklenen: Record<string, MaskotAdi> = {
    'deepseek-v3.2': 'deepseek', 'deepseek-r1:14b': 'deepseek', 'openrouter/deepseek/deepseek-chat': 'deepseek', 'deepseek-r1-distill-llama-70b': 'deepseek', 'deepseek-ai/yeni-model': 'deepseek',
    'glm-4.6': 'glm', 'z-ai/glm-4.6': 'glm', 'zai-glm-4.6': 'glm', 'chatglm3-6b': 'glm', 'zhipuai/yeni-model': 'glm',
    'qwen3-max': 'qwen', 'qwq-32b': 'qwen', 'qwen/qwen3-coder:free': 'qwen', 'ollama/qwen3:8b': 'qwen',
    'kimi-k2-thinking': 'kimi', 'moonshotai/Kimi-K2-Instruct': 'kimi', 'moonshot-v1-128k': 'kimi',
    'grok-4-fast': 'grok', 'x-ai/grok-4': 'grok', 'xai/yeni-model': 'grok',
    'llama3.3:70b': 'llama', 'meta-llama/Llama-3.3-70B-Instruct': 'llama', 'us.meta.llama3-3-70b-instruct-v1:0': 'llama', 'codellama:7b': 'llama', 'ollama/phi4:14b': 'llama', 'lmstudio/yeni-model': 'llama',
    'claude-opus-5-6': 'claude', 'us.anthropic.claude-sonnet-5-6': 'claude', opus: 'claude', 'sonnet[1m]': 'claude',
    'gpt-6.2-sol': 'codex', 'o3-mini': 'codex', 'gpt-oss:20b': 'codex', 'gemini-4-argon-high': 'yildiz', 'google/gemma-3-27b': 'yildiz',
  }
  for (const [id, karakter] of Object.entries(beklenen)) expect([id, modelMaskotu(id)]).toEqual([id, karakter])
})

test('tanınmayan model robot kalır', () => {
  for (const id of ['', undefined, 'zephyr-orbit-3-2', 'mistral-large-2', 'openrouter/auto', 'mimo-v2', 'opusculum-1', 'metal-7b', 'grokking-1']) expect([id, modelMaskotu(id)]).toEqual([id, 'robot'])
})

test('şirket öneki görünen adı bozmaz', () => {
  expect(modelAyristir('zai-glm-4.6').gorunen).toBe('GLM-4.6')
  expect(modelAyristir('meta-llama-3.1-70b').gorunen).toBe(modelAyristir('llama-3.1-70b').gorunen)
  expect(modelAyristir('qwq-32b').saglayici).toBe('alibaba')
  expect(modelAyristir('moonshot-v1-128k').saglayici).toBe('moonshot')
})

test('her karakter 18 pozun tamamını tuvalde ve paletinde çizer', () => {
  for (const takim of [GENEL, YEREL]) for (const [ad, m] of Object.entries(takim) as Array<[string, Maskot]>) {
    for (const p of POZLAR) {
      const g = m.ciz(p)
      expect([g.w, g.h]).toEqual([TUVAL, TUVAL])
      const renksiz = [...new Set(g.p)].filter(c => c && c !== '~' && !m.renk[c])
      expect([ad, p, renksiz]).toEqual([ad, p, []])
      expect(g.p.filter(Boolean).length).toBeGreaterThan(300)
    }
  }
})

test('altı yeni karakterin yazma kareleri ve özel hareketi ayrıdır', () => {
  const resim = (m: Maskot, p: (typeof POZLAR)[number]) => m.ciz(p).p.join('|')
  for (const m of Object.values(DUNYA)) for (const [a, b] of [['yaz1', 'yaz2'], ['on1', 'on2'], ['yan1', 'yan2'], ['arka1', 'arka2'], ['el1', 'el2'], ['dur', 'kirp']] as const) expect(resim(m, a) === resim(m, b)).toBe(false)
  // ay uyurken hilale döner: dolu hücre sayısı belirgin azalır
  const dolu = (p: (typeof POZLAR)[number]) => DUNYA.kimi.ciz(p).p.filter(c => c === 'A' || c === 'B' || c === 'C').length
  expect(dolu('uyu')).toBeLessThan(dolu('dur') * 0.7)
})

test('yayın kopyası aynı anahtarları taşır, yerel Codex çizimini ve adları taşımaz', () => {
  expect(Object.keys(GENEL).sort()).toEqual(Object.keys(YEREL).sort())
  expect(/harici|clawd/i.test(JSON.stringify(Object.values(GENEL).map(m => [m.ad, m.renk])))).toBe(false)
  // yayın paketinde kadro zaten budur: karşılaştırılacak ikinci çizim yoktur
  // Claude'un karakteri ikisinde de Clawd'dır
  expect(GENEL.claude).toBe(YEREL.claude)
  if (YEREL !== GENEL) for (const ad of ['codex', 'gezegen'] as const) expect(GENEL[ad].ciz('dur').p.join('|') === YEREL[ad].ciz('dur').p.join('|')).toBe(false)
  for (const ad of Object.keys(DUNYA) as Array<keyof typeof DUNYA>) expect(GENEL[ad]).toBe(YEREL[ad])
})

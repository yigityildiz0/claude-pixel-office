// Genel model kimliği ayrıştırıcı. Ofisin bütün model adları buradan geçer: bugünkü Cetvel çıktısı
// (ajanlar.json `model`), Claude Code'un kendi olayları (turn.step, agent.spawn) ve kabuk çağrıları.
// Cetvel ileride `model_bilgi` yayınlarsa o aynı kimlik için önce kullanılır (isteğe bağlı; hiçbir
// özellik ona bağlı değildir).
//
// Kural sabit bir model listesine DAYANMAZ: yeni bir model adı ("gpt-7-nova", "gemini-5-zircon-high",
// "claude-opus-6") kendiliğinden okunur.
// - Sağlayıcı yalnız ilk parçanın önek tablosundan gelir (claude/anthropic, gpt|o\d|codex|openai, gemini,
//   deepseek, glm, qwen, llama, mistral, grok …); "us.anthropic.", "models/", "openai/" gibi önekler atılır.
// - Aile: sağlayıcı önekinden sonraki ilk alfabetik parça (opus, sol, neon, flash …).
// - Sürüm: ilk ardışık sayı parçaları ("5","5" → "5.5"; "v4","1" → "4.1"); 4+ haneli sayı (20241022) tarihtir.
// - Efor: sondaki {minimal,low,medium,high,xhigh,max,ultra} parçası, ':' sonrası ya da "(High)" biçimi;
//   ama yalnız geriye bir aile adı kalıyorsa ("qwen3-max", "gemini-ultra" addır) ve "-codex-max" hiçbir
//   zaman efor değildir. "-lite", "-tiered", "-flash" varyanttır.
// - "latest", "preview", "tiered" gibi etiketler adı değiştirmez (gösterimde düşer).
// - Sağlayıcısı tanınmayan kimlik olduğu gibi (efor ve pencere eki atılmış) gösterilir.

import type { MaskotAdi } from './maskot-ortak'

export type ModelBilgi = {
  /** gelen kimlik (kırpılmış) */
  ham: string
  /** 'anthropic' | 'openai' | 'google' | 'deepseek' | 'zhipu' | 'alibaba' | 'meta' | 'mistral' | 'xai' | 'xiaomi' | 'moonshot' */
  saglayici?: string
  aile?: string
  surum?: string
  varyant?: string
  efor?: string
  tarih?: string
  /** the version came after the name ('mistral-large-2'): it is said after it too */
  surumSonda?: boolean
  /** "GPT-6.2 Sol", "Gemini 4 Neon", "Claude Opus 5.5" */
  gorunen: string
}

type Saglayici = { kalip: RegExp; id: string; marka?: string }

/** Önek tablosu: yalnız ilk parçaya bakılır; model adı listesi tutulmaz. */
const SAGLAYICILAR: readonly Saglayici[] = [
  { kalip: /^claude$/, id: 'anthropic', marka: 'Claude' },
  { kalip: /^(gpt|chatgpt)$/, id: 'openai', marka: 'GPT' },
  { kalip: /^codex$/, id: 'openai', marka: 'Codex' },
  { kalip: /^openai$/, id: 'openai', marka: 'OpenAI' },
  { kalip: /^o\d{1,2}$/, id: 'openai' },
  { kalip: /^gemini$/, id: 'google', marka: 'Gemini' },
  { kalip: /^gemma$/, id: 'google', marka: 'Gemma' },
  { kalip: /^deepseek$/, id: 'deepseek', marka: 'DeepSeek' },
  { kalip: /^(glm|chatglm)$/, id: 'zhipu', marka: 'GLM' },
  { kalip: /^qwen$/, id: 'alibaba', marka: 'Qwen' },
  { kalip: /^qwq$/, id: 'alibaba', marka: 'QwQ' },
  { kalip: /^llama$/, id: 'meta', marka: 'Llama' },
  { kalip: /^(mistral|mixtral|codestral|ministral|magistral|devstral)$/, id: 'mistral' },
  { kalip: /^grok$/, id: 'xai', marka: 'Grok' },
  { kalip: /^mimo$/, id: 'xiaomi', marka: 'MiMo' },
  { kalip: /^kimi$/, id: 'moonshot', marka: 'Kimi' },
  { kalip: /^moonshot$/, id: 'moonshot', marka: 'Moonshot' },
]

/** Kimliğin başına yapışan şirket ya da çalıştırıcı adı: ardından tanınan bir önek geliyorsa atılır ("meta-llama-3.1"). */
const SAHIP = /^(zhipu|zhipuai|zai|moonshotai|moonshot|xai|meta|ollama|lmstudio|alibaba)$/

/** Efor sözcükleri: kimliğin sonunda, ':' sonrasında ya da "(High)" içinde. */
const EFOR = /^(minimal|low|medium|high|xhigh|max|ultra)$/
/** Adı değiştirmeyen etiketler: gösterimde düşer. */
const GURULTU = new Set(['latest', 'preview', 'exp', 'experimental', 'tiered', 'next', 'beta', 'alpha', 'rc', 'stable', 'snapshot', 'default'])

const cap = (w: string): string => (w ? w.charAt(0).toUpperCase() + w.slice(1) : w)

/** Bir parçayı harf/sayı sınırında böler ("qwen3" → qwen, 3); özel biçimler bütün kalır. */
function bol(tok: string): string[] {
  if (/^v\d+$/.test(tok) || /^\d+[bmke]$/.test(tok) || /^\d+o$/.test(tok) || /^o\d{1,2}$/.test(tok) || /^[a-z]\d+$/.test(tok)) return [tok]
  return tok.match(/[a-z]+|\d+/g) ?? []
}

/** Yol ve bulut önekleri atılmış küçük harfli kimlik: "models/…", "openai/…", "us.anthropic.…". */
function onekAt(s: string): string {
  let out = s.toLowerCase()
  if (out.includes('/')) out = out.slice(out.lastIndexOf('/') + 1)

  return out.replace(/^(?:[a-z]{2,8}\.)?anthropic\./, '')
}

/** Kimliğin parçaları (önek atılmış, harf/sayı sınırında bölünmüş). */
const parcala = (s: string): string[] => {
  const toks = onekAt(s)
    .split(/[-_.:@\s]+/)
    .filter(Boolean)
    .flatMap(bol)
  const [sahip, sonraki] = toks

  return sahip !== undefined && sonraki !== undefined && SAHIP.test(sahip) && SAGLAYICILAR.some(p => p.kalip.test(sonraki)) ? toks.slice(1) : toks
}

/** Kimlikte sağlayıcı öneki dışında bir aile adı (alfabetik, etiket olmayan parça) var mı ('o3' kendisi ailedir). */
function aileVar(s: string): boolean {
  const toks = parcala(s)
  const first = toks[0]
  if (first !== undefined && /^o\d{1,2}$/.test(first)) return true
  const rest = first !== undefined && SAGLAYICILAR.some(p => p.kalip.test(first)) ? toks.slice(1) : toks

  // (a model code such as 'k2' is a name too: 'kimi-k2-high' is K2 at high effort)
  return rest.some(tok => (/^[a-z]+$/.test(tok) && !GURULTU.has(tok)) || (/^[a-z]{1,2}\d+$/.test(tok) && !/^v\d+$/.test(tok)))
}

/**
 * Gelen kimlikten efor ekini ayırır: '(High)', ':high', '-high' (ve '-max', '-ultra'). Sondaki sözcük
 * yalnız geriye bir aile adı kalıyorsa efordur ("gemini-4-neon-max" efor, "qwen3-max" ve "gemini-ultra"
 * ad); "-codex-max" bir varyanttır. Efor yoksa kimlik olduğu gibi döner.
 */
export function eforAyir(s: string): { kok: string; efor?: string } {
  const shown = /^(.*\S)\s*\(\s*(minimal|low|medium|high|xhigh|max|ultra)\s*\)$/i.exec(s)
  if (shown) return { kok: (shown[1] as string).trim(), efor: (shown[2] as string).toLowerCase() }
  const colon = /^(.*[a-z0-9])\s*:\s*([a-z]+)$/i.exec(s)
  if (colon && EFOR.test((colon[2] as string).toLowerCase())) return { kok: colon[1] as string, efor: (colon[2] as string).toLowerCase() }
  const tail = /^(.*[a-z0-9])[-_ ]([a-z]+)$/i.exec(s)
  if (tail) {
    const head = tail[1] as string
    const w = (tail[2] as string).toLowerCase()
    if (EFOR.test(w) && !/(^|[-_ .])codex$/i.test(head) && aileVar(head)) return { kok: head, efor: w }
  }

  return { kok: s }
}

/** Bir model kimliğini parçalarına ayırır (hiçbir girdide atmaz). */
export function modelAyristir(ham: string): ModelBilgi {
  const raw = String(ham ?? '').trim().slice(0, 120)
  const e = eforAyir(raw.replace(/\[[^\]]*\]$/, '').trim())
  const toks = parcala(e.kok)
  const out: ModelBilgi = { ham: raw, gorunen: '' }
  if (e.efor) out.efor = e.efor
  let i = 0
  let marka: string | undefined
  const first = toks[0]
  const sg = first === undefined ? undefined : SAGLAYICILAR.find(p => p.kalip.test(first))
  if (sg && first !== undefined) {
    out.saglayici = sg.id
    marka = sg.marka ?? cap(first)
    // OpenAI o serisi ("o3-mini"): önek ailenin kendisidir
    if (/^o\d/.test(first)) {
      out.aile = first
      marka = undefined
    }
    i = 1
  }
  const surum: string[] = []
  let surumBitti = false
  const ad: string[] = []
  let boyut: string | undefined
  // a one-letter model code ('k2', 'r1') keeps the digits that follow it ('k2.5')
  let afterCode = false
  for (; i < toks.length; i++) {
    const tok = toks[i] as string
    if (afterCode && /^\d{1,3}$/.test(tok)) {
      ad[ad.length - 1] += `.${Number(tok)}`
      continue
    }
    afterCode = false
    if (/^[a-z]\d+$/.test(tok) && !/^v\d+$/.test(tok) && !/^o\d{1,2}$/.test(tok)) {
      ad.push(tok)
      afterCode = true
      surumBitti = true
      continue
    }
    if (/^\d+$/.test(tok)) {
      if (tok.length >= 4) {
        out.tarih = out.tarih ?? tok
        if (surum.length) surumBitti = true
        continue
      }
      if (!surumBitti) {
        if (ad.length && !surum.length) out.surumSonda = true
        surum.push(String(Number(tok)))
      }
      continue
    }
    if (/^v\d+$/.test(tok)) {
      if (!surum.length && !surumBitti) surum.push(tok.slice(1))
      else if (surum.length) surumBitti = true
      continue
    }
    if (/^\d+o$/.test(tok)) {
      if (!surum.length) surum.push(tok)
      surumBitti = true
      continue
    }
    if (/^\d+[bmke]$/.test(tok)) {
      boyut = boyut ?? tok.toUpperCase()
      continue
    }
    if (surum.length) surumBitti = true
    if (GURULTU.has(tok)) continue
    ad.push(tok)
  }
  if (surum.length) out.surum = surum.join('.')
  if (!out.aile && ad.length) out.aile = ad.shift()
  if (ad.length) out.varyant = ad.join('-')
  // a provider no prefix names: the id's own words, made readable (its effort and window marks off), never a guess
  out.gorunen = (out.saglayici ? gorunenAd(out, marka, boyut) : okunur(e.kok).slice(0, 48)) || raw
  if (boyut && out.aile === 'oss') out.varyant = out.varyant ? `${out.varyant}-${boyut.toLowerCase()}` : boyut.toLowerCase()

  return out
}

/** Tanınmayan kimlik okunur biçimde, sırası bozulmadan: 'zephyr-orbit-3-2' → 'Zephyr Orbit 3.2'. */
function okunur(kok: string): string {
  const out: string[] = []
  for (const p of kok.slice(kok.lastIndexOf('/') + 1).split(/[-_\s]+/).filter(Boolean)) {
    const son = out[out.length - 1]
    if (/^\d{6,}$/.test(p)) continue
    if (/^\d{1,3}$/.test(p) && son !== undefined && /^\d{1,3}$/.test(son)) out[out.length - 1] = `${son}.${p}`
    else out.push(p === p.toLowerCase() ? cap(p) : p)
  }

  return out.join(' ')
}

/** Bir sağlayıcının biçimiyle tam ad. */
function gorunenAd(b: ModelBilgi, marka: string | undefined, boyut?: string): string {
  const aile = b.aile ? cap(b.aile) : ''
  const rest = b.varyant ? b.varyant.split('-').map(cap).join(' ') : ''
  const join = (...p: Array<string | undefined>) => p.filter(x => x).join(' ')
  switch (b.saglayici) {
    case 'anthropic':
      return join('Claude', aile, b.surum, rest)
    case 'openai':
      if (b.aile === 'oss') return join(`GPT-OSS`, boyut, rest)
      if (marka === 'GPT') return join(`GPT${b.surum ? `-${b.surum}` : ''}`, aile, rest)
      if (marka) return join(marka, b.surum, aile, rest)
      return join(b.aile ?? '', b.surum, rest)
    case 'deepseek':
      return join('DeepSeek', b.surum ? `V${b.surum}` : '', aile, rest)
    case 'zhipu':
      return join(`GLM${b.surum ? `-${b.surum}` : ''}`, aile, rest)
    default:
      if (b.surumSonda) return join(marka, aile, rest, b.surum)
      if (marka) return join(marka, b.surum, aile, rest)
      return join(aile, b.surum, rest)
  }
}

/** Ofiste masa plakasının kısa adı: Claude modellerinde marka düşer ("Opus 5.5"); ötekiler tam adıyla. */
export function kisaAd(b: ModelBilgi): string {
  if (b.saglayici === 'anthropic') {
    const parts = [b.aile ? cap(b.aile) : 'Claude', b.surum, b.varyant ? b.varyant.split('-').map(cap).join(' ') : ''].filter(x => x)
    return parts.join(' ')
  }

  return b.gorunen
}

// —— Cetvel'in verdiği model bilgisi: aynı ham kimlik için önce o kullanılır ————————————————

const CETVEL_BILGI = new Map<string, ModelBilgi>()
const anahtar = (ham: string): string => ham.trim().toLowerCase()

/** Bir kimliğin bilgisi: Cetvel'inki varsa (isteğe bağlı `model_bilgi`) o, yoksa bu modülün ayrıştırması. */
export function modelBilgisi(ham: string): ModelBilgi {
  return CETVEL_BILGI.get(anahtar(ham)) ?? modelAyristir(ham)
}

// —— model kimliği → ofisteki karakter ————————————————————————————————————————————

const KARAKTER: Readonly<Record<string, MaskotAdi>> = {
  anthropic: 'claude', openai: 'codex', google: 'yildiz', deepseek: 'deepseek', zhipu: 'glm', alibaba: 'qwen', moonshot: 'kimi', xai: 'grok', meta: 'llama',
}
/** Kimlik ailesini söylemiyorsa sahibi söyler: yol parçası ("z-ai/…") ya da baştaki şirket adı. */
const SAHIP_KARAKTER: ReadonlyArray<readonly [RegExp, MaskotAdi]> = [
  [/^(anthropic|claude)$/, 'claude'],
  [/^openai$/, 'codex'],
  [/^(google|gemini)$/, 'yildiz'],
  [/^deepseek(-ai)?$/, 'deepseek'],
  [/^(z-?ai|zhipu(ai)?|thudm)$/, 'glm'],
  [/^qwen$/, 'qwen'],
  [/^moonshot(ai)?$/, 'kimi'],
  [/^x-?ai$/, 'grok'],
  // yerel çalıştırıcılar en sonda: aile belliyse o kazanır ("ollama/qwen3:8b" baykuştur)
  [/^(meta(-llama)?|ollama|lm-?studio|llama-?cpp)$/, 'llama'],
]

/**
 * Bir model kimliğinin karakteri; tek karar yeri burasıdır. Önce modelin ailesi, sonra yolundaki ya da
 * başındaki sahip adı, en son adının içinde geçen "llama" bakılır. Tanınmayan her kimlik robottur.
 */
export function modelMaskotu(ham: string | undefined): MaskotAdi {
  const id = String(ham ?? '').trim().toLowerCase().slice(0, 120)
  if (!id) return 'robot'
  const s = modelAyristir(id).saglayici
  if (s) return KARAKTER[s] ?? 'robot'
  // Claude Code'un kısa adları ("opus", "sonnet") sağlayıcı öneki taşımaz
  if (/^(opus|sonnet|haiku|fable)(?![a-z])/.test(id)) return 'claude'
  const yol = id.split('/')
  const son = yol.pop() as string
  const adaylar = [...yol.reverse(), ...(/^[a-z]{2,8}\.[a-z]/.test(son) ? son.split('.').slice(0, 2) : []), son.split(/[-_.:]/)[0] as string]
  for (const a of adaylar) {
    const bulunan = SAHIP_KARAKTER.find(([k]) => k.test(a))
    if (bulunan) return bulunan[1]
  }

  return /llama/.test(son) ? 'llama' : 'robot'
}

// —— Claude CLI takma adları ('opus', 'sonnet', 'opusplan'): sürüm görülen tam kimliklerden öğrenilir ——

// —— oturum karması: Cetvel ile aynı FNV-1a 32 (UTF-8) ———————————————————————————————


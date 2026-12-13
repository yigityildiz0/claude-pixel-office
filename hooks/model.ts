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
  { kalip: /^glm$/, id: 'zhipu', marka: 'GLM' },
  { kalip: /^qwen$/, id: 'alibaba', marka: 'Qwen' },
  { kalip: /^llama$/, id: 'meta', marka: 'Llama' },
  { kalip: /^(mistral|mixtral|codestral|ministral|magistral|devstral)$/, id: 'mistral' },
  { kalip: /^grok$/, id: 'xai', marka: 'Grok' },
  { kalip: /^mimo$/, id: 'xiaomi', marka: 'MiMo' },
  { kalip: /^kimi$/, id: 'moonshot', marka: 'Kimi' },
]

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
const parcala = (s: string): string[] =>
  onekAt(s)
    .split(/[-_.:@\s]+/)
    .filter(Boolean)
    .flatMap(bol)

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
  // a provider no prefix names: the id as it came (its effort and window marks off), never a guess
  out.gorunen = (out.saglayici ? gorunenAd(out, marka, boyut) : e.kok.replace(/\s+/g, ' ').slice(0, 48)) || raw
  if (boyut && out.aile === 'oss') out.varyant = out.varyant ? `${out.varyant}-${boyut.toLowerCase()}` : boyut.toLowerCase()

  return out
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

/**
 * En kısa okunur ad (dar bir masa kartı için): Claude'da aile + sürüm ("Opus 6"); ötekilerde sayı taşıyan
 * ilk sözcük ("GPT-7", "GLM-5.3") ya da ilk iki sözcük ("Gemini 5", "Kimi K2.5"). Liste tutmaz.
 */
export function enKisaAd(b: ModelBilgi): string {
  if (b.saglayici === 'anthropic') return [b.aile ? cap(b.aile) : 'Claude', b.surum].filter(x => x).join(' ')
  const words = (b.saglayici ? b.gorunen : b.gorunen.replace(/[-_]+/g, ' ')).split(' ').filter(Boolean)
  const first = words[0] ?? ''
  if (/\d/.test(first) || words.length < 2) return first

  return `${first} ${words[1]}`
}

// —— Cetvel'in verdiği model bilgisi: aynı ham kimlik için önce o kullanılır ————————————————

const CETVEL_BILGI = new Map<string, ModelBilgi>()
const BILGI_MAX = 64

const anahtar = (ham: string): string => ham.trim().toLowerCase()

/** Cetvel'in ayrıştırdığı bir modeli hatırlar (en çok 64; en eskisi düşer). */
export function cetvelBilgisi(b: ModelBilgi): void {
  const k = anahtar(b.ham)
  if (!k) return
  // efor eki ayrılmış hâli de: masa modeli eksiz tutar ('gemini-4-neon-xhigh' → 'gemini-4-neon')
  for (const key of new Set([k, anahtar(eforAyir(b.ham).kok)])) {
    CETVEL_BILGI.delete(key)
    CETVEL_BILGI.set(key, b)
  }
  while (CETVEL_BILGI.size > BILGI_MAX) {
    const old = CETVEL_BILGI.keys().next().value
    if (old === undefined) break
    CETVEL_BILGI.delete(old)
  }
}

/** Bir kimliğin bilgisi: Cetvel'inki varsa (isteğe bağlı `model_bilgi`) o, yoksa bu modülün ayrıştırması. */
export function modelBilgisi(ham: string): ModelBilgi {
  return CETVEL_BILGI.get(anahtar(ham)) ?? modelAyristir(ham)
}

/** Yalnız testler için: Cetvel önbelleğini boşaltır. */
export function cetvelBilgisiniSil(): void {
  CETVEL_BILGI.clear()
}

// —— Claude CLI takma adları ('opus', 'sonnet', 'opusplan'): sürüm görülen tam kimliklerden öğrenilir ——

/**
 * Başlangıç değerleri: CLI'ın bugünkü üç takma adı; daha yeni bir tam kimlik görülünce kendiliğinden
 * güncellenir, başka bir aile de ilk tam kimliğiyle öğrenilir (tohumda model önerisi yoktur).
 */
const TAKMA_TOHUM: Readonly<Record<string, string>> = { opus: '5.5', sonnet: '5.5', haiku: '5.5' }
const takma = new Map<string, string>(Object.entries(TAKMA_TOHUM))
const TAKMA_MAX = 16

/** İki sürümü karşılaştırır ("5.10" > "5.9"). */
export function surumKarsilastir(a: string, b: string): number {
  const x = a.split('.').map(Number)
  const y = b.split('.').map(Number)
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] ?? 0) - (y[i] ?? 0)
    if (d !== 0) return d
  }

  return 0
}

/**
 * Bir tam Claude kimliğinden ('claude-opus-6', 'claude-fable-5-2') takma adın sürümünü öğrenir: en yüksek
 * görülen kalır. Değiştiyse true.
 */
export function takmaAdOgren(ham: string | undefined): boolean {
  if (!ham) return false
  const b = modelAyristir(ham)
  if (b.saglayici !== 'anthropic' || !b.aile || !b.surum || !/^[a-z]{3,16}$/.test(b.aile)) return false
  const was = takma.get(b.aile)
  if (was !== undefined && surumKarsilastir(b.surum, was) <= 0) return false
  if (was === undefined && takma.size >= TAKMA_MAX) return false
  takma.set(b.aile, b.surum)

  return true
}

/** Öğrenilen takma adlar (kalıcı kayıt için). */
export const takmaAdlar = (): Record<string, string> => Object.fromEntries(takma)

/** Kayıttan gelen takma adları ekler (yalnız daha yeni sürümler). */
export function takmaAdYukle(kayit: unknown): void {
  if (!kayit || typeof kayit !== 'object') return
  for (const [k, v] of Object.entries(kayit as Record<string, unknown>)) {
    if (typeof v !== 'string' || !/^[a-z]{3,16}$/.test(k) || !/^\d{1,3}(\.\d{1,3}){0,2}$/.test(v)) continue
    const was = takma.get(k)
    if (was === undefined ? takma.size < TAKMA_MAX : surumKarsilastir(v, was) > 0) takma.set(k, v)
  }
}

/** Yalnız testler için: takma adları başlangıç değerlerine döndürür. */
export function takmaAdSifirla(): void {
  takma.clear()
  for (const [k, v] of Object.entries(TAKMA_TOHUM)) takma.set(k, v)
}

/**
 * Sayısız bir kimlik bir Claude takma adıysa ('sonnet', 'opusplan', 'claude-opus') ailesi ve öğrenilen
 * sürümü; değilse undefined.
 */
export function takmaAdCoz(id: string): { aile: string; surum: string } | undefined {
  const m = id.trim().toLowerCase().replace(/\[[^\]]*\]$/, '').replace(/^claude[-_ ]/, '')
  if (m === '' || /\d/.test(m)) return undefined
  const fams = [...takma.keys()].sort((a, b) => b.length - a.length)
  for (const f of fams) if (m === f || m.startsWith(f)) return { aile: f, surum: takma.get(f) as string }

  return undefined
}

// —— oturum karması: Cetvel ile aynı FNV-1a 32 (UTF-8) ———————————————————————————————

/** Bir metnin UTF-8 baytları (çalışma ortamında TextEncoder olmasa da). */
function utf8(text: string): number[] {
  const out: number[] = []
  for (const ch of text) {
    const c = ch.codePointAt(0) ?? 0
    if (c < 0x80) out.push(c)
    else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f))
    else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f))
    else out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 0x3f), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f))
  }

  return out
}

/** FNV-1a 32 bit, metnin UTF-8 baytları üzerinden. */
export function fnv1a32(text: string): number {
  let h = 0x811c9dc5
  for (const byte of utf8(text)) {
    h ^= byte & 0xff
    h = Math.imul(h, 0x01000193) >>> 0
  }

  return h >>> 0
}

/**
 * Cetvel'in (isteğe bağlı, ileride gelebilecek) `oturum` alanı: "s-" + FNV-1a 32("<platform_kod>:<oturum
 * kimliği>") 8 küçük onaltılık hane (Cetvel `oturum_karma` ile aynı).
 */
export function oturumKarmasi(platformKod: string, oturumId: string): string {
  return `s-${fnv1a32(`${platformKod}:${oturumId}`).toString(16).padStart(8, '0')}`
}

const KIMLIK_ONEK: Readonly<Record<string, string>> = { codex: 'cx', antigravity: 'ag', claude_dis: 'cl' }
const FNV64_OFSET = 0xcbf29ce484222325n
const FNV64_CARPAN = 0x100000001b3n
const U64 = 0xffffffffffffffffn

/**
 * Cetvel'in bugünkü `kimlik` karması (`kimlik_karma`): platform kodu, bir 0 baytı ve yerel kimliğin
 * UTF-8 baytları üzerinde FNV-1a 64, platformun önekiyle ("cl-" + 16 onaltılık hane). Bir Claude Code
 * oturumunun kök ajanı bu karmayla yayınlanırsa bu sohbetin kendisi tanınır (yeni alan gerekmez).
 */
export function kimlikKarma(platformKod: string, yerel: string): string {
  let h = FNV64_OFSET
  for (const b of [...utf8(platformKod), 0, ...utf8(yerel)]) {
    h ^= BigInt(b)
    h = (h * FNV64_CARPAN) & U64
  }

  return `${KIMLIK_ONEK[platformKod] ?? 'xx'}-${h.toString(16).padStart(16, '0')}`
}

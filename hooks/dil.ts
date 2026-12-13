// Dil: kullanıcıya görünen metinlerin tek tablosu (Türkçe + İngilizce) ve dil seçimi.
//
// Yöntem (gettext gibi): kod Türkçe metni yazar, `t()` İngilizce dildeyse karşılığını bu tablodan
// verir. Böylece Türkçe metin kodda okunur kalır, testler ve eski kayıtlar bozulmaz; İngilizce paket
// aynı koddan çıkar (yalnız VARSAYILAN_DIL değişir). Yer tutucular `{ad}` biçimindedir.
//
// Seçim: plugin userConfig `dil` ('tr' | 'en' | 'otomatik'), `/ofis dil <tr|en|otomatik>` ile de
// değişir (prefs). 'otomatik': Claude Code'un `language` ayarı, sonra LC_ALL / LC_MESSAGES / LANG,
// sonra çalışma ortamının Intl yerel ayarı; hiçbiri yoksa paketin varsayılanı.
import type { EngineInterface } from 'claude-code'
import { EN as SOZLUK, PATTERNS } from './dil-sozluk'

export type Lang = 'tr' | 'en'
export type LangSetting = 'tr' | 'en' | 'otomatik'

/** Paketin yerel varsayılanı: Türkçe paket 'tr'. İngilizce paket yalnız bu satırı 'en' yapar. */
export const VARSAYILAN_DIL: Lang = 'tr'

let LANG: Lang = VARSAYILAN_DIL

/** Şu anki arayüz dili. */
export const dil = (): Lang => LANG

/** Arayüz dilini değiştirir; değiştiyse true. */
export function setDil(next: Lang): boolean {
  if (next === LANG) return false
  LANG = next
  return true
}

/** userConfig ya da `/ofis dil` değeri → ayar; tanınmayan değer undefined. */
export function parseLangSetting(raw: unknown): LangSetting | undefined {
  if (typeof raw !== 'string') return undefined
  const v = raw.trim().toLocaleLowerCase('en-US')
  if (v === 'tr' || v === 'turkish' || v === 'türkçe' || v === 'turkce') return 'tr'
  if (v === 'en' || v === 'english' || v === 'ingilizce' || v === 'i̇ngilizce') return 'en'
  if (v === 'otomatik' || v === 'auto' || v === 'system' || v === 'sistem' || v === '') return 'otomatik'
  return undefined
}

/** Bir yerel ayar ya da dil adından 'tr' / 'en' ("tr-TR", "Turkish", "en_US.UTF-8"); bilinmiyorsa undefined. */
export function langFromLocale(raw: unknown): Lang | undefined {
  if (typeof raw !== 'string') return undefined
  const v = raw.trim().toLocaleLowerCase('en-US')
  if (!v || v === 'c' || v === 'posix') return undefined
  if (v === 'tr' || v.startsWith('tr-') || v.startsWith('tr_') || v.includes('turkish') || v.includes('türkçe') || v.includes('turkce')) return 'tr'
  if (v === 'en' || v.startsWith('en-') || v.startsWith('en_') || v.includes('english')) return 'en'
  // başka açık bir yerel ayar (de-DE, fr_FR.UTF-8): Türkçe değil, İngilizce
  if (/^[a-z]{2,3}([-_][a-z0-9]+)*(\..*)?$/i.test(v)) return 'en'
  return undefined
}

/** Ayardan etkin dil. 'otomatik' sırayla Claude ayarına, ortam değişkenlerine ve Intl'e bakar. */
export async function resolveLang($: EngineInterface, setting: LangSetting): Promise<Lang> {
  if (setting === 'tr' || setting === 'en') return setting
  try {
    const fromSettings = langFromLocale(await $.settings.read({ key: 'language' }))
    if (fromSettings) return fromSettings
  } catch {
    // ayarlar okunamadı: ortama bakılır
  }
  for (const name of ['LC_ALL', 'LC_MESSAGES', 'LANG'] as const) {
    try {
      const raw = name === 'LC_ALL' ? await $.env.get('LC_ALL') : name === 'LC_MESSAGES' ? await $.env.get('LC_MESSAGES') : await $.env.get('LANG')
      const found = langFromLocale(raw)
      if (found) return found
    } catch {
      // yok
    }
  }
  try {
    const found = langFromLocale(Intl.DateTimeFormat().resolvedOptions().locale)
    if (found) return found
  } catch {
    // Intl yok
  }

  return VARSAYILAN_DIL
}

/** Aynı Türkçe sözün bağlama göre farklı İngilizcesi olduğunda: iki karşılık doğrudan verilir. */
export const iki = (tr: string, en: string): string => (LANG === 'en' ? en : tr)

/** Yüzde: TR `%63`, EN `63%`. */
export function pct(n: number | undefined): string {
  const v = typeof n === 'number' && Number.isFinite(n) ? Math.round(n) : 0
  return LANG === 'en' ? `${v}%` : `%${v}`
}

/** Yüzde ya da bilinmiyorsa '—' (bilinmeyen bağlam '%0' diye okunmasın). */
export const pctOrDash = (n: number | undefined): string => (typeof n === 'number' && Number.isFinite(n) ? pct(n) : '—')

/** Bir sayının yerel biçimi (TR ondalık virgül, EN nokta), en çok `digits` ondalık. */
export function num(n: number, digits = 1): string {
  const f = 10 ** digits
  const r = Math.round(n * f) / f
  const s = String(r)
  return LANG === 'en' ? s : s.replace('.', ',')
}

/** Saat biçimi için yerel etiket. */
export const localeTag = (): string => (LANG === 'en' ? 'en-US' : 'tr-TR')

/**
 * Türkçe metnin etkin dildeki hâli: İngilizcede tablodaki karşılığı (yoksa Türkçesi), sonra
 * `{ad}` yer tutucuları doldurulur.
 */
export function t(tr: string, vars?: Readonly<Record<string, string | number | undefined>>): string {
  const base = LANG === 'en' ? EN[tr] ?? L(tr) : tr
  if (!vars) return base
  return base.replace(/\{(\w+)\}/g, (all, k: string) => {
    const v = vars[k]
    // a word handed in (an effort, a title) reads in the language too
    return v === undefined ? '' : typeof v === 'string' ? L(v) : String(v)
  })
}

/** Unvanlar ve masa adları: kayıtta Türkçe tutulur (mantık bunlara bakar), çizimde çevrilir. */
const TITLE_EN: Readonly<Record<string, string>> = {
  Patron: 'Boss',
  Asistan: 'Assistant',
  'Dış Uzman': 'Outside Expert',
  'Yedek Patron': 'Deputy Boss',
  'Test Mühendisi': 'Test Engineer',
  Dedektif: 'Detective',
  Denetçi: 'Reviewer',
  Kontrolcü: 'Checker',
  Mimar: 'Architect',
  Planlamacı: 'Planner',
  Tasarımcı: 'Designer',
  Muhasebeci: 'Accountant',
  Arşivci: 'Archivist',
  Gezgin: 'Explorer',
  Çevirmen: 'Translator',
  Temizlikçi: 'Cleaner',
  Haberci: 'Messenger',
  İnşaatçı: 'Builder',
  Yazılımcı: 'Developer',
  Kâşif: 'Scout',
  Rehber: 'Guide',
  Klon: 'Clone',
  Değerlendirici: 'Evaluator',
  Eleştirmen: 'Critic',
  Genel: 'General',
  Hızlı: 'Quick',
  Dengeli: 'Balanced',
  Derin: 'Deep',
  Araştırmacı: 'Researcher',
  'İş akışı': 'Workflow',
  'Dış işçi': 'Outside worker',
  Ajan: 'Agent',
  Dışarıdan: 'Outside',
  'eski çalışan': 'former worker',
  'başka oturum': 'another session',
  Ofis: 'Office',
}

/** Bir masa adının etkin dildeki hâli: 'Yazılımcı 2' → 'Developer 2'. Bilinmeyen ad olduğu gibi döner. */
export function adGoster(name: string): string {
  if (LANG !== 'en' || !name) return name
  const m = /^(.*?)(\s+\d+)?$/.exec(name)
  const head = m?.[1] ?? name
  const tail = m?.[2] ?? ''
  const hit = TITLE_EN[head]
  return hit ? `${hit}${tail}` : name
}

/**
 * İngilizce karşılıklar (anahtar: koddaki Türkçe metin). Yeni bir görünen metin eklerken buraya da
 * eklenir; `tests/altyapi.test.tsx` yer tutucuların iki dilde aynı olduğunu denetler.
 */
export const EN: Readonly<Record<string, string>> = {
  // —— panel ve araç çubuğu ——
  'Piksel Ofis': 'Pixel Office',
  Genel: 'General',
  'Ekip ({n})': 'Team ({n})',
  Bağlam: 'Context',
  'Ayarlar ▴': 'Settings ▴',
  'Ayarlar ▾': 'Settings ▾',
  'Oto-sıkıştırma: açık · {p}': 'Auto-compact: on · {p}',
  'Oto-sıkıştırma: kapalı': 'Auto-compact: off',
  'Şimdi sıkıştır': 'Compact now',
  'Hareket: açık': 'Motion: on',
  'Hareket: kapalı': 'Motion: off',
  'İpuçları: açık (titreyebilir)': 'Tooltips: on (may flicker)',
  'İpuçları: kapalı': 'Tooltips: off',
  'Tema: otomatik': 'Theme: auto',
  'Tema: açık': 'Theme: light',
  'Tema: koyu': 'Theme: dark',
  'Dil: Türkçe': 'Language: Turkish',
  'Dil: İngilizce': 'Language: English',
  'Dil: otomatik': 'Language: auto',
  'Bir çalışana tıkla: o ajanın konuşması ana ekranda açılır.': 'Click a worker to open that agent’s conversation in the main view.',
  '{n} işe alım': '{n} hired',
  '{n} araç': '{n} tools',
  'Bağlam dökümü hesaplanıyor (yerel tahmin, token harcamaz).': 'Working out the context breakdown (a local estimate, costs no tokens).',
  'Şimdi hesapla': 'Work it out now',
  Yenile: 'Refresh',
  'Son hesap {t} · kesin sayım için /context': 'Last worked out {t} · /context for the exact count',
  'CLAUDE OFİS · {d}': 'CLAUDE OFFICE · {d}',
  Çalışıyor: 'Working',
  Boşta: 'Idle',
  'Patron: {a} — {b}': 'Boss: {a} — {b}',
  'Bağlam {p} ({a} / {b})': 'Context {p} ({a} / {b})',
  'Ofis hazırlanıyor…': 'Setting up the office…',
  // —— komut ——
  'Piksel Ofis panelini açar: canlı piksel ofis, ekip, akış ve bağlam. `/ofis dil tr|en|otomatik` dili seçer.': 'Opens the Pixel Office pane: a live pixel office, the team, the feed and the context. `/ofis dil tr|en|otomatik` picks the language.',
  'Piksel Ofis paneli açıldı.': 'The Pixel Office pane is open.',
  'Panel açılamadı: {r}': 'The pane could not open: {r}',
  'Dil: {d} (etkin: {e}).': 'Language: {d} (in use: {e}).',
  'Kullanım: /ofis dil tr | en | otomatik': 'Usage: /ofis dil tr | en | otomatik',
  Türkçe: 'Turkish',
  İngilizce: 'English',
  otomatik: 'auto',
  // —— oto-sıkıştırma ——
  'Oto-sıkıştırma açık: bağlam {p} olunca': 'Auto-compact on: when the context reaches {p}',
  'Oto-sıkıştırma kapalı': 'Auto-compact off',
  'Sıkıştırma başlatılamadı: {e}': 'Could not start compacting: {e}',
  'Bağlam {p}: oto-sıkıştırılıyor (eşik {e})': 'Context {p}: auto-compacting (threshold {e})',
  'Oto-sıkıştırma başlatılamadı: {e}': 'Could not start auto-compact: {e}',
  // —— limitler ——
  '5 saat': '5-hour',
  Haftalık: 'Weekly',
  'Haftalık · {m}': 'Weekly · {m}',
  Harcama: 'Spend',
  'Piksel Ofis: {l} limiti {p}{r}': 'Pixel Office: {l} limit {p}{r}',
  ' · {t} sonra sıfırlanır': ' · resets in {t}',
  '{l} limiti {p} oldu': '{l} limit at {p}',
  'haftalık kullanım limiti doldu': 'weekly usage limit reached',
  '5 saatlik kullanım limiti doldu': '5-hour usage limit reached',
  '{l} kullanım limiti doldu': '{l} usage limit reached',
  'sıfırlanma zamanı bilinmiyor': 'reset time unknown',
  'ilk mesajla başlar': 'starts with the first message',
  'sıfırlanma {t} sonra · hız ölçülüyor': 'resets in {t} · measuring the pace',
  'sabit · sıfırlanma {t} sonra': 'steady · resets in {t}',
  "bu hızla {t}'de dolar · sıfırlanmadan {e} önce": 'at this pace full at {t} · {e} before the reset',
  'yenilenmede tahmini ≈{p} · {t} sonra': 'about {p} at the reset · in {t}',
  bilinmiyor: 'unknown',
  kritik: 'critical',
  dikkat: 'caution',
  rahat: 'fine',
  // —— hata akışı (küresel) ——
  'oturum girişi gerekli': 'sign-in needed',
  'ağ bağlantısı koptu': 'network connection lost',
  'sunucu aşırı yüklü': 'server overloaded',
  'hız sınırı · sırada bekliyor': 'rate limited · waiting in line',
  'istek zaman aşımına uğradı': 'the request timed out',
  'bağlam penceresi aşıldı': 'context window exceeded',
  'kredi ya da harcama limiti bitti': 'credits or spend limit ran out',
  'sunucu hata verdi': 'the server failed',
  'istek çok büyük': 'the request is too large',
  'çıktı sınırı aşıldı': 'output limit exceeded',
  'bir sorun oluştu': 'something went wrong',
  'Bir sorun oluştu': 'Something went wrong',
  'Bir aksilik oldu': 'Something went wrong',
  // —— akış satırları ——
  'işe başladı · {t}': 'started · {t}',
  'görevi bitirdi': 'finished the job',
  durduruldu: 'stopped',
  'yeni koşuya devretti': 'handed over to the new run',
  'görev kapandı': 'job closed',
  'yanıt vermiyor, masadan kalktı': 'not responding, left the desk',
  '{n} · süresi doldu': '{n} · timed out',
  '{n} · başladı{t}': '{n} · started{t}',
  '{n} · bitirdi{t}': '{n} · finished{t}',
  '{n} · hata verdi{t}': '{n} · failed{t}',
  '{n} · durduruldu': '{n} · stopped',
  '{n} · bitirdi': '{n} · finished',
  '{n} · hat kapandı': '{n} · line closed',
  'yeni istek · {t}': 'new request · {t}',
  'Bağlam sıkıştırılıyor ({m})': 'Compacting the context ({m})',
  elle: 'manual',
  'onayını bekliyor': 'waiting for your approval',
  'cevabını bekliyor': 'waiting for your answer',
  'oturum yeniden doğrulandı': 'signed in again',
  'onay bekliyor · {t}': 'waiting for approval · {t}',
  'izin verilmedi': 'not allowed',
  'bağlam penceresi doldu': 'context window full',
  '{l} hata verdi': '{l} failed',
  'yapamayacağını söyledi': 'said it cannot do it',
  'Tamamlandı ({t})': 'Done ({t})',
  'Durduruldu.': 'Stopped.',
  'Bir hata oldu.': 'An error occurred.',
  ' · {n} token üretildi': ' · {n} tokens written',
  'ulaşmadı · {t}': 'not delivered · {t}',
  'dış işçiye görev verdi': 'gave an outside worker a job',
  // —— balonlar ——
  'Ekip çalışıyor, takipteyim.': 'The team is at work, I am keeping track.',
  'Sessiz kaldım, çıkıyorum': 'I went quiet, leaving',
  'Süre doldu, çıkıyorum': 'Time is up, leaving',
  'Alt ajandan ses yok…': 'No word from the subagent…',
  'Onay bekliyorum…': 'Waiting for approval…',
  'Mesaj bekliyorum…': 'Waiting for a message…',
  'Mesaj geldi, bakıyorum': 'A message came, looking',
  'Onay bekliyorum: {t}': 'Waiting for approval: {t}',
  'Onayını bekliyorum: {t}': 'Waiting for your approval: {t}',
  'Onayını bekliyorum!': 'Waiting for your approval!',
  'Onay bekleniyor': 'Approval pending',
  'Cevabını bekliyorum': 'Waiting for your answer',
  'Cevap bekleniyor': 'Answer pending',
  'Sırada: {l} · {f}': 'Next: {l} · {f}',
  'Sırada: {l}': 'Next: {l}',
  'Sana cevabı yazıyorum…': 'Writing you the answer…',
  'Raporu yazıyorum…': 'Writing the report…',
  Cevap: 'Answer',
  Rapor: 'Report',
  'Bağlam penceresi doldu!': 'Context window full!',
  '{l} hata verdi, bakıyorum': '{l} failed, looking into it',
  'Sonuca bakıyorum…': 'Looking at the result…',
  Durduruldu: 'Stopped',
  'Yeni koşuya devrediyorum': 'Handing over to the new run',
  'Görev kapandı': 'Job closed',
  'Yeniden göreve döndüm': 'Back on the job',
  'Hatayla düştüm': 'Dropped with an error',
  'Görev yarım kaldı': 'Job left unfinished',
  'Rapor hazır': 'Report ready',
  'İş bitti, sonuç hazır': 'Done, the result is ready',
  'Masa toparlandı, devam!': 'Desk tidied, carrying on!',
  'Bunu yapamam': 'I cannot do that',
  'Hat kapandı': 'Line closed',
  'İnceliyorum (salt okunur)': 'Reviewing (read-only)',
  'Kod yazıyorum': 'Writing code',
  Çalışıyorum: 'Working',
  'Seni bekliyor': 'Waiting for you',
  'Yanıt gelmiyor…': 'No reply…',
  Bekleme: 'Waiting',
  Askıda: 'Stalled',
  'Dış görev': 'Outside job',
  'Alt görev': 'Subtask',
  'Yeni görev': 'New job',
  Görev: 'Job',
  Mesaj: 'Message',
  'Önceden başlamış görev': 'A job started earlier',
  '{n}, {t}!': '{n}, {t}!',
  'şu işe bak': 'look at this',
  '{w} işe koşuldu': '{w} put to work',
  // —— etkinlikler ——
  Düşünüyor: 'Thinking',
  'Cevap yazıyor': 'Writing an answer',
  Okuyor: 'Reading',
  Yazıyor: 'Writing',
  'Komut çalıştırıyor': 'Running a command',
  'Web’de': 'On the web',
  Planlıyor: 'Planning',
  'Görev dağıtıyor': 'Handing out jobs',
  'Mesaj gönderiyor': 'Sending a message',
  'Bağlamı sıkıştırıyor': 'Compacting the context',
  Bitirdi: 'Done',
  Hata: 'Error',
  Çıkıyor: 'Leaving',
  'Hata avında': 'Bug hunting',
  'Araştırmayı kurguluyor': 'Planning the research',
  Tasarlıyor: 'Designing',
  'Karar veriyor': 'Deciding',
  'Kodu kurguluyor': 'Shaping the code',
  Hesaplıyor: 'Calculating',
  // —— araç çağrıları (readTool) ——
  Okuma: 'Reading',
  'Okuyorum: {f}': 'Reading: {f}',
  okudu: 'read',
  'Dosyalarda arıyorum': 'Searching the files',
  'dosyalarda aradı': 'searched the files',
  'Dosya bulma': 'Finding files',
  'Dosya arıyorum': 'Looking for files',
  'dosya aradı': 'looked for files',
  Düzenleme: 'Editing',
  'Düzenliyorum: {f}': 'Editing: {f}',
  düzenledi: 'edited',
  Yazma: 'Writing',
  'Yazıyorum: {f}': 'Writing: {f}',
  yazdı: 'wrote',
  'Yeni dosya': 'New file',
  'Not defteri': 'Notebook',
  'Not defteri: {f}': 'Notebook: {f}',
  'not defterini düzenledi': 'edited the notebook',
  'Dış işçi': 'Outside worker',
  'Komut: {c}': 'Command: {c}',
  'Komut çalıştırıyorum': 'Running a command',
  'komut çalıştırdı': 'ran a command',
  İzleme: 'Watching',
  'Süreci izliyorum': 'Watching the process',
  'süreci izliyor': 'watching the process',
  'Web araması': 'Web search',
  'Arıyorum: {q}': 'Searching: {q}',
  'web’de aradı': 'searched the web',
  'Sayfa okuma': 'Reading a page',
  '{s} okuyorum': 'Reading {s}',
  '{s} sayfası okudu': 'read a {s} page',
  Görevlendirme: 'Delegating',
  'Görev veriyorum: {d}': 'Handing out: {d}',
  'görev verdi': 'gave a job',
  Plan: 'Plan',
  'Planı tahtaya yazıyorum': 'Writing the plan on the board',
  'planı güncelledi': 'updated the plan',
  'başka oturum': 'another session',
  'Mesaj: {k}': 'Message: {k}',
  'mesaj gönderdi': 'sent a message',
  Soru: 'Question',
  'Sana bir sorum var!': 'I have a question for you!',
  'sana soru sordu': 'asked you a question',
  Beceri: 'Skill',
  'Beceri: {s}': 'Skill: {s}',
  'beceri yükledi': 'loaded a skill',
  'Araç kutusu': 'Toolbox',
  'Araç kutusunu karıştırıyorum': 'Going through the toolbox',
  'araç kutusuna baktı': 'looked in the toolbox',
  Yapıt: 'Artifact',
  'Yapıtı yayınlıyorum': 'Publishing the artifact',
  'yapıt yayınladı': 'published an artifact',
  Tarayıcı: 'Browser',
  '{s} açıyorum': 'Opening {s}',
  'Tarayıcıyı kullanıyorum': 'Using the browser',
  '{s} açtı': 'opened {s}',
  'tarayıcı kullandı': 'used the browser',
  Bağlayıcı: 'Connector',
  '{n} kullanıyorum': 'Using {n}',
  '{n} kullandı': 'used {n}',
  Vikipedi: 'Wikipedia',
  Doküman: 'Docs',
  Makale: 'Paper',
  // —— kısa sözler ——
  'Merhaba patron! Hemen başlıyorum.': 'Hi boss! Starting right away.',
  'Kahvemi aldım, işe koyuluyorum.': 'Got my coffee, getting to work.',
  'Görev bende, merak etme.': 'I have got this, no worries.',
  'Masam hazır, başlıyorum!': 'Desk is ready, starting!',
  'İlk günüm, heyecanlıyım!': 'First day, so excited!',
  'Rapor masanızda!': 'The report is on your desk!',
  'Tamamdır, teslim!': 'All done, delivered!',
  'İş bitti patron.': 'Job done, boss.',
  'Hepsi hazır!': 'All ready!',
  'Görev tamam ✓': 'Job done ✓',
  'Bir sorun çıktı…': 'Something came up…',
  'Takıldım patron.': 'I am stuck, boss.',
  'Bu iş olmadı…': 'That did not work…',
  'Kahve molası.': 'Coffee break.',
  'Sıradaki işi bekliyorum.': 'Waiting for the next job.',
  'Ofis sakin.': 'The office is quiet.',
  'Hazırım, ne yapalım?': 'Ready, what shall we do?',
  'Masayı topluyorum…': 'Tidying the desk…',
  'Evrakları arşivliyorum.': 'Filing the papers.',
  'Bağlamı sıkıştırıyorum.': 'Compacting the context.',
  'Yeni iş geldi!': 'New job in!',
  'Hemen bakıyorum.': 'Looking right away.',
  'Anladım, başlıyorum.': 'Got it, starting.',
  // —— Cetvel görünümleri ——
  'Dosya okuyor': 'Reading a file',
  'Kod yazıyor': 'Writing code',
  Arıyor: 'Searching',
  'Webde arıyor': 'Searching the web',
  'Test koşuyor': 'Running tests',
  Derliyor: 'Building',
  'Git işi': 'Git work',
  'Paket kuruyor': 'Installing packages',
  'Araç kullanıyor': 'Using a tool',
  'Alt ajana iş verdi': 'Gave a subagent a job',
  'Görsel hazırlıyor': 'Making an image',
  Dosya: 'File',
  Arama: 'Search',
  Komut: 'Command',
  Web: 'Web',
  Düşünce: 'Thought',
  Araç: 'Tool',
  'Alt ajan': 'Subagent',
  Görsel: 'Image',
  'Hız sınırı: sırada bekliyorum': 'Rate limited: waiting in line',
  'Zaman aşımı': 'Timed out',
  'İzin verilmedi': 'Not allowed',
  'Araç hata verdi': 'A tool failed',
  'Bağlam taştı': 'Context overflowed',
  'Bağlantı koptu': 'Connection lost',
  'Hat koptu': 'Line dropped',
  // —— model ve efor ——
  'model okunuyor': 'reading the model',
  düşük: 'low',
  orta: 'medium',
  yüksek: 'high',
  'çok yüksek': 'very high',
  'en yüksek': 'highest',
  kapalı: 'off',
  'Claude Code · başka oturum': 'Claude Code · another session',
  // —— süreler ——
  '{s}sn': '{s}s',
  '{m}dk {s}sn': '{m}m {s}s',
  '{h}sa {m}dk': '{h}h {m}m',
  '{d}g {h}sa': '{d}d {h}h',
  // —— HUD alternatif metni ——
  'Bağlam {p}.': 'Context {p}.',
  "Claude'da {p}": 'in Claude {p}',
  'Ekip: {l}.': 'Team: {l}.',
  "Son 60 sn'de {n} mesajlaşma.": '{n} messages in the last 60 s.',
  "Son 60 sn'de mesajlaşma yok.": 'No messages in the last 60 s.',
  '{l} {p} ({f})': '{l} {p} ({f})',
  // —— hata sınıflandırıcısının balonları (activities.ts) ——
  'Yeniden iş başı!': 'Back to work!',
  'Alarm kurulamadı': 'Could not set the alarm',
  'Hesap kilitli': 'Account locked',
  'Yanıt yarım kaldı': 'The answer was cut off',
  'Mühür geçersiz': 'Invalid seal',
  'Yanlış kapı': 'Wrong door',
  'Kablo düğüm oldu': 'Cables in a knot',
  'Arşiv dolu': 'Archive full',
  'Kural engelledi': 'A rule blocked it',
  'Araç hattı koptu': 'Tool line dropped',
  'Raf boş': 'Shelf empty',
  'Taştı!': 'Overflowed!',
  'Sığmadı!': 'Did not fit!',
  'Çıktı sınırı doldu': 'Output limit reached',
  'Giriş gerek': 'Sign-in needed',
  'Kasa boş': 'The till is empty',
  'Haftalık kota doldu': 'Weekly limit reached',
  'Kota doldu': 'Limit reached',
  'Çok kalabalık': 'Too crowded',
  'Sırada bekliyor': 'Waiting in line',
  'Sunucu hata verdi': 'The server failed',
  'İzin bekliyor': 'Waiting for permission',
  Sıkıştırıyor: 'Compacting',
  'Form geri döndü': 'The form came back',
  'Komut zaman aştı': 'The command timed out',
  'Test kırıldı': 'A test broke',
  'Dallar düğüm oldu': 'Branches in a knot',
  'Derleme kırıldı': 'The build broke',
  'Komut durdu': 'The command stopped',
  // —— etkinlik kataloğu (ACT_LABEL) ——
  'Resim çiziyor': 'Painting',
  'Piksel çiziyor': 'Drawing pixels',
  'Metin yazıyor': 'Writing text',
  'Beste yapıyor': 'Composing',
  'Video çekiyor': 'Filming',
  'Fikir buldu': 'Got an idea',
  'Hata onarıyor': 'Fixing a bug',
  Derleniyor: 'Building',
  'Kod okuyor': 'Reading code',
  'Plan çiziyor': 'Drawing up a plan',
  'Web’de arıyor': 'Searching the web',
  'Sayfa tarıyor': 'Scanning a page',
  'Dosya arıyor': 'Looking for files',
  'Proje geziyor': 'Touring the project',
  'Tablo dolduruyor': 'Filling a sheet',
  Veritabanında: 'In the database',
  'Veri süzüyor': 'Filtering data',
  Karşılaştırıyor: 'Comparing',
  'Git işinde': 'On git',
  'Kahve molası': 'Coffee break',
  'Ter döküyor': 'Sweating',
  'Görsel inceliyor': 'Studying an image',
  'Çeviri yapıyor': 'Translating',
  Gözetliyor: 'Watching',
  'Ekibi gözlüyor': 'Watching the team',
  'Süreci izliyor': 'Watching the process',
  'Nöbet tutuyor': 'On watch',
  Denetliyor: 'Reviewing',
  'Bulgu yazıyor': 'Writing findings',
  'Dedektif avında': 'Detective work',
  'Ajan çağırıyor': 'Calling an agent',
  'Mesaj uçuruyor': 'Sending a message',
  'E-posta yazıyor': 'Writing an email',
  'Duyuru yapıyor': 'Announcing',
  'Ses dinliyor': 'Listening to audio',
  'Devir teslim': 'Handing over',
  'Grafik çıkarıyor': 'Charting',
  'Hesap yapıyor': 'Calculating',
  'Yayına alıyor': 'Deploying',
  Arşivliyor: 'Archiving',
  'Hafıza yazıyor': 'Writing memory',
  'Güvenlik tarıyor': 'Security scan',
  'Temizlik yapıyor': 'Cleaning up',
  Uyukluyor: 'Napping',
  'Hata aldı': 'Hit an error',
  Kutluyor: 'Celebrating',
  'Giriş gerekli': 'Sign-in needed',
  'Haftalık kota': 'Weekly limit',
  Onaylandı: 'Approved',
  'Aşırı yük': 'Overloaded',
  'Yükten durdu': 'Stopped by load',
  'Ağ koptu': 'Network down',
  'Tekrar döngüsü': 'Repeat loop',
  'Tekrarlı hata': 'Repeated error',
  Toparlandı: 'Recovered',
  'Cevap bekliyor': 'Waiting for an answer',
  'Sunucu hatası': 'Server error',
  'Alt ajan dönmedi': 'Subagent silent',
  'Hatayla düştü': 'Dropped with an error',
  'Kredi bitti': 'Out of credit',
  'İstek çok büyük': 'Request too large',
  'Çıktı sınırı': 'Output limit',
  'Kota yenilendi': 'Limit renewed',
  'Yanıt yarım': 'Answer cut off',
  'Bağlam doluyor': 'Context filling up',
  'Model değişti': 'Model changed',
  'Kablo düğüm': 'Cable knot',
  'Derin düşünüyor': 'Thinking deeply',
  'Deney kırıldı': 'Experiment broke',
  'Dallar düğüm': 'Branch knot',
  'Kota azalıyor': 'Limit running low',
  'Dış hatta': 'On an outside line',
  // —— sahnenin balonları (scene.ts) ——
  '5s hak bitti': '5-hour limit used up',
  'Sunucu yoğun': 'Server busy',
  'Sırada bekleniyor…': 'Waiting in line…',
  'Bağlam taştı!': 'Context overflowed!',
  'Özetleniyor…': 'Summarizing…',
  'Onay bekliyorum': 'Waiting for approval',
  'Onaylandı!': 'Approved!',
  'İzin reddedildi': 'Permission denied',
  'Araç takıldı!': 'A tool got stuck!',
  'Hata serisi!': 'A run of errors!',
  'Aynı döngü!': 'Same loop again!',
  'İptal edildi': 'Cancelled',
  'Tekrar açıldı!': 'Back up!',
  'Sunucu tütüyor!': 'The server is smoking!',
  'Kâğıt taştı!': 'Paper overflowed!',
  'Alt ajan nerede?': 'Where is the subagent?',
  'Görüşürüz!': 'See you!',
  'İyi çalışmalar!': 'Have a good one!',
  'Kolay gelsin!': 'Take it easy!',
  'Ben çıkıyorum.': 'I am off.',
  'Merhaba patron!': 'Hi boss!',
  'İşe başlıyorum!': 'Getting to work!',
  'Masam hazır!': 'My desk is ready!',
  'Görev bende!': 'I have got the job!',
  'Kahvemi aldım!': 'Got my coffee!',
  'Bu kahve harika.': 'This coffee is great.',
  'Bir yudum daha…': 'One more sip…',
  'Teknoloji sayfası…': 'The tech page…',
  'Yeni modeller çıkmış!': 'New models are out!',
  'Gazete okuyorum.': 'Reading the paper.',
  'Hop, hop!': 'Hop, hop!',
  'Boş vakit, jonglörlük vakti': 'Free time, juggling time',
  'Üç top, sıfır hata.': 'Three balls, zero errors.',
  'Alo? Yeni iş mi?': 'Hello? A new job?',
  'Tamam, not aldım.': 'Right, noted.',
  'Biri aradı…': 'Someone called…',
  'Biraz esneyelim.': 'Let us stretch a bit.',
  'Sırtım tutuldu…': 'My back is stiff…',
  'Hazırım!': 'Ready!',
  'Ahh… yoruldum.': 'Ahh… I am tired.',
  'Hakkımız azalıyor…': 'Our limit is running low…',
  'Biraz dinlensek mi?': 'Shall we rest a bit?',
  'Manzara güzel.': 'Nice view.',
  'Şehir çalışıyor.': 'The city is at work.',
  'Bulutlara bakıyorum.': 'Watching the clouds.',
  'Onayını bekliyorum': 'Waiting for your approval',
  'Ahh… hâlâ onay bekliyorum': 'Ahh… still waiting for approval',
  'Yeni iş bekleniyor': 'Waiting for a new job',
  Bekliyor: 'Waiting',
  derleme: 'build',
  kurulum: 'install',
  // —— 2.1: gösterge rafı (her sayının altındaki etiket) ——
  '5 SAATLİK': 'SESSION',
  HAFTALIK: 'WEEKLY',
  HARCAMA: 'SPEND',
  'BAĞLAM DOLULUĞU': 'CONTEXT USED',
  BAĞLAM: 'CONTEXT',
  'Bağlam: penceresinin {p} dolu{x}': 'Context: {p} of its window used{x}',
  ' · kesikli çizgi: oto-sıkıştırma {p}': ' · dashed line: auto-compact at {p}',
  ' · kesikli çizgi: Claude sıkıştırır {p}': ' · dashed line: Claude compacts at {p}',
  'Otomatik sıkıştırma eşiği · Claude': 'Auto-compact threshold · Claude',
  '{m} KALAN': '{m} LEFT',
  KALAN: 'LEFT',
  '{m} kullanım hakkının kalanı: {p}': '{m} allowance left: {p}',
  ' · {t} yenilenir': ' · resets {t}',
  'LİMİT BİLGİSİ YOK': 'NO LIMIT DATA',
  'LİMİT YOK': 'NO LIMITS',
  'Kullanım hakkı bilgisi yok (API anahtarı ya da henüz ölçüm gelmedi)': 'No usage data (an API key, or no reading yet)',
  YENİLENİR: 'RESETS',
  'BU HIZLA BİTER': 'RUNS OUT AT THIS PACE',
  BİTER: 'RUNS OUT',
  Yeter: 'Enough',
  'BU HIZLA': 'AT THIS PACE',
  HIZ: 'PACE',
  '{m} pencere: {r} yenilenir': '{m} window: resets {r}',
  ' · hız {v}/sa': ' · pace {v}/h',
  ' · bu hızla {t} biter': ' · at this pace it runs out {t}',
  ' · bu hızla yeter': ' · it lasts at this pace',
  BİTTİ: 'EMPTY',
  PLAN: 'PLAN',
  ÇALIŞIYOR: 'WORKING',
  'GÖREV PANOSU': 'TASK BOARD',
  // —— 2.1: monitör yazıları, tabela ve bant ——
  komut: 'command',
  Onay: 'Approval',
  izleme: 'monitor',
  'İş akışı': 'Workflow',
  Akış: 'Flow',
  'Web sayfası': 'Web page',
  'Web arama': 'Web search',
  'Araç arama': 'Tool search',
  Defter: 'Notebook',
  İzle: 'Watch',
  Düzen: 'Edit',
  Sayfa: 'Page',
  Zamanla: 'Schedule',
  'Dış işçi çalışıyor': 'Outside worker at work',
  Görevler: 'Tasks',
  MESAİDE: 'ON DUTY',
  MOLA: 'ON BREAK',
  CANLI: 'LIVE',
  'Patron: {s}.': 'Boss: {s}.',
  'Ekip yok.': 'No team.',
  '{n} çalışan, {b} aktif.': '{n} workers, {b} active.',
  // —— 2.1: ayarlar ve açıklamalar (resmin altında düz yazı) ——
  'Açıklamalar: açık': 'Legend: on',
  'Açıklamalar: kapalı': 'Legend: off',
  'Boyut: {p}': 'Size: {p}',
  'Bağlam (su sebili)': 'Context (water cooler)',
  'sohbetin bağlam penceresinin dolu kısmı; kesikli kırmızı çizgi oto-sıkıştırma eşiği.': 'how much of the chat’s context window is used; the dashed red line is the auto-compact threshold.',
  Batarya: 'Battery',
  'planın her penceresinden KALAN hak (Ultra’da haftalık ve varsa model sayacı; Max’te 5 saatlik ve haftalık).': 'what is LEFT of each of the plan’s windows (on Ultra the week and a per-model counter if any; on Max the session and the week).',
  'Tahmin halkası': 'Pace ring',
  'pencerenin kendisi, tepesi yenilenme anı: soluk kısım geçen süre, beyaz nokta şimdi; yeşil bu hızla yeter, amber bitişe dek, kırmızı hak bittikten sonrası.': 'the window itself, its top the reset: the dim part is time gone, the white dot now; green lasts at this pace, amber up to when it runs out, red after it.',
  Tabela: 'Scoreboard',
  'BUGÜN ve BU SOHBET API karşılığıdır (≈, fatura değil); OKUMA, ARAMA, YAZIM, KOMUT, WEB bu sohbetin araç çağrıları, BİTEN İŞ biten ajan işleri.': 'TODAY and THIS CHAT are what the API would cost (≈, not a bill); READS, SEARCHES, WRITES, COMMANDS, WEB are this chat’s tool calls, DONE the agents’ finished jobs.',
  Kapı: 'Door',
  'içerideki / toplam ajan; çok kalabalıkta sığmayanlar levhada.': 'agents inside / all; in a crowd, those with no desk are on its sign.',
  'Masa rozeti': 'Desk badge',
  '>_ Codex · mavi ok Antigravity · iki pencere başka bir Claude Code oturumu · rozetsiz Claude alt ajanı.': '>_ Codex · blue arrow Antigravity · two windows another Claude Code session · no badge a Claude subagent.',
  Durumlar: 'States',
  'amber halka seni bekliyor · kırmızı ! hata · ekran ışığı çalışıyor · kahve köşesi iş bitti.': 'amber ring waiting for you · red ! an error · screen light at work · coffee corner job done.',
  // —— 2.1: patronun tebriki ve nesne ipuçları (üzerine gelince) ——
  'Aferin {n}!': 'Well done, {n}!',
  'Harika iş {n}!': 'Great work, {n}!',
  'Süpersin {n}!': 'You rock, {n}!',
  'Teşekkürler {n}!': 'Thanks, {n}!',
  '{e} efor': '{e} effort',
  'efor {e}/5': 'effort {e}/5',
  '{n} dk': '{n} min',
  'Piksel Ofis · {s} · patron {m}': 'Pixel Office · {s} · boss {m}',
  mesaide: 'on duty',
  mola: 'on break',
  'Duvar saati (İstanbul)': 'Wall clock (Istanbul)',
  ' · 5 saat %{p}, {t} sıfırlanır': ' · 5-hour {p}%, resets {t}',
  ' · bu hızla hak {t} biter': ' · at this pace it runs out {t}',
  'Pencere · {p} · bugün {n} sohbet (yanan pencereler)': 'Window · {p} · {n} chats today (lit windows)',
  gece: 'night',
  akşam: 'evening',
  şafak: 'dawn',
  gündüz: 'day',
  'Öğütücü (oto-sıkıştırma) · {s}': 'Shredder (auto-compact) · {s}',
  'açık, %{a}': 'on, {a}%',
  ' · şimdi sıkıştırıyor': ' · compacting now',
  'Patron · {s} · {m}': 'Boss · {s} · {m}',
  ' · {n} okunmamış': ' · {n} unread',
}

/**
 * Bir Türkçe dizgi tablosunun etkin dildeki görünümü: her anahtarın değeri okunduğu anda `t()` ile
 * çevrilir, böylece tabloyu kullanan kod dil değişince kendiliğinden İngilizce okur.
 */
export function ceviriTablosu<K extends string | number>(tr: Readonly<Record<K, string>>): Readonly<Record<K, string>> {
  const out = {} as Record<K, string>
  for (const k of Object.keys(tr) as unknown as K[]) Object.defineProperty(out, k, { get: () => t(tr[k]), enumerable: true })

  return out
}

// —— 2.3 uyumu: sabit etiketler için `L` / `tx` / `setLang` / `getLang` (ikinci sözlük `dil-sozluk.ts`) ——

/** `setDil`'in 2.3 adı: tanınmayan değer Türkçe sayılır. */
export const setLang = (next: Lang | undefined): void => {
  setDil(next === 'en' ? 'en' : 'tr')
}
export const getLang = (): Lang => LANG

/** The label in the chosen language. */
export const tx = (tr: string, en: string): string => (LANG === 'en' ? en : tr)

const cache = new Map<string, string>()

/**
 * Fixed office text in the chosen language. Turkish passes through untouched. English: the whole text from the
 * dictionaries; else its ' · ' and ' — ' parts one by one; else a trailing number kept ('Dış Uzman 2' → 'Outside
 * Expert 2'); else a few number patterns; text the dictionaries do not know stays as it is. Translating an
 * English text again changes nothing, so the drawing may pass a text through here more than once.
 */
export function L(text: string): string {
  if (LANG !== 'en' || text === '') return text
  const hit = cache.get(text)
  if (hit !== undefined) return hit
  const out = translate(text)
  if (cache.size > 2000) cache.clear()
  cache.set(text, out)

  return out
}

const known = (text: string): string | undefined => SOZLUK[text] ?? EN[text]

function translate(text: string): string {
  const whole = known(text)
  if (whole !== undefined) return whole
  for (const sep of [' · ', ' — ']) {
    if (text.includes(sep)) return text.split(sep).map(translate).join(sep)
  }
  for (const [rule, say] of PATTERNS) {
    const m = rule.exec(text)
    if (m) return say(m)
  }
  const num = /^(.*\D) (\d{1,3})$/.exec(text)
  if (num) {
    const base = known(num[1] as string)
    if (base !== undefined) return `${base} ${num[2]}`
  }
  const trail = /^(.*?)([.!…:]+)$/.exec(text)
  if (trail && trail[1]) {
    const base = known(trail[1])
    if (base !== undefined) return `${base}${trail[2]}`
  }

  return text
}

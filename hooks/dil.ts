import { EN as SOZLUK } from './dil-sozluk'
import { ucDil } from './dil-uc'

export type Lang = 'tr' | 'en' | 'de' | 'es' | 'fr'
export const DILLER: readonly Lang[] = ['tr', 'en', 'de', 'es', 'fr']
/** Her dilin kendi adıyla düğme yazısı. */
export const DIL_ADI: Readonly<Record<Lang, string>> = { tr: 'Dil: Türkçe', en: 'Language: English', de: 'Sprache: Deutsch', es: 'Idioma: Español', fr: 'Langue : Français' }
/** Uygulamanın ya da Claude'un dil ayarı ('tr-TR', 'Deutsch', 'spanish') bu beş dilden hangisi; tanınmazsa undefined. */
export function dilOf(v: unknown): Lang | undefined {
  if (typeof v !== 'string') return undefined
  const s = v.trim().toLowerCase()
  const kod = /^(tr|en|de|es|fr)(?:$|[-_.@])/.exec(s)?.[1]
  if (kod) return kod as Lang
  const AD: ReadonlyArray<readonly [Lang, RegExp]> = [
    ['tr', /^(turkish|türkçe|turkce)/],
    ['en', /^(english|ingilizce)/],
    ['de', /^(german|deutsch|almanca)/],
    ['es', /^(spanish|español|espanol|ispanyolca)/],
    ['fr', /^(french|français|francais|fransızca)/],
  ]

  return AD.find(([, r]) => r.test(s))?.[0]
}
/** Paketin yerel varsayılanı: Türkçe paket 'tr'. İngilizce paket yalnız bu satırı 'en' yapar. */
export const VARSAYILAN_DIL: Lang = 'tr'

let LANG: Lang = VARSAYILAN_DIL
/** L'nin çevirdikleri; dil değişince boşalır. */
const cache = new Map<string, string>()

/** Şu anki arayüz dili. */
export const dil = (): Lang => LANG

/** Arayüz dilini değiştirir; değiştiyse true. */
export function setDil(next: Lang): boolean {
  if (next === LANG) return false
  LANG = next
  cache.clear()
  return true
}

/** Aynı Türkçe sözün bağlama göre farklı İngilizcesi olduğunda: iki karşılık doğrudan verilir. */
export const iki = (tr: string, en: string): string => (LANG === 'tr' ? tr : LANG === 'en' ? en : ucDil(en, LANG) ?? en)

/** Beş dilde doğrudan yazılan söz (içinde sayı ya da saat geçenler ve doğal söyleyişi çeviri olmayanlar). */
export const sec = (tr: string, en: string, de: string, es: string, fr: string): string => (LANG === 'tr' ? tr : LANG === 'en' ? en : LANG === 'de' ? de : LANG === 'es' ? es : fr)

/** Yüzde: TR `%63`, EN `63%`, DE/ES/FR `63 %`. */
export function pct(n: number | undefined): string {
  const v = typeof n === 'number' && Number.isFinite(n) ? Math.round(n) : 0
  return LANG === 'tr' ? `%${v}` : LANG === 'en' ? `${v}%` : `${v}\u00a0%`
}

/** Bir sayının yerel biçimi (TR ondalık virgül, EN nokta), en çok `digits` ondalık. */
export function num(n: number, digits = 1): string {
  const f = 10 ** digits
  const r = Math.round(n * f) / f
  const s = String(r)
  return LANG === 'en' ? s : s.replace('.', ',')
}

/**
 * Türkçe metnin etkin dildeki hâli: İngilizcede tablodaki karşılığı (yoksa Türkçesi), sonra
 * `{ad}` yer tutucuları doldurulur.
 */
export function t(tr: string, vars?: Readonly<Record<string, string | number | undefined>>): string {
  const en = EN[tr]
  const base = LANG === 'tr' ? tr : en === undefined ? L(tr) : LANG === 'en' ? en : ucDil(en, LANG) ?? en
  if (!vars) return base
  return base.replace(/\{(\w+)\}/g, (all, k: string) => {
    const v = vars[k]
    // a word handed in (an effort, a title) reads in the language too
    return v === undefined ? '' : typeof v === 'string' ? L(v) : String(v)
  })
}

/**
 * İngilizce karşılıklar (anahtar: koddaki Türkçe metin). Yeni bir görünen metin eklerken buraya da
 * eklenir; `tests/altyapi.test.tsx` yer tutucuların iki dilde aynı olduğunu denetler.
 */
export const EN: Readonly<Record<string, string>> = {
  // —— panel ve araç çubuğu ——
  'Claude Ofis': 'Claude Office',
  Genel: 'General',
  Bağlam: 'Context',
  'Hareket: açık': 'Motion: on',
  'Hareket: kapalı': 'Motion: off',
  'Dil: Türkçe': 'Language: Turkish',
  'Şimdi hesapla': 'Work it out now',
  Yenile: 'Refresh',
  Çalışıyor: 'Working',
  Boşta: 'Idle',
  // —— komut ——
  'Claude Ofis paneli açıldı.': 'The Claude Office pane is open.',
  Türkçe: 'Turkish',
  İngilizce: 'English',
  // —— limitler ——
  '5 saat': '5-hour',
  Haftalık: 'Weekly',
  'Haftalık · {m}': 'Weekly · {m}',
  Harcama: 'Spend',
  bilinmiyor: 'unknown',
  kritik: 'critical',
  dikkat: 'caution',
  rahat: 'fine',
  // —— hata akışı (küresel) ——
  'Bir sorun oluştu': 'Something went wrong',
  // —— akış satırları ——
  durduruldu: 'stopped',
  'onayını bekliyor': 'waiting for your approval',
  'Durduruldu.': 'Stopped.',
  'Bir hata oldu.': 'An error occurred.',
  'dış işçiye görev verdi': 'gave an outside worker a job',
  // —— balonlar ——
  'Ekip çalışıyor, takipteyim.': 'The team is at work, I am keeping track.',
  'Sessiz kaldım, çıkıyorum': 'I went quiet, leaving',
  'Süre doldu, çıkıyorum': 'Time is up, leaving',
  'Alt ajandan ses yok…': 'No word from the subagent…',
  'Mesaj bekliyorum…': 'Waiting for a message…',
  'Yardımcımı bekliyorum…': 'Waiting for my helper…',
  'Arka plandaki işi bekliyorum…': 'Waiting for the background job…',
  'Beklediğim iş bitti, devam ediyorum': 'What I waited for is done, carrying on',
  'Plan onayını bekliyorum': 'Waiting for you to approve the plan',
  'Sıkıştırma olmadı, devam': 'No compaction this time, carrying on',
  Sayaçlar: 'Meters',
  'seni bekliyor': 'needs you',
  takıldı: 'stuck',
  kapıda: 'at the door',
  Aç: 'Open',
  toparlıyor: 'tidying up',
  kaldı: 'left',
  'Mesaj geldi, bakıyorum': 'A message came, looking',
  'Onayını bekliyorum!': 'Waiting for your approval!',
  'Onay bekleniyor': 'Approval pending',
  'Cevabını bekliyorum': 'Waiting for your answer',
  'Cevap bekleniyor': 'Answer pending',
  'Sana cevabı yazıyorum…': 'Writing you the answer…',
  'Raporu yazıyorum…': 'Writing the report…',
  Cevap: 'Answer',
  Rapor: 'Report',
  'Bağlam penceresi doldu!': 'Context window full!',
  'Sonuca bakıyorum…': 'Looking at the result…',
  Durduruldu: 'Stopped',
  'Yeni koşuya devrediyorum': 'Handing over to the new run',
  'Görev kapandı': 'Job closed',
  'Yeniden göreve döndüm': 'Back on the job',
  'Hatayla düştüm': 'Dropped with an error',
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
  'şu işe bak': 'look at this',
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
  okudu: 'read',
  'Dosyalarda arıyorum': 'Searching the files',
  'dosyalarda aradı': 'searched the files',
  'Dosya bulma': 'Finding files',
  'Dosya arıyorum': 'Looking for files',
  'dosya aradı': 'looked for files',
  Düzenleme: 'Editing',
  düzenledi: 'edited',
  Yazma: 'Writing',
  yazdı: 'wrote',
  'Yeni dosya': 'New file',
  'Not defteri': 'Notebook',
  'not defterini düzenledi': 'edited the notebook',
  'Dış işçi': 'Outside worker',
  'Komut çalıştırıyorum': 'Running a command',
  'komut çalıştırdı': 'ran a command',
  İzleme: 'Watching',
  'Süreci izliyorum': 'Watching the process',
  'süreci izliyor': 'watching the process',
  Durdurma: 'Stopping',
  durdurma: 'stopping',
  'Görevi durduruyorum': 'Stopping the task',
  'görevi durdurdu': 'stopped the task',
  Çıktı: 'Output',
  'Görevin çıktısına bakıyorum': 'Checking the task’s output',
  'görev çıktısına baktı': 'checked a task’s output',
  'İş akışını başlatıyorum': 'Starting the workflow',
  'iş akışı başlattı': 'started a workflow',
  'Raporumu teslim ediyorum': 'Handing in my report',
  'raporunu teslim etti': 'handed in its report',
  'Web araması': 'Web search',
  'web’de aradı': 'searched the web',
  'Sayfa okuma': 'Reading a page',
  Görevlendirme: 'Delegating',
  'görev verdi': 'gave a job',
  Plan: 'Plan',
  'Planı tahtaya yazıyorum': 'Writing the plan on the board',
  'planı güncelledi': 'updated the plan',
  'başka oturum': 'another session',
  'mesaj gönderdi': 'sent a message',
  Soru: 'Question',
  'Sana bir sorum var!': 'I have a question for you!',
  'sana soru sordu': 'asked you a question',
  Beceri: 'Skill',
  'beceri yükledi': 'loaded a skill',
  'Araç kutusu': 'Toolbox',
  'Araç kutusunu karıştırıyorum': 'Going through the toolbox',
  'araç kutusuna baktı': 'looked in the toolbox',
  Yapıt: 'Artifact',
  'Yapıtı yayınlıyorum': 'Publishing the artifact',
  'yapıt yayınladı': 'published an artifact',
  Tarayıcı: 'Browser',
  'Tarayıcıyı kullanıyorum': 'Using the browser',
  'tarayıcı kullandı': 'used the browser',
  Bağlayıcı: 'Connector',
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
  // —— süreler ——
  '{s}sn': '{s}s',
  '{m}dk {s}sn': '{m}m {s}s',
  '{h}sa {m}dk': '{h}h {m}m',
  '{d}g {h}sa': '{d}d {h}h',
  // —— HUD alternatif metni ——
  "Claude'da {p}": 'in Claude {p}',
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
  Sırada: 'Next',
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
  'Model değişti': 'Model changed',
  'Kablo düğüm': 'Cable knot',
  'Derin düşünüyor': 'Thinking deeply',
  'Deney kırıldı': 'Experiment broke',
  'Dallar düğüm': 'Branch knot',
  // —— sahnenin balonları (scene.ts) ——
  'Merhaba patron!': 'Hi boss!',
  'Onayını bekliyorum': 'Waiting for your approval',
  Bekliyor: 'Waiting',
  derleme: 'build',
  kurulum: 'install',
  // —— 2.1: gösterge rafı (her sayının altındaki etiket) ——
  KALAN: 'LEFT',
  // —— 2.1: monitör yazıları, tabela ve bant ——
  komut: 'command',
  Onay: 'Approval',
  izleme: 'monitor',
  'İş akışı': 'Workflow',
  Akış: 'Flow',
  Sayfa: 'Page',
  // —— 2.1: ayarlar ve açıklamalar (resmin altında düz yazı) ——
  Kapı: 'Door',
  // —— 2.1: patronun tebriki ve nesne ipuçları (üzerine gelince) ——
  gece: 'night',
  akşam: 'evening',
  şafak: 'dawn',
  gündüz: 'day',
}

// —— 2.3 uyumu: sabit etiketler için `L` / `tx` / `setLang` / `getLang` (ikinci sözlük `dil-sozluk.ts`) ——

/** `setDil`'in 2.3 adı: tanınmayan değer Türkçe sayılır. */
export const setLang = (next: Lang | undefined): void => {
  setDil(next && DILLER.includes(next) ? next : 'tr')
}
export const getLang = (): Lang => LANG

/** The label in the chosen language. */
export const tx = iki

/**
 * Fixed office text in the chosen language. Turkish passes through untouched. English: the whole text from the
 * dictionaries; else its ' · ' and ' — ' parts one by one; else a trailing number kept ('Dış Uzman 2' → 'Outside
 * Expert 2'); else a few number patterns; text the dictionaries do not know stays as it is. Translating an
 * English text again changes nothing, so the drawing may pass a text through here more than once.
 */
export function L(text: string): string {
  if (LANG === 'tr' || text === '') return text
  const hit = cache.get(text)
  if (hit !== undefined) return hit
  const out = translate(text)
  if (cache.size > 2000) cache.clear()
  cache.set(text, out)

  return out
}

const known = (text: string): string | undefined => {
  const en = SOZLUK[text] ?? EN[text]
  if (LANG === 'en' || LANG === 'tr') return en

  return ucDil(en ?? text, LANG) ?? en
}

function translate(text: string): string {
  const whole = known(text)
  if (whole !== undefined) return whole
  for (const sep of [' · ', ' — ']) {
    if (text.includes(sep)) return text.split(sep).map(translate).join(sep)
  }
  const num = /^(.*\D) (\d{1,3})$/.exec(text)
  if (num) {
    const base = known(num[1] as string)
    if (base !== undefined) return `${base} ${num[2]}`
  }
  // 'Sırada: Komut': bilinen önek çevrilir, ardındaki söz bilinmiyorsa olduğu gibi kalır
  const onek = /^([^:]{2,26}): (.+)$/.exec(text)
  const bas = onek ? known(onek[1] as string) : undefined
  if (onek && bas !== undefined) return `${bas}: ${translate(onek[2] as string)}`
  // 'Yazılımcı, Raporu yaz!': seslenilenin unvanı çevrilir, işin kendi sözü kalır
  const unvan = /^([^,]{2,24}), (.+)$/.exec(text)
  if (unvan) {
    const ad = translate(unvan[1] as string)
    if (ad !== unvan[1]) return `${ad}, ${unvan[2]}`
  }
  const trail = /^(.*?)([.!…:]+)$/.exec(text)
  if (trail && trail[1]) {
    const base = known(trail[1])
    if (base !== undefined) return `${base}${trail[2]}`
  }

  return text
}

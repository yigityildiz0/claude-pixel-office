// Claude Ofis: the values the pane draws from, held in $.state for the session.

/** What a worker is doing right now; picks its animation. */
export type Activity =
  | 'idle'
  | 'thinking'
  | 'answering'
  | 'reading'
  | 'writing'
  | 'running'
  | 'web'
  | 'planning'
  | 'delegating'
  | 'waiting'
  | 'compacting'
  | 'done'
  | 'failed'
  | 'leaving'
  /** SendMessage yazıyor */
  | 'messaging'

/**
 * Which mascot sits at a desk: the platform's, whatever the model (the model and effort are written on
 * the desk's panel). 'claude': a Claude Code loop; 'gpt': Codex; 'agy': Antigravity (and the Gemini CLI);
 * 'harici': HARICI; 'diger': an outside worker of a provider this mod does not know; 'boss': the crowned boss.
 */
export type MascotKind = 'claude' | 'gpt' | 'agy' | 'harici' | 'diger' | 'boss'

/** A catalog code for what went wrong (.plan/hata-animasyon-katalogu.md): its own animation comes later. */
export type FaultCode =
  | 'hiz-429'
  | 'zaman-asimi'
  | 'izin-red'
  | 'arac-hata'
  | 'baglam-asildi'
  | 'ag-kopuk'
  | 'iptal'
  | 'askida'
  | 'isci-coktu'
  | 'model-reddi'
  // 1.1: kilitler, bekleme ve sunucu döngüleri
  | 'giris-gerek'
  | 'kota-oturum'
  | 'kota-haftalik'
  | 'asiri-yuk-529'
  | 'izin-bekle'
  | 'sikistirma'
  // 1.2: katalog ikinci dilim (#3, #10, #16, #20, #28, #36, #40, #44, #45)
  | 'kredi-bitti'
  | 'sunucu-500'
  | 'cok-buyuk-413'
  | 'cikti-siniri'
  | 'soru-bekle'
  | 'derleme-hata'
  | 'komut-zaman-asimi'
  | 'alt-ajan-yok'
  | 'alt-ajan-dustu'
  | 'hesap-kilit' | 'kota-devam' | 'kota-devam-yok' | 'akis-yarim' | 'sertifika'
  | 'model-yok' | 'gecersiz-istek' | 'model-gecis' | 'arac-cozulemedi'
  | 'uzun-dusunme' | 'kural-engeli' | 'mcp-kopuk' | 'komut-hata' | 'test-kirik'
  | 'dosya-yok' | 'disk-dolu' | 'git-catisma'

/** What a worker does for the team, read off its behaviour. */
export type Duty = 'builder' | 'critic' | 'evaluator' | 'explorer' | 'planner' | 'general'

/** The shape of a thought, read off the thinking text. */
export type ThinkKind = 'plan' | 'debug' | 'research' | 'design' | 'decide' | 'code' | 'math' | 'general'

/** Which site a web step is on, for its badge. */
export type SiteKind =
  | 'youtube'
  | 'reddit'
  | 'x'
  | 'wiki'
  | 'github'
  | 'stack'
  | 'google'
  | 'docs'
  | 'paper'
  | 'claude'
  | 'web'

/** What a desk's monitor shows: the real work, never a raw command or a full path. */
export type ScreenKind = 'file-read' | 'file-write' | 'search' | 'cmd' | 'site' | 'think' | 'plan' | 'msg' | 'answer' | 'wait' | 'ext' | 'tool'

/** One monitor reading: `label` is a file name, a command kind ("npm test"), a site, a query or a recipient. */
export type Screen = { kind: ScreenKind; label: string; site?: SiteKind; think?: ThinkKind; at: number }

/** A plan's progress: TodoWrite items completed out of all. */
export type Progress = { done: number; total: number }

/** The boss (id 'boss') or one subagent at a desk. */
export type Worker = {
  /** Son düşünce/yanıt parçasının zamanı; metin saklanmaz. */
  streamAt?: number
  id: string
  /** Hire order: picks the name and the color. */
  n: number
  name: string
  role: string
  task: string
  color: string
  seat: number
  activity: Activity
  think?: ThinkKind
  site?: SiteKind
  bubble: string
  detail: string
  tool?: string
  tools: number
  tokensOut: number
  since: number
  joinedAt: number
  endedAt?: number
  summary?: string
  /** Çözülmüş model id: agent.spawn result.model > e.model > e.parentModel; sonra ajanın kendi turn.step e.model'i; dış işçide -m/--model. Yok = bilinmiyor. Patronda turn.step (ana döngü) */
  model?: string
  /** Son adımın eforu: 'low'|'medium'|'high'|'xhigh'|'max' ya da sayı metni */
  effort?: string
  /** 'agent' (varsayılan) | 'external' (Bash/PowerShell ile çalışan codex/gemini/agy CLI) */
  kind?: 'agent' | 'external'
  /** Başlatan döngü: 'boss' ya da ajan id (agent.spawn e.parentAgentId; dış işçide çağıran döngü) */
  parentId?: string
  /** SendMessage adresleri: e.name, result.teammateId, AgentInfo.name/teammateId (id ayrıca her zaman eşleşir) */
  addr?: string[]
  /** Davranıştan görev: dutyFor() */
  duty?: Duty
  /** Edit/Write/MultiEdit/NotebookEdit çağrı sayısı */
  writes?: number
  /** Arka plandaki dış işçinin Bash result.backgroundTaskId değeri */
  taskId?: string
  /** Mesaj bekleyen takım arkadaşı (status 'idle' / TeammateIdle) ya da işini bitiren çalışan: o andan beri */
  idleSince?: number
  /** Çalıştığı platform (maskotu belirler, modelden bağımsız): 'gpt' Codex, 'agy' Antigravity (rozetli), 'harici' HARICI (rozetli) */
  via?: 'gpt' | 'agy' | 'harici'
  /** Kadran'ın bildirdiği platform (rozet için): codex, antigravity, harici */
  platform?: 'codex' | 'antigravity' | 'harici' | 'claude_dis'
  /** İş akışı koşusu (agent.spawn e.workflow.runId) ve koşudaki sırası (agentIndex): durdurma ve yeniden koşu bunlarla bulunur */
  runId?: string
  wfIndex?: number
  /** Durduruldu (TaskStop, iptal, öldürüldü): hata değil; kısa bir bekleyişten sonra masadan kalkar */
  stopped?: 1
  /** Cetvel'in (ajanlar.json) bu işçi için verdiği kimlik karması ('cx-…', 'ag-…', 'ev-…'); ham kimlik değil */
  cv?: string
  /** Son hatanın katalog kodu (yalnız kod; ham hata metni asla) */
  fault?: FaultCode
  /** Monitörün gösterdiği o anki gerçek iş */
  screen?: Screen
  /** Neyi beklediği: 'izin' | 'soru' | 'plan' seni bekler (activity 'waiting'); 'yardimci' | 'arka-plan' kendi işini (activity 'delegating') */
  wait?: { kind: 'izin' | 'soru' | 'plan' | 'yardimci' | 'arka-plan'; tool?: string; at: number }
  /** Gösterilen araç çağrısının gerçekten çalışmaya başladığı an (izin beklemesi sayılmaz) */
  runAt?: number
  /** Aynı anda süren çağrı sayısı; yalnız 2 ve üstünde dolu */
  open?: number
  /** Bu çalışanın TodoWrite planı */
  plan?: Progress
  /** Model henüz bilinmezken maskotu seçen tahmin (üst ajanın ya da iş akışının modeli); etikete yazılmaz */
  guess?: string
  /** Modelin nereden öğrenildiği: 'spawn' | 'step' | 'result' | 'workflow' | 'cli' | 'config' (ipucu için) */
  modelFrom?: string
  /** agent.spawn subagentType ya da AgentInfo.type (unvan için) */
  agentType?: string
  /** Masa kartının unvanı (numarasız): 'Yazılımcı', 'Dedektif'; `name` bunun numaralısı */
  title?: string
  /** Bir kez görülen yeni unvan: ikinci kez gelirse geçerli olur (titremesin) */
  titleNext?: string
  /** 0.9 etkinlik animasyonu (activities.ts): gösterilen ana etkinlik, bekleyen aday, olay */
  act?: ActState
  /** Masanın gösterdiği iş (masa.ts); `sonraki`: bir kez görülen aday, 8 sn sürerse ya da ikinci çağrıda gelirse geçerli olur */
  masa?: { is: string; at: number; sonraki?: string; gorulme?: number; cagri?: number }
  /** Son araçların izi (en çok 8, yeni sonda): yalnız türetilmiş işaretler */
  trail?: ActMark[]
}

/** Son araçların izi: yalnız türetilmiş işaretler; ham komut/yol/metin ASLA */
export type ActMark = { t: number; id?: string; f?: 1; d?: 1; s?: 'audit' | 'security' | 'refactor' | 'debug' | 'ok' | 'done' | 'yayin' }

/** Bir işçinin etkinlik durumu (manifest adları). */
export type ActState = {
  /** gösterilen ana etkinlik (varyant dahil) */
  id?: string
  /** id'nin başladığı an (yalnız id değişince yenilenir) */
  at: number
  /** id'yi doğrulayan son araç anı (60 sn tutma) */
  seen: number
  /** bir kez görülen aday (2-kez kuralı) */
  next?: string
  /** adayın görüldüğü an (tanınmış ama onaylanmamış uzun komut derleme sayılmasın) */
  nextAt?: number
  /** tek seferlik olay */
  ev?: { id: string; at: number; until: number }
  /** 1.1: sürüp giden hata/bekleme döngüleri (en yüksek bant görünür, alttakiler duraklar) */
  loops?: ActLoop[]
  /** 1.1: sırada bekleyen tek seferlikler (en çok 2, yüksek öncelik önde) */
  evQ?: { id: string; prio: number }[]
  /** 1.1: olay başına son oynatma anı (bekleme süresi, kural 3) */
  cd?: Record<string, number>
}

/** 1.1: bir hata/bekleme döngüsü; yalnız senaryo kodu ve zaman tutulur, ham hata metni ASLA. */
export type ActLoop = {
  /** senaryo kodu (ACTS adı): 'izin-bekle', 'kota-oturum', 'sonsuz-dongu' … */
  id: string
  /** başladığı an */
  at: number
  /** TTL: bu andan sonra söner (bekleme ve kilit döngülerinde yok) */
  until?: number
  /** bekleme 30 dk sürerse düşük yoğunluklu uyku görünümüne iner */
  lowAt?: number
  /** küresel olay (kota, giriş, ağ): bütün ofise yansır, balon yalnız patronda */
  global?: boolean
  /** sıkıştırma: otomatik ya da elle */
  mode?: 'auto' | 'manual'
  /** kotanın yenileneceği an (saat kadranında gösterilir) */
  resetAt?: number
  /** 429 kuyruğunda kaçıncı deneme */
  tries?: number
}


export type LimitReading = { kind: string; pct: number; resetsAt?: string }

export type Usage = {
  ctxPct?: number
  ctxTokens?: number
  ctxWindow: number
  /** Claude's own compaction window (its context bar divides by this one), when it differs from the model's */
  ctxClaudeWindow?: number
  limits: LimitReading[]
  usd?: number
  at: number
  /** the context % at each change, the latest last, for the sparkline */
  history?: number[]
  /** each limit's readings [time, %] in its current window, shared across chats (limit pace) */
  samples?: Record<string, Array<[number, number]>>
}

/** One cost figure: USD at the API list prices ("if you had bought it from the API") and where it came from. */
export type CostFigure = { usd?: number; src?: 'kadran' | 'yerel' | 'motor' }

/** The cost panel: this chat, today (every Claude Code chat on this computer), this week (Sunday 10:00 Istanbul), this month. */
export type Costs = { at: number; chat: CostFigure; today: CostFigure; week: CostFigure; month: CostFigure; estimated: boolean; unknown: number; weekStart: number; scanning?: boolean; failed?: boolean }

export type Turn = {
  active: boolean
  model?: string
  effort?: string
  startedAt?: number
  lastEndedAt?: number
  steps: number
  turns: number
  /** Patronun TodoWrite planı */
  plan?: Progress
  /** İşin bittiği an: tur yanıtla bitti ve ekipte çalışan kalmadı. Bir kez yazılır, yeni istekte silinir */
  doneAt?: number
  /** Arka planda süren görevler (tür başına sayı); hiç yoksa alan yok */
  bg?: { shell: number; monitor: number; workflow: number; agent: number }
  /** Motorun oturum durumu */
  status?: 'busy' | 'waiting' | 'idle'
}

export type BreakdownRow = { name: string; tokens: number; color: string; kind: string }
export type BreakdownItem = { name: string; tokens: number; note?: string }

export type Breakdown = {
  at: number
  total: number
  max: number
  pct: number
  model: string
  /** the % Claude's own context bar reads (its compaction window), when that differs from `pct` */
  claudePct?: number
  categories: BreakdownRow[]
  memory: BreakdownItem[]
  mcp: BreakdownItem[]
  skills: BreakdownItem[]
  agents: BreakdownItem[]
}

/** Panelin sekmeleri. Eski kayıtlardaki adlar (ekip, akis, baglam, maliyet) sekmeOf ile bunlara çevrilir. */
export type Tab = 'ofis' | 'sayac'

export type UiPrefs = {
  tab: Tab
  motion: boolean
  settings?: boolean
  /** 2.x kaydından kalabilir; okunmaz */
  compact?: boolean
  lang?: 'tr' | 'en' | 'de' | 'es' | 'fr'
  /** 2.4: tema: yoksa ya da 'otomatik' ise yüzeyin kendi teması (masaüstü uygulaması, VS Code) */
  tema?: 'otomatik' | 'acik' | 'koyu'
  /** 2.4: panel hücresinin piksel tahmininin düzeltmesi (Ayarlar → Boyut), 0,7–1,3 */
  olcek?: number
}

/** Ofiste dokunulan şey ve verdiği karşılık; `n`: art arda kaçıncı dokunuş. */
export type Dokunma = { hedef: string; tur: 'soz' | 'kirbac' | 'esya'; no: number; at: number; n: number }
export type TepkiDurumu = {
  son?: Dokunma
  /** kırbaç elde */
  kirbac?: 1
  /** hedefin son söylediği söz: art arda aynısı gelmesin */
  soz?: Record<string, number>
  say?: number
  /** "Daha hızlı ol de": son iletildiği an ve sonucu */
  hizlan?: { at: number; nasil: 'gidiyor' | 'gitti' | 'kutuda' | 'olmadi' }
}

/** `/ofis demo`: how many made-up agents, since when. */
export type GosteriDurumu = { n: number; bas: number }
/** The surprises found (numbers), and the one found last with its moment. */
export type Defter = { bulunan: string[]; yeni?: { ad: string; at: number } }

declare module 'claude-code' {
  interface PluginState {
    'piksel-ofis': {
      workers: Shaped<Worker[]>
      usage: Shaped<Usage>
      turn: Shaped<Turn>
      breakdown: Shaped<Breakdown | null>
      prefs: Shaped<UiPrefs>
      theme: Shaped<'dark' | 'light'>
      frame: Shaped<number>
      costs: Shaped<Costs>
      tepki: Shaped<TepkiDurumu>
      gosteri: Shaped<GosteriDurumu | null>
      defter: Shaped<Defter>
    }
  }
}

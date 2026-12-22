// Etkinlik kaydı: işçinin yaptığı her iş ve başına gelen her olay, ofisin az sayıdaki hareketinden birine
// ve elindeki küçük nesneye bağlanır (char-data.ts HAREKET, NESNE). Resim yoktur; figür çizer.
import type { HareketAdi } from './turler'

export type ActClass = 'gorev' | 'olay' | 'ambiyans'
export type ActRole = 'ana' | 'varyant'
export type ActEntry = {
  id: string
  cls: ActClass
  /** aynı anda birden çok aday varsa yüksek olan kazanır */
  prio: number
  /** eşitler arasında seçilme ağırlığı */
  /** bir kez oynar, sonra biter */
  once: boolean
  /** olay olarak gösterildiği süre (ms) */
  ms: number
  hareket: HareketAdi
  nesne?: string
  role: ActRole
  /** varyantın ya da katmanın ana kaydı */
  of?: string
}

// ad · sınıf (g görev, a ambiyans, o olay) · öncelik · süre ms · hareket[:nesne] · ekler
// ekler: tek (bir kez) · va> (varyant)
const KAYIT = `
paint-canvas g 70 1200 yaz:firca
pixel-sketch g 72 1200 yaz:kalem
quill-write g 55 1200 yaz:kalem
music-compose g 70 1200 yaz:nota
film-shoot g 68 1200 calistir:kamera
idea-bulb g 62 1200 dusun:ampul tek
type-fast g 40 1200 yaz
bug-fix g 58 1200 calistir:anahtar
compile-wait g 52 1500 calistir
code-read g 35 1200 oku
test-tube g 60 1200 calistir:tup
test-tube_fail g 80 1200 hata:tup va>test-tube
plan-blueprint g 62 1200 oku:pafta
globe-spin g 55 1200 ara
radar-scan g 55 1200 ara:durbun
library-shelf g 50 1200 ara:dosya
map-explore g 48 1200 oku:harita
magnify-eye g 70 1200 ara
dictionary-translate g 60 1500 oku:kitap
binoculars g 45 1333 bekle:durbun
periscope g 58 1500 bekle:durbun
security-cam g 55 2000 bekle:kamera
watch-lighthouse g 56 1500 bekle:fener
checklist-audit g 60 2000 oku:liste
checklist-audit_fail g 80 2000 yaz:liste va>checklist-audit
detective-hunt g 66 1200 ara
radio-call g 60 3000 ver:telsiz
paper-plane g 62 1200 ver:ucak tek p0.85
mail-envelope g 64 1200 ver:zarf tek
megaphone-announce g 50 1200 ver:megafon
headset-listen g 60 1200 calistir:telsiz
handoff-baton g 57 2000 ver tek p0.15
chart-grow g 58 1500 oku:grafik
abacus-calc g 54 1200 yaz:grafik
spreadsheet-fill g 62 1200 yaz:liste
database-barrel g 62 1200 calistir:fici
funnel-filter g 50 1200 ara:fici
scale-compare g 50 1500 dusun:liste
deploy-rocket g 72 1200 ver:roket tek
archive-boxes g 45 1200 ver:kutu tek
memory-brain g 74 1200 dusun:kitap
shield-guard g 72 2000 bekle:kalkan
git-branch g 56 1200 calistir:dal
broom-cleanup g 46 1200 calistir:supurge
coffee-break a 10 1200 dinlen:fincan
nap-zzz a 15 1500 uyu
overheat-sweat a 65 1200 yaz
error-sparks o 50 1200 hata tek
queue-ticket o 76 60000 bekle:saat
confetti-party o 85 1600 kutla tek
giris-gerek o 98 1800000 izin:kart_kilit
kota-haftalik o 97 1800000 uyu
kota-oturum o 96 1800000 uyu
iptal o 88 1500 selam tek
izin-bekle o 85 1800000 izin
izin-onay o 85 600 bitti tek
asiri-yuk-529 o 75 60000 bekle:saat
asiri-yuk-durdu o 75 1800 hata:saat tek
ag-kopuk o 74 180000 bekle:fis
zaman-asimi o 72 20000 bekle:saat
baglam-asildi o 68 2500 hata:dosya tek
sonsuz-dongu o 67 180000 calistir:dongu
sikistirma o 66 150000 dusun:kutu
hata-serisi o 64 60000 hata:anahtar
toparlandi o 30 1400 bitti tek
soru-bekle o 83 1800000 soru
sunucu-500 o 62 2000 hata:fici tek
derleme-hata o 53 2000 hata:anahtar tek
komut-zaman-asimi o 57 2000 hata:saat tek
alt-ajan-dustu o 61 2200 hata:telsiz tek
kredi-bitti o 94 1800000 izin:kart_pil
cok-buyuk-413 o 52 2200 hata:kutu tek
cikti-siniri o 48 2500 hata:dosya tek
alt-ajan-yok o 69 1800000 bekle:durbun
hesap-kilit o 97 1200 izin:kart_kilit
kota-devam o 90 2500 bitti tek
kota-devam-yok o 55 2000 hata:saat tek
akis-yarim o 45 1800 hata:dosya tek
sertifika o 50 2000 hata:kalkan tek
model-reddi o 58 2000 hata tek
model-yok o 56 2000 hata:harita tek
gecersiz-istek o 54 1800 hata:zarf tek
model-gecis o 40 2000 ver:telsiz tek
arac-cozulemedi o 46 1800 hata:fis tek
uzun-dusunme o 25 180000 dusun
kural-engeli o 47 1500 hata:kalkan tek
mcp-kopuk o 51 2000 hata:fis tek
komut-hata o 42 1000 hata tek
test-kirik o 53 2000 hata:tup tek
dosya-yok o 44 1800 hata:buyutec tek
disk-dolu o 59 2500 hata:kutu tek
git-catisma o 49 2500 hata:dal tek
isci-coktu o 59 2000 hata:telsiz tek`

const SINIF: Readonly<Record<string, ActClass>> = { g: 'gorev', o: 'olay', a: 'ambiyans' }
function kayit(satir: string): ActEntry {
  const [id = '', sinif = '', prio, ms, is = '', ...ek] = satir.split(' ')
  const [hareket, nesne] = is.split(':') as [HareketAdi, string | undefined]
  const of = ek.find(x => x.startsWith('va>'))?.slice(3)

  return {
    id,
    cls: SINIF[sinif] ?? 'gorev',
    prio: Number(prio),
    once: ek.includes('tek'),
    ms: Number(ms),
    hareket,
    ...(nesne ? { nesne } : {}),
    role: of ? 'varyant' : 'ana',
    ...(of ? { of } : {}),
  }
}

export const ACTS: Readonly<Record<string, ActEntry>> = Object.fromEntries(KAYIT.trim().split('\n').map(s => [s.slice(0, s.indexOf(' ')), kayit(s)]))

/** [katlanmis token, id]: uzun token once */
export const ACT_TRIGGERS: ReadonlyArray<readonly [string, string]> = [
  ["multi-perspective-decision-wheel", "scale-compare"],
  ["rate limit reset beklemesi", "nap-zzz"],
  ["orkestra worker başlatma", "radio-call"],
  ["image_generative_expand", "paint-canvas"],
  ["ai-image-video-studio", "paint-canvas"],
  ["create_project_backup", "archive-boxes"],
  ["fallback model geçişi", "queue-ticket"],
  ["product-brainstorming", "idea-bulb"],
  ["read_console_messages", "security-cam"],
  ["claude-security:scan", "shield-guard"],
  ["context dolmak üzere", "nap-zzz"],
  ["graphify query_graph", "code-read"],
  ["statistical-analysis", "chart-grow"],
  ["çok sayıda tool call", "overheat-sweat"],
  ["claude.md düzenleme", "memory-brain"],
  ["ai-music-and-sound", "music-compose"],
  ["clean_up_worktrees", "broom-cleanup"],
  ["consolidate-memory", "memory-brain"],
  ["gmail create_draft", "mail-envelope"],
  ["stakeholder-update", "megaphone-announce"],
  ["brightdata search", "globe-spin"],
  ["run_in_background", "security-cam"],
  ["teammate bildirim", "paper-plane"],
  ["translate-content", "dictionary-translate"],
  ["artifact publish", "deploy-rocket"],
  ["consensus search", "globe-spin"],
  ["exit code 0 dışı", "error-sparks"],
  ["list_deployments", "binoculars"],
  ["purchase-advisor", "scale-compare"],
  ["pushnotification", "megaphone-announce"],
  ["reverse-engineer", "detective-hunt"],
  ["apply_migration", "database-barrel"],
  ["doc-coauthoring", "quill-write"],
  ["idea-generation", "idea-bulb"],
  ["image_fill_area", "paint-canvas"],
  ["image_vectorize", "pixel-sketch"],
  ["media_summarize", "headset-listen"],
  ["python -c hesap", "abacus-calc"],
  ["scheduled-tasks", "watch-lighthouse"],
  ["security-review", "checklist-audit"],
  ["security-review", "shield-guard"],
  ["sesi yazıya dök", "headset-listen"],
  ["subagent sonucu", "handoff-baton"],
  ["update_formulas", "abacus-calc"],
  ["wrangler deploy", "deploy-rocket"],
  ["429 rate limit", "queue-ticket"],
  ["529 overloaded", "queue-ticket"],
  ["draw_svg_image", "pixel-sketch"],
  ["email-sequence", "mail-envelope"],
  ["generate_image", "paint-canvas"],
  ["mesaj gönderme", "paper-plane"],
  ["metrics-review", "chart-grow"],
  ["office-docs-qa", "checklist-audit"],
  ["projeyi incele", "map-explore"],
  ["schedulewakeup", "watch-lighthouse"],
  ["veriyi temizle", "funnel-filter"],
  ["wrap_up başarı", "confetti-party"],
  ["append_values", "spreadsheet-fill"],
  ["beyin notları", "memory-brain"],
  ["browser_fetch", "radar-scan"],
  ["deep-research", "globe-spin"],
  ["deploy başarı", "confetti-party"],
  ["inbox-manager", "mail-envelope"],
  ["neden bozuldu", "detective-hunt"],
  ["orkestra plan", "plan-blueprint"],
  ["retry backoff", "queue-ticket"],
  ["start_session", "radio-call"],
  ["strateji-test", "scale-compare"],
  ["system-design", "plan-blueprint"],
  ["testler geçti", "confetti-party"],
  ["update_values", "spreadsheet-fill"],
  ["validate-data", "funnel-filter"],
  ["architecture", "plan-blueprint"],
  ["data:analyze", "chart-grow"],
  ["gh pr checks", "binoculars"],
  ["gh pr create", "git-branch"],
  ["görseli anla", "magnify-eye"],
  ["localization", "dictionary-translate"],
  ["make_request", "radar-scan"],
  ["notebookedit", "type-fast"],
  ["pdf_to_image", "magnify-eye"],
  ["preview_logs", "security-cam"],
  ["scan_secrets", "shield-guard"],
  ["search_files", "library-shelf"],
  ["senduserfile", "megaphone-announce"],
  ["video_render", "film-shoot"],
  ["doc-writer", "quill-write"],
  ["code-review", "checklist-audit"],
  ["code-review", "code-read"],
  ["dosyayı bul", "library-shelf"],
  ["execute_sql", "database-barrel"],
  ["görsel üret", "paint-canvas"],
  ["hyperframes", "film-shoot"],
  ["nano-banana", "paint-canvas"],
  ["npm install", "compile-wait"],
  ["pip install", "compile-wait"],
  ["sendmessage", "handoff-baton"],
  ["sendmessage", "paper-plane"],
  ["server busy", "queue-ticket"],
  ["sql-queries", "database-barrel"],
  ["stack trace", "detective-hunt"],
  ["update_plan", "plan-blueprint"],
  ["ux-ui-audit", "checklist-audit"],
  ["yüksek efor", "overheat-sweat"],
  ["brainstorm", "idea-bulb"],
  ["croncreate", "watch-lighthouse"],
  ["get_status", "binoculars"],
  ["git commit", "git-branch"],
  ["izin reddi", "error-sparks"],
  ["izin reddi", "shield-guard"],
  ["kontrol et", "checklist-audit"],
  ["lint --fix", "broom-cleanup"],
  ["listagents", "periscope"],
  ["müzik üret", "music-compose"],
  ["onboarding", "map-explore"],
  ["piksel çiz", "pixel-sketch"],
  ["root cause", "detective-hunt"],
  ["screenshot", "magnify-eye"],
  ["ses efekti", "music-compose"],
  ["task devri", "handoff-baton"],
  ["tool error", "error-sparks"],
  ["transcribe", "headset-listen"],
  ["csv yazma", "spreadsheet-fill"],
  ["dashboard", "chart-grow"],
  ["error log", "detective-hunt"],
  ["exception", "error-sparks"],
  ["fikir ver", "idea-bulb"],
  ["implement", "type-fast"],
  ["memory.md", "memory-brain"],
  ["move_file", "archive-boxes"],
  ["multiedit", "type-fast"],
  ["nöbet tut", "watch-lighthouse"],
  ["rapor yaz", "quill-write"],
  ["resim çiz", "paint-canvas"],
  ["test fail", "error-sparks"],
  ["todowrite", "plan-blueprint"],
  ["translate", "dictionary-translate"],
  ["uzun idle", "coffee-break"],
  ["video yap", "film-shoot"],
  ["websearch", "globe-spin"],
  ["durum ne", "binoculars"],
  ["firewall", "shield-guard"],
  ["git push", "deploy-rocket"],
  ["graphify", "map-explore"],
  ["hayal et", "idea-bulb"],
  ["ideogram", "paint-canvas"],
  ["plan yap", "plan-blueprint"],
  ["pr merge", "confetti-party"],
  ["premiere", "film-shoot"],
  ["refactor", "broom-cleanup"],
  ["remotion", "film-shoot"],
  ["schedule", "watch-lighthouse"],
  ["simplify", "broom-cleanup"],
  ["supabase", "database-barrel"],
  ["tax-prep", "abacus-calc"],
  ["validate", "test-tube"],
  ["webfetch", "radar-scan"],
  ["workflow", "radio-call"],
  ["worktree", "git-branch"],
  ["yazı yaz", "quill-write"],
  ["araştır", "globe-spin"],
  ["arşivle", "archive-boxes"],
  ["compare", "scale-compare"],
  ["favicon", "pixel-sketch"],
  ["firefly", "paint-canvas"],
  ["forward", "mail-envelope"],
  ["handoff", "handoff-baton"],
  ["hesapla", "abacus-calc"],
  ["kod yaz", "type-fast"],
  ["monitor", "security-cam"],
  ["podcast", "headset-listen"],
  ["release", "deploy-rocket"],
  ["ripgrep", "library-shelf"],
  ["standup", "megaphone-announce"],
  ["tail -f", "security-cam"],
  ["test et", "test-tube"],
  ["whisper", "headset-listen"],
  ["wrap_up", "megaphone-announce"],
  ["açıkla", "code-read"],
  ["backup", "archive-boxes"],
  ["branch", "git-branch"],
  ["deploy", "deploy-rocket"],
  ["devret", "handoff-baton"],
  ["filter", "funnel-filter"],
  ["format", "broom-cleanup"],
  ["formül", "abacus-calc"],
  ["incele", "code-read"],
  ["jingle", "music-compose"],
  ["makale", "quill-write"],
  ["memory", "memory-brain"],
  ["pandas", "chart-grow"],
  ["rebase", "git-branch"],
  ["runway", "film-shoot"],
  ["scrape", "radar-scan"],
  ["sheets", "spreadsheet-fill"],
  ["sprite", "pixel-sketch"],
  ["sqlite", "database-barrel"],
  ["triage", "funnel-filter"],
  ["vercel", "deploy-rocket"],
  ["verify", "checklist-audit"],
  ["agent", "handoff-baton"],
  ["agent", "radio-call"],
  ["build", "compile-wait"],
  ["cargo", "compile-wait"],
  ["crawl", "radar-scan"],
  ["debug", "detective-hunt"],
  ["dedup", "funnel-filter"],
  ["kling", "film-shoot"],
  ["merge", "git-branch"],
  ["pixel", "pixel-sketch"],
  ["reply", "mail-envelope"],
  ["veo-3", "film-shoot"],
  ["çevir", "dictionary-translate"],
  ["auth", "shield-guard"],
  ["diff", "scale-compare"],
  ["docx", "quill-write"],
  ["done", "confetti-party"],
  ["edit", "type-fast"],
  ["find", "library-shelf"],
  ["flux", "paint-canvas"],
  ["glob", "library-shelf"],
  ["grep", "library-shelf"],
  ["i18n", "dictionary-translate"],
  ["ikon", "pixel-sketch"],
  ["izle", "binoculars"],
  ["loop", "watch-lighthouse"],
  ["suno", "music-compose"],
  ["task", "radio-call"],
  ["tree", "map-explore"],
  ["xlsx", "spreadsheet-fill"],
  ["zoom", "magnify-eye"],
  ["a/b", "scale-compare"],
  ["bug", "bug-fix"],
  ["fix", "bug-fix"],
  ["ocr", "magnify-eye"],
  ["rea", "detective-hunt"],
  ["tar", "archive-boxes"],
  ["tsc", "compile-wait"],
  ["zip", "archive-boxes"],
  ["jq", "funnel-filter"],
  ["ls", "map-explore"],
  ["qa", "checklist-audit"],
  ["rm", "broom-cleanup"],
]

// 98 etkinlik, 100 serit, 243 tetik; toplam b64 48084 karakter

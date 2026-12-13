# Claude Code için Piksel Ofis

**Claude Code oturumunu canlı bir piksel ofise çeviren mod: ana model patron masasında, her alt ajan ve dış ajan kendi masasında.**

[![Son sürüm](https://img.shields.io/github/v/release/yigityildiz0/claude-pixel-office?label=s%C3%BCr%C3%BCm)](https://github.com/yigityildiz0/claude-pixel-office/releases/latest)
[![Lisans: MIT](https://img.shields.io/badge/lisans-MIT-blue)](LICENSE)
[![Claude Code eklentisi](https://img.shields.io/badge/Claude%20Code-eklentisi-D97757)](https://github.com/yigityildiz0/claude-pixel-office)
[![Çalıştığı yer](https://img.shields.io/badge/%C3%A7al%C4%B1%C5%9Ft%C4%B1%C4%9F%C4%B1%20yer-masa%C3%BCst%C3%BC%20uygulamas%C4%B1%20%7C%20VS%20Code%20%7C%20terminal-555)](#kurulum)
[![Ağ: yok](https://img.shields.io/badge/a%C4%9F-yok-2EA043)](#gizlilik)
[![Dil: EN | TR](https://img.shields.io/badge/dil-EN%20%7C%20TR-informational)](#kullanım)

[English](README.md) | **Türkçe**

<p align="center">
  <a href="https://github.com/yigityildiz0/claude-pixel-office/releases/latest/download/claude-pixel-office.zip"><img src="https://img.shields.io/badge/%C4%B0ndir-claude--pixel--office.zip-D97757?style=for-the-badge&logo=github" alt="claude-pixel-office.zip dosyasını indir (son sürüm)"></a>
  <a href="https://github.com/yigityildiz0/claude-pixel-office/releases"><img src="https://img.shields.io/badge/S%C3%BCr%C3%BCmler-t%C3%BCm%20s%C3%BCr%C3%BCmler-24292F?style=for-the-badge" alt="Bütün sürümler"></a>
  <a href="CHANGELOG.md"><img src="https://img.shields.io/badge/De%C4%9Fi%C5%9Fiklik%20g%C3%BCnl%C3%BC%C4%9F%C3%BC-yenilikler-6E40C9?style=for-the-badge" alt="Değişiklik günlüğü"></a>
</p>

Claude Code içinde kur:

```
/plugin install piksel-ofis --marketplace yigityildiz0/claude-pixel-office
```

Ardından açık sohbetlerde `/reload-plugins` çalıştır. Öteki kurulum yolları (iki adımlı, zip'ten) [Kurulum](#kurulum) bölümünde.

![Kalabalık bir ofis: 17 alt ajanı gözetleyen patron, Codex ve Claude masaları, gösterge rafı ve skor tabelası](docs/img/ofis-genel-aciklamali.png)

| # | Bölüm | Ne gösterir |
|:-:|---|---|
| 1 | **Tabela** | Ofisin adı; bir tur sürerken **MESAİDE**, değilse **MOLA**. Yayımlanan sürümde *Piksel Ofis* yazar. |
| 2 | **LED skor tabelası** | **BUGÜN** (bu bilgisayardaki bütün Claude Code sohbetleri) ve **BU SOHBET**, tokenların API liste fiyatlarıyla karşılığıdır, faturan değildir. Altında **AJAN AKTİF** (çalışan masa / tüm masalar), **TUR**, **OKUMA**; yer kaldıkça başka sayaçlar (yazım, komut, web, arama, biten iş) da görünür. |
| 3 | **Beyaz tahta** | Başlığı patronun durumudur (burada *DÜŞÜNÜYOR*); istek not kartını, o anki düşünceyi ve plan ilerlemesini taşır. Bu resimde bulanıklaştırıldı. |
| 4 | **Patron masası** | Plaka *PATRON · Gözetliyor* der: ekip çalışıyor, patronun kendi aracı yok, dürbünle bakıyor. Altındaki satır, çalışan alt ajanları platforma göre sayar: *ALT AJAN 17 · Claude 10 · Codex 7 · Antigravity 0*. |
| 5 | **Gösterge rafı** | Su sebili = **BAĞLAM DOLULUĞU**, batarya = **HAFTALIK KALAN**, halka = **BU HIZLA BİTER** (bu hızla verilen gün ve saatte biter). |
| 6 | **Bir Codex masası** | `>_` rozetli *Dış Uzman 2* kartı, plakada model ve efor (*GPT-6.3 Astra · orta*), altında etkinlik (*Kod okuyor*), monitörde o anki iş. |
| 7 | **Bir Claude alt ajan masası** | *Kâşif 6* (ajan türünden gelen unvan), *Sonnet 5.5 · orta*, büyüteçle *Web'de arıyor*. *Sonuca bakıyorum…* balonu, bir aracın sonucunun az önce döndüğünü söyler. |
| 8 | **Kayan yazı bandı** | Canlı olay akışı, en yenisi solda. Bu resimde bulanıklaştırıldı. |

<details>
<summary><b>Ekran görüntüleri hakkında</b> (sürümler, özel çizim, neyin bulanıklaştırıldığı)</summary>

Görüntüler yazarın kendi ofis kurulumundan, farklı sürümlerde (bir kısmı 2.4 öncesi) alındı; düzen ve etiketler hem birbirinden hem senin göreceğinden farklı olabilir. O kurulum farklı ve özel bir karakter seti çizer, masa rozetleri de farklıdır. Resimlerde tabela *Piksel Ofis* olarak yeniden boyandı ve platform rozetleri yeniden çizildi, ama figürler hâlâ o özel setten. Yayımlanan eklenti kendi özgün figürlerini (Claude Code turuncu, Codex yeşil, Antigravity mavi) ve aşağıda anlatılan rozetleri çizer.

Resimlerdeki model adları (GPT-6.3 Astra, Gemini 4 Hydrogen ve diğerleri) yalnız o an çalışan örneklerdir, desteklenen modellerin listesi değildir. İstem metinleri, kişisel dosya adları ve özel adlar bulanıklaştırıldı ya da kapatıldı (dolar tutarları görünür kalır); alt yazılardaki dosya adları genel örneklerdir.

</details>

<details>
<summary><b>Arayüz etiketleri ve İngilizce karşılıkları</b></summary>

Arayüz varsayılan olarak Türkçedir; **Ayarlar**'dan İngilizceye geçilir. En sık karşılaşılan etiketler ve İngilizce kipte çizilen metin:

| Türkçe | İngilizce kip | Nerede |
|---|---|---|
| MESAİDE / MOLA | ON DUTY / BREAK | Tabela |
| BUGÜN / BU SOHBET | TODAY / THIS CHAT | Skor tabelası (API fiyatı karşılığı) |
| AJAN AKTİF · OKUMA · YAZIM · KOMUT · ARAMA · BİTEN İŞ | AGENTS ON · READS · WRITES · COMMANDS · SEARCHES · DONE | Skor tabelası sayaçları |
| BAĞLAM DOLULUĞU | CONTEXT USED | Su sebili |
| HAFTALIK · KALAN | WEEKLY · LEFT | Batarya |
| BU HIZLA BİTER · Yeter · YENİLENİR | RUNS OUT AT THIS PACE · Enough · RESETS | Tahmin halkası |
| PATRON · Gözetliyor | BOSS · Keeping watch | Patron plakası |
| ALT AJAN | SUBAGENTS | Patron sayacı |
| Dış Uzman · Yedek Patron | Outside Expert · Deputy Boss | Masa unvanları |
| Kâşif · Yazılımcı · Dedektif · Test Mühendisi | Scout · Developer · Detective · Test Engineer | Masa unvanları |
| Derleniyor · Bitirdi | Compiling · Finished | Masa durumları |
| Genel · Ekip · Bağlam · Maliyet · Ayarlar | Office · Team · Context · Cost · Settings | Sekmeler |

</details>

## İçindekiler

- [Kimin için](#kimin-için)
- [Özellikler](#özellikler)
- [Nasıl çalışır](#nasıl-çalışır)
- [Resimlerle tur](#resimlerle-tur)
- [Kurulum](#kurulum)
- [Kullanım](#kullanım)
- [Orkestra ile birlikte kullanım](#orkestra-ile-birlikte-kullanım)
- [Güncelleme ve kaldırma](#güncelleme-ve-kaldırma)
- [SSS](#sss)
- [Sorun giderme](#sorun-giderme)
- [Gizlilik](#gizlilik)
- [Geliştirme](#geliştirme)
- [Bağlantılı projeler](#bağlantılı-projeler)
- [Lisans](#lisans)

## Kimin için

Uzun ya da paralel Claude Code oturumları yürütüp kimin çalıştığını, kimin takıldığını, kimin seni beklediğini ve planından ne kaldığını bir bakışta görmek isteyenler için. Her masa, çalışanın o an ne yaptığını gösterir; duvarlarda bağlam doluluğu, kalan kullanım hakkı, bitiş tahmini ve oturumun API fiyatlarıyla ne tutacağı durur.

Mod hiçbir modeli çağırmaz ve sistem istemine bir şey eklemez; bu yüzden token harcamaz.

## Özellikler

| Özellik | Kısaca |
|---|---|
| **Ofis paneli doldurur** | Yerleşim motoru en-boy oranına ve ekip sayısına göre üç düzenden birini seçer, masaları figürler okunur kalacak boyda kurar; 260 px genişlikten itibaren çalışır. Yukarıdan aşağı bölgeler: duvar (tabela, saat, skor tabelası), gösterge rafı, patron şeridi, masa ızgarası, kayan bant. |
| **Her platforma bir figür** | Görünüşü model değil platform belirler: Claude Code döngüleri (alt ajan, iş akışı ajanı, takım arkadaşı) turuncu, Codex yeşil, Antigravity ve Gemini CLI mavi; patron taçlı turuncu figürdür. Model ve efor masa plakasında yazar. |
| **Platform rozetleri** | `>_` Codex, mavi yukarı ok Antigravity, iki pencere başka bir Claude Code sohbeti; rozetsiz masa bu sohbetin Claude alt ajanıdır. |
| **Etiketli göstergeler** | Her sayının altında etiketi vardır, kullanım hakkı her yerde **kalan** olarak okunur. 5 saatlik penceresi olmayan planlarda (ör. Ultra) o pencere hiç görünmez; model başına haftalık alt sayaç kendi batarya hücresini alır. |
| **Yer değiştiren masalar** | Yeni gelen yürüyerek girer ve ilk boş masaya oturur; biri ayrılınca arkadakiler yürüyerek ilerler. 24 masa aşılırsa önce çalışanlar oturur. İç içe alt ajanlar onları başlatanın altına oturur, başlatan *Yedek Patron* olur. Görev, mesaj ve raporlar masalar arasında kâğıt uçakla uçar. |
| **Etkinlik ve hata animasyonları** | Son araçlar, görev ve durum masada bir propa dönüşür (klavye, kod okuma, derleme, karşılaştırma, web araması, git işi ve daha fazlası). Hız sınırı, zaman aşımı, izin beklemesi, kopan bağlantı, bağlam taşması, kırılan derleme ve test, kota kilidi gibi durumların her birinin kendi kısa animasyonu vardır. Ham hata metni, komut ve tam yol asla çizilmez. |
| **Dış ajanlar** | Codex ve Antigravity koşuları bu sohbetin kabuk çağrılarından, Codex oturum günlüklerinden, Antigravity konuşma dosyalarından, Windows'ta hafif bir süreç taramasından ve kuruluysa [Kadran](https://github.com/yigityildiz0/kadran)'ın ajan anlık görüntüsünden bulunur. Her koşu yalnız onu başlatan sohbetin ofisinde oturur (bkz. [sahiplik](#sahiplik-masa-kimin)). |
| **Maliyet paneli** | **Maliyet** sekmesi bu sohbeti, bugünü, bu haftayı ve bu ayı API liste fiyatlarıyla gösterir (karşılıktır, aboneliğin ücreti değildir). Hafta, haftalık limitin son yenilendiği andan başlar. |
| **Yorgunluk** | Kullanım hakkı azaldıkça ofis yorulur: yavaş yürüme, esneme, ter, uyuklama. |
| **İki dil, iki tema** | Türkçe ya da İngilizce (**Ayarlar** → *Dil: Türkçe* / *Language: English*); açık ya da koyu tema, Claude masaüstü uygulamasının kendi ayarından okunur. |
| **Bilgisayarı yormaz** | Yinelenen bütün işler tek uyarlamalı zamanlayıcıdadır ve kimse bakmazken yavaşlar; sonsuz animasyonlar saniyede ~30 adımla sınırlıdır; resim bir boyut ve öğe bütçesinde kalır; önbelleklerin sabit tavanı vardır; eski geçici dosyalar günde bir kez temizlenir. |

## Nasıl çalışır

```mermaid
flowchart LR
  subgraph IN["Girdiler"]
    E["Claude Code olayları<br/>araç çağrıları, ajan başla/bitir,<br/>model akışı, kancalar"]
    U["Kullanım ve limitler<br/>bağlam, 5 saat, haftalık"]
    SH["Bu sohbetin kabuk çağrıları<br/>codex, agy, gemini"]
  end
  subgraph OUT["Dış ajan kaynakları"]
    K["Kadran anlık görüntüsü<br/>ajanlar.json"]
    CX["Codex oturum günlükleri<br/>~/.codex/sessions"]
    AG["Antigravity<br/>konuşma dosyaları"]
    PS["Süreç taraması<br/>önce tasklist, sonra PowerShell"]
  end
  OWN{"Sahiplik denetimi<br/>sahiplik.ts"}
  ST["Oturum durumu<br/>çalışanlar, kullanım, tur,<br/>sayaçlar, akış, maliyet"]
  ACT["Etkinlik, maskot, unvan<br/>activities.ts, logic.ts"]
  LAY["Yerleşim<br/>ızgara, masalar, yollar"]
  DRAW["Çizim<br/>scene.ts, props.ts, gauges.ts"]
  PANE["Panel<br/>tek SVG, sığacak ölçekte"]
  E --> ST
  U --> ST
  SH --> ST
  K --> OWN
  CX --> OWN
  AG --> OWN
  PS --> OWN
  OWN -->|"bu sohbetin ya da<br/>kimsenin olmayan koşular"| ST
  ST --> ACT --> LAY --> DRAW --> PANE
```

Panelin çizdiği her şey tek bir oturum durumundan gelir. Dış ajanlar önce sahiplik denetiminden geçer; açık başka bir sohbetin başlattığı koşu burada masa olmaz.

### Sahiplik: masa kimin?

```mermaid
sequenceDiagram
  participant A as Sohbet A ofisi
  participant B as Sohbet B ofisi
  participant BOOK as Sahiplik defteri<br/>sahiplik.SOHBET.json
  participant RUN as codex koşusu
  A->>BOOK: kendi kabuk çağrısını yazar, yalnız platform ve zaman
  A->>RUN: kabuğundan codex başlatır
  Note over A,B: koşu bilgisayar genelinde görünür, Kadran, Codex günlükleri ve süreç listesinde
  B->>RUN: koşuyu görür
  B->>B: koşunun ana süreci B'nin Claude süreci değil
  B->>BOOK: başka sohbetin çağrısı koşuya B'nin kendi çağrılarından daha iyi uyuyor
  B-->>RUN: yabancı, B'nin ofisinde masa yok
  A->>RUN: aynı ana süreç ya da kendi çağrısı uyuyor
  A-->>RUN: A'nın ofisinde masa
```

Her ofis kendi Claude Code ana sürecinin kimliğini bilir ve dış koşu başlatan kendi kabuk çağrılarını küçük bir defterde tutar (platform ve zaman; komut asla). Ana süreci başka bir sohbetin süreci olan ya da başka sohbetin çağrısının açıkça daha iyi uyduğu koşu atlanır. Hiçbir sohbetin çağrısına uymayan koşu (kendi terminalin, Codex uygulaması) eskisi gibi her ofiste görünür. 2.5.0'dan önce başka bir sohbetin Codex ya da Antigravity ajanları bu sohbetin ofisinde masa kurabiliyordu.

### Kalan hak, hız ve yorgunluk

```mermaid
flowchart TD
  L["Motordan gelen limitler<br/>five_hour, seven_day,<br/>seven_day_MODEL"] --> R["Pencere başına kalan<br/>100 eksi kullanılan"]
  R --> BAT["Batarya hücreleri<br/>5S KALAN, HAFTALIK KALAN,<br/>model alt sayacı"]
  L --> P{"Kota bandı tahmini<br/>kota-tahmin.json<br/>3 dk'dan taze ve<br/>aynı pencere mi?"}
  P -->|"evet"| PACE["Bandın hızı"]
  P -->|"hayır"| OWNP["Ofisin kendi hızı<br/>son ölçümlerden"]
  PACE --> RING["Tahmin halkası<br/>Yeter, BU HIZLA BİTER saati<br/>ya da YENİLENİR"]
  OWNP --> RING
  L --> F["Yorgunluk düzeyi: 5 saatlik ve<br/>haftalık kullanımın büyüğü"]
  F --> F0["%60 altı: 0, normal hız"]
  F --> F1["%60-79: 1, hız 0,85"]
  F --> F2["%80-91: 2, hız 0,7, ter"]
  F --> F3["%92 ve üstü ya da 5 saatlik pencere<br/>30 dk içinde dolacaksa: 3, hız 0,5,<br/>boştaki masalar uyuklar"]
```

Batarya, planın sahip olduğu her pencereden kalanı gösterir. Kota bandı çalışıyorsa ofis bandın tahminini kullanır, böylece ikisi aynı şeyi söyler; yoksa kendi hesabını yapar. Yorgunluk animasyonları ve yürüyüşü yavaşlatır, ter ya da uyuklama ekler.

### Oto-sıkıştırma: kim sıkıştırır?

```mermaid
flowchart TD
  M["Bağlam % ölçülür"] --> ON{"Oto-sıkıştırma açık ve<br/>% eşikte ya da üstünde mi?"}
  ON -->|"hayır"| NO["Yapılacak bir şey yok"]
  ON -->|"evet"| HOLD{"Tur sürüyor ya da yeni<br/>sıkıştırıldı mı (yeniden ölçüm<br/>ve 3 dk beklenir)?"}
  HOLD -->|"evet"| NO
  HOLD -->|"hayır"| BAND{"Bu sohbet için<br/>kota bandı çalışıyor mu?"}
  BAND -->|"evet"| BC["Bant sıkıştırır"]
  BAND -->|"hayır"| ENG{"Motorun eşiği biliniyor ve<br/>ofisinkine eşit ya da altında mı?"}
  ENG -->|"evet"| EC["Motor sıkıştırır, tur ortasında da;<br/>kesikli çizgi Claude der"]
  ENG -->|"hayır"| OC["Ofis turlar arasında<br/>bir kez sıkıştırır"]
```

Claude Code'un yerleşik oto-sıkıştırması tur ortasında da çalışabilir; ofis yalnız turlar arasında sıkıştırır. Bu yüzden motor önce gelir: Motorun eşiği ofisinkine eşit ya da altındaysa ofis kenara çekilir, su sebilindeki kesikli çizgi motorun eşiğini gösterir (*Claude*). Bağlam bu eşiği 10 puan geçtiği hâlde motor sıkıştırmamışsa ofis turlar arasında devralır. Herhangi bir sıkıştırmadan sonra bağlam yeniden ölçülene ve en az 3 dakika geçene kadar yenisi tetiklenmez.

Önerilen motor ayarı `~/.claude/settings.json` içinde; `CLAUDE_AUTOCOMPACT_PCT_OVERRIDE` ortam değişkeni tanımsız kalsın:

```json
{
  "autoCompactWindow": 400000
}
```

### Maliyet paneli

```mermaid
flowchart LR
  T["3 dakikada bir<br/>aynı anda tek tarama"] --> KC{"Kadran maliyet.json var mı?"}
  KC -->|"var"| KD["Bugün ve bu ay<br/>Kadran'dan"]
  T --> SC["node scripts/maliyet-tara.mjs<br/>ayrı süreç, artımlı,<br/>150 sn bütçe, 768 MB yığın"]
  SC --> RD["~/.claude/projects/**/*.jsonl okunur<br/>yalnız usage, model, ileti kimliği, zaman"]
  RD --> DD["İleti kimliğiyle tekilleştirilir,<br/>model başına token toplamı"]
  DD --> PR["hooks/fiyat.ts<br/>API liste fiyatları"]
  KD --> CP["Maliyet sekmesi ve skor tabelası<br/>bu sohbet, bugün, hafta, ay"]
  PR --> CP
```

Tarayıcı ileti metnini hiç çözmez. Bayt ofseti önbelleği tutar; her geçiş yalnız yeni kısmı okur. Hafta, haftalık limitin son yenilenmesinden başlar (bilinmiyorsa İstanbul saatiyle Pazar 10.00). Tarama için Node.js `PATH` üzerinde olmalıdır; yoksa panel Kadran'ın verdiğini gösterir ya da taramanın başarısız olduğunu söyler.

## Resimlerle tur

### Panel, nesneleri ve göstergeleri

![Sekmeler, duvar saati ve takvim, skor tabelası, bant, patron masası, görev panosu, göstergeler ve sayaçlar](docs/img/panel-ve-gostergeler-aciklamali.png)

Göstergelerin ofis nesnesi olduğu eski bir düzen (2.4 öncesi).

| # | Bölüm | Ne gösterir |
|:-:|---|---|
| 1 | **Sekmeler** | *Genel* (ofis), *Ekip (6)* (ekip ve sayısı), *Bağlam* (bağlam dökümü) ve katlanan *Ayarlar*. 2.3'ten beri *Maliyet* sekmesi de var. |
| 2 | **Tabela** | *MOLA*: süren bir tur yok. |
| 3 | **Duvar saati ve takvim** | İstanbul saati, sıfırlanma noktasıyla 5 saatlik pencere yayı ve haftalık yenilenme günü işaretli hafta şeridi. |
| 4 | **Skor tabelası** | API fiyatlarıyla *BUGÜN* ve *BU SOHBET*. |
| 5 | **Kayan bant** | En yeni olay solda; dosyalar yalnız adıyla görünür (*Dedektif okudu · style.css*). |
| 6 | **Patron masası** | *PATRON · Boşta*, patronun modeli ve eforu (*Opus 5.5 · orta*). |
| 7 | **Görev panosu** | Not kartında istek ve son adım (*düzenledi · notlar.md*). |
| 8 | **Su sebili, batarya, öğütücü** | Bağlam (*%40*, 398 bin token), tahmin saatiyle 5 saatlik (*5S*) ve haftalık (*H*) pencere, oto-sıkıştırma eşiği (*oto %75*). 2.4'ten beri batarya kalanı gösterir. |
| 9 | **Kitaplık, arşiv, sunucu dolabı** | Okunan dosyalar (*99 dosya*), dosya yazımları (*27 yazım*), çalıştırılan komutlar (*337*). |
| 10 | **Kahve köşesi ve dinlenme** | Biten her iş bir bardak (*15 iş bitti*); mesaj bekleyen takım arkadaşları kanepede dinlenir (*Dinlenme*). |
| 11 | **Derleme** | Ön planda 8 sn'yi geçen ve ofisin adını koyamadığı kabuk komutu, dönen çark ve *Derleniyor* olarak görünür. |

### Çalışan ekip

![İşte altı Claude alt ajanı: kod yazıyor, derliyor, okuyor](docs/img/calisan-ekip-aciklamali.png)

| # | Bölüm | Ne gösterir |
|:-:|---|---|
| 1 | **Kod yazma** | *Yazılımcı 3*'ün yanında klavye ve kod ekranı, *Kod yazıyor*. |
| 2 | **Derleme** | *Yazılımcı*'nın yanında *Derleniyor* çarkı. |
| 3 | **Skor tabelası** | API fiyatlarıyla bugün ve bu sohbet. |
| 4 | **Görev panosu** | İstek ve son adım. |
| 5 | **Sayaçlar** | *103 dosya* okundu, *40 yazım*, *354* komut. |
| 6 | **Kayan bant** | *Yazılımcı 3 düzenledi · index.php* (yalnız dosya adı, yol asla). |
| 7 | **Bağlam, kalan hak ve oto-sıkıştırma** | Önceki resimdeki gibi. |

Masa unvanları ajan türünden ve görevden gelir: Keşif ajanına *Kâşif*, kod yazana *Yazılımcı*, hata ayıklama görevine *Dedektif*, test koşana *Test Mühendisi*; tekrarlananlar numaralanır.

### Efor, sıradaki araç ve ısı işareti

![Yüksek eforda dokuz alt ajan: ısı işaretleri, sıradaki araçlar ve boş bir masa](docs/img/yuksek-efor-ve-sira-aciklamali.png)

| # | Bölüm | Ne gösterir |
|:-:|---|---|
| 1 | **Patron plakası ve sayaç** | *ALT AJAN 9 · Claude 9 · Codex 0 · Antigravity 0*; yalnız çalışan masalar sayılır. |
| 2 | **Isı işareti** (alev, termometre, ter) | Efor ayarı değil, ağır yük. Bir iş 30 dakikayı geçince ya da 150 araç çağrısına varınca, ofis yorgunken (yorgunluk 2 ve üstü) ya da hata serisi sırasında çıkar; patronda bağlam %85'i geçince. |
| 3 | **Model plakası** | *Sonnet 5.5 · yüksek*: model ve sözcükle efor. |
| 4 | **"Sırada" balonu** | Model henüz bir araç çağrısı yazıyor; balon, araç çalışmadan önce aracı ve belli olunca dosyayı söyler (*Sırada: Yazma · main.js*). |
| 5 | **Sıradaki boş masa** | *Sıradaki*: yeni gelenin oturacağı masa. |
| 6 | **Gösterge rafı** | Bağlam, haftalık kalan, hız. |
| 7 | **Skor tabelası** | API fiyatlarıyla bugün ve bu sohbet. |
| 8 | **Terazi** | *Karşılaştırıyor*. |
| 9 | **Kod sayfası** | *Kod okuyor*. |

<p>
  <img src="docs/img/kesit-yuk-ikonu.png" alt="Yakın plan: veri süzen ve dosya arayan masaların üstünde ısı işareti" width="420">
  <img src="docs/img/kesit-sinama-ve-karsilastirma.png" alt="Yakın plan: düşünen test mühendisi ve karşılaştıran kâşif" width="420">
</p>

Yakın planlar: *Veri süzüyor* (huni) ve *Dosya arıyor* (kitaplık) üstünde ısı işareti; düşünen bir *Test Mühendisi* ve terazisiyle karşılaştıran bir *Kâşif*.

### Dış uzman

![İki Claude alt ajanının yanında kendi masasında bir Antigravity koşusu](docs/img/dis-uzman-aciklamali.png)

| # | Bölüm | Ne gösterir |
|:-:|---|---|
| 1 | **Antigravity masası** | Platform rozetli *Dış Uzman*, model ve efor (*Gemini 4 Hydrogen · çok yüksek*), durum ve masadaki süre (*Düşünüyor · 0dk*). Anten, hattaki dış işçiyi gösterir. |
| 2 | **Kayan bant** | *Dış Uzman Gemini 4 Hydrogen · çok yüksek · başladı · Antigravity*. |
| 3 | **Patron sayacı** | *ALT AJAN 3 · Claude 2 · Codex 0 · Antigravity 1*. |
| 4 | **Görev panosu** | İstek ve son adım. |
| 5 | **Gösterge rafı** | Bağlam %55, haftalık %66 kalan, bu hızla Salı 14.58'de biter. |
| 6 | **Skor tabelası** | *BU SOHBET*, *BUGÜN*'den yüksek olabilir: Bir sohbet birkaç güne yayılabilir. |
| 7 | **Bir Claude masası** | *Asistan*, *Sonnet 5.5 · orta*, *Derleniyor · 10dk* (bu masada on dakika). |
| 8 | **Selam** | Yeni gelen otururken selam verir (*Merhaba patron!*); burada kısmen örtülü. |

### İş akışı ajanları, hatalar ve boş masalar

![Eski bir ofis: araç hatası bildiren iş akışı ajanları, bir Antigravity masası, boş masalar, komut çalıştıran patron](docs/img/is-akisi-ve-hata-aciklamali.png)

Eski çizim ve etiketlerle erken bir sürüm (1.x).

| # | Bölüm | Ne gösterir |
|:-:|---|---|
| 1 | **Araç hatası** | İki iş akışı ajanı *Araç hata verdi, bakıyorum* der. |
| 2 | **Antigravity masası** | *Flash #4*, bir Gemini Flash koşusu. |
| 3 | **Boş masalar** | *Hazır masa*. 2.4'ten beri yalnız ilk boş masa *Sıradaki* etiketini taşır. |
| 4 | **Skor tabelası (eski)** | *TUR 9 · AJAN 5/5 · ARAÇ 148 · BUGÜN $18.50*. |
| 5 | **Batarya ve öğütücü** | *5S %75*, *H %56*, tahmin saati, *oto %75*. |
| 6 | **Komut çalıştıran patron** | Balon, çağrının tek satırlık açıklamasını gösterir; komutun kendisini asla. |
| 7 | **Sekmeler** | Turun ilk resmindeki gibi. |
| 8 | **Sıradaki araç** | *Sırada: Okuma* (bir okuma çalışmak üzere). |

![Yakın plan: araç hataları, işini bitiren bir Antigravity koşusu, masasına yürüyen biri, boş masalar](docs/img/kesit-hata-ve-hazir-masa.png)

Aynı sürümden yakın plan: işini bitiren bir koşu (*Gemini · Bitirdi*), başının üstünde adıyla masalar arasında yürüyen bir başkası ve oturabileceği hazır masalar.

## Kurulum

Claude Code 2.1.345 ile denendi.

### Pazar yerinden (önerilen)

Claude Code'da çalıştır:

```
/plugin install piksel-ofis --marketplace yigityildiz0/claude-pixel-office
```

Sürümün tek adımlı satırı tanımıyorsa önce pazar yerini ekle, sonra oradan kur:

```
/plugin marketplace add yigityildiz0/claude-pixel-office
/plugin install piksel-ofis@claude-pixel-office
```

Ardından açık sohbetlerde `/reload-plugins` çalıştır.

<details>
<summary><b>Zip'ten</b> (son sürümün çevrimdışı kopyası)</summary>

1. [claude-pixel-office.zip](https://github.com/yigityildiz0/claude-pixel-office/releases/latest/download/claude-pixel-office.zip) dosyasını indir. Bağlantı her zaman son sürümü gösterir.
2. Arşivi kalıcı tutacağın bir klasöre aç. Gereken, içinde `.claude-plugin/marketplace.json` bulunan klasördür.
3. Claude Code'da o klasörü yerel pazar yeri olarak ekle ve oradan kur. Klasörün yolunu yaz: tam yol ya da `./` ile başlayan göreli yol (yalın `ad/ad` biçimi GitHub deposu sayılır).

```
/plugin marketplace add ./claude-pixel-office
/plugin install piksel-ofis@claude-pixel-office
```

Kabuktan `claude plugin marketplace add <klasör>` ve `claude plugin install piksel-ofis@claude-pixel-office` aynı işi yapar. Yeni bir sürüme geçmek için zip'i yeniden indir, klasörü değiştir ve `/plugin marketplace update claude-pixel-office` çalıştır.

</details>

### Paneli açmak

Claude masaüstü uygulamasında ve VS Code'da panel, oturum başlarken kendiliğinden açılır. Kapatmak için eklenti seçeneği `otomatikAc`'ı `false` yap. Terminalde paneli `/ofis` ile aç.

### İsteğe bağlı yardımcılar

| Yardımcı | Ne katar |
|---|---|
| `PATH` üzerinde **Node.js** | **Maliyet** sekmesi için maliyet taraması. |
| **[Kadran](https://github.com/yigityildiz0/kadran)** | Başka terminal ve uygulamalardaki ajanlar, ortak maliyet verisi. |
| **[Kota bandı](https://github.com/yigityildiz0/claude-usage-band)** (`kota-bandi`) | Tek ve ortak oto-sıkıştırma ayarı, tek tahmin. |

## Kullanım

- `/ofis` paneli yeniden açar.
- Yeni sohbette oto-sıkıştırma açık ve %75'tedir. Claude Code'un kendi sıkıştırmasının eşiği bu değere eşit ya da altındaysa önce o çalışır (bkz. [Oto-sıkıştırma: kim sıkıştırır?](#oto-sıkıştırma-kim-sıkıştırır)).

| Sekme | Ne gösterir |
|---|---|
| **Genel** | Ofisin kendisi. |
| **Ekip** | Ağaç olarak ekip: Her alt ajan onu işe alanın altında. Bir çalışana tıklamak konuşmasını açar. |
| **Bağlam** | Bağlam dökümü. |
| **Maliyet** | API liste fiyatlarıyla bu sohbet, bugün, bu hafta ve bu ay. |
| **Ayarlar** | Aşağıdaki denetimleri açar. |

<details>
<summary><b>Ayarların ayrıntısı</b></summary>

| Denetim | Ne yapar | Varsayılan ve aralık |
|---|---|---|
| **Oto-sıkıştırma** | Ofisin oto-sıkıştırmasını açar ya da kapatır; düğme eşiği de gösterir. | Açık, %75 |
| **−5 / +5** | Eşiği değiştirir (yalnız oto-sıkıştırma açıkken görünür). | %15-95, 5'er adım |
| **Şimdi sıkıştır** | Bu sohbeti hemen sıkıştırır. | |
| **Hareket** | Animasyonları açar ya da kapatır. | Açık |
| **Açıklamalar** | Resmin altında her nesneyi açıklayan bir lejant. | Kapalı |
| **Boyut − / +** | Resim kesiliyor ya da kenarda şerit kalıyorsa ölçeği düzeltir. | %100; %70-130, 10'ar adım |
| **Dil: Türkçe / Language: English** | Arayüz dilini değiştirir; resim hemen yeniden çizilir. | Türkçe |
| Kaynak satırı | Ofisin yazdığı klasörlerdeki dosya sayısı, boyut ve son temizlik. | |

Eklenti seçeneği (`/plugin` menüsünden):

| Seçenek | Ne yapar | Varsayılan |
|---|---|---|
| `otomatikAc` | Oturum başlarken paneli kendiliğinden açar (masaüstü uygulaması ve VS Code). | `true` |

</details>

## Orkestra ile birlikte kullanım

[Orkestra](https://github.com/yigityildiz0/orkestra), her alt görev için model, efor ve platform seçen bir Claude Code skill'idir. **Kimin ne yapacağına** Orkestra karar verir; Piksel Ofis bunu **izlemeni** sağlar. İkisi birbirine muhtaç değildir, ofis de Orkestra için bir ayar istemez.

```mermaid
flowchart TB
  BOSS["Claude Code sohbetin<br/>patron masası"] --> ORK["Orkestra her alt görev için<br/>model, efor ve platform seçer"]
  ORK --> CL["Claude alt ajanları<br/>her birine bir masa, turuncu"]
  ORK --> CX["Sohbetin kabuğunda codex<br/>Dış Uzman masası, yeşil"]
  ORK --> AG["Sohbetin kabuğunda agy ya da gemini<br/>Dış Uzman masası, mavi"]
  CL --> BACK["Sonuçlar patrona döner"]
  CX --> BACK
  AG --> BACK
  PO["Piksel Ofis paneli"] -.->|"izler, model çağırmaz"| CL
  PO -.-> CX
  PO -.-> AG
```

- **Claude alt ajanları** motorun kendi ajan listesinden gelir; her masa plakası seçilen model ve eforu gösterir.
- Orkestra'nın bu sohbetin kabuğundan başlattığı **Codex, Antigravity ve Gemini CLI koşuları** kabuk çağrısının kendisinden görülür (CLI, model, efor; komut metni asla) ve platform rozetiyle *Dış Uzman* masasına oturur.
- **Sahiplik:** Orkestra'nın bir sohbette başlattığı koşu, birkaç sohbet açık olsa da yalnız o sohbetin ofisinde oturur.
- **Patron sayacı:** *ALT AJAN n · Claude a · Codex b · Antigravity c*, işin platformlara nasıl dağıldığını bir bakışta gösterir.

Orkestra'yı kurmak için [kurulum bölümüne](https://github.com/yigityildiz0/orkestra/blob/HEAD/README.tr.md#kurulum) bak.

## Güncelleme ve kaldırma

- `/plugin` menüsünden güncelle ya da `/plugin marketplace update claude-pixel-office`, ardından `/reload-plugins` çalıştır.
- Değişiklikler için [CHANGELOG.md](CHANGELOG.md).

<details>
<summary><b>Kaldırma</b> ve geride kalanlar</summary>

```
/plugin uninstall piksel-ofis
```

Geride iki veri klasörü kalır:

| Klasör | İçinde ne var | Silinsin mi? |
|---|---|---|
| `~/.claude/plugins/data/piksel-ofis/` | Maliyet önbelleği ve küçük durum dosyaları | Ofisle işin bittiyse evet |
| `~/.claude/plugins/data/claude-auto-compact/` | Kota bandıyla ortak oto-sıkıştırma ayarı | Yalnız kota bandı da kurulu değilse |

</details>

## SSS

<details>
<summary><b>Token harcıyor mu?</b></summary>

Hayır. Mod hiçbir modeli çağırmaz ve sistem istemine bir şey eklemez. Yalnız olayları ve dosyaları okuyup bir resim çizer.

</details>

<details>
<summary><b>Ofis %37 bağlam diyor, Claude'un çubuğu %62. Hangisi doğru?</b></summary>

İkisi de, ama farklı pencereler üzerinden. Claude'un kendi çubuğu tokenları **sıkıştırma penceresine** böler (`auto` modunda 597K; öyle ayarladıysan 400K). Ofis ise **modelin penceresine** böler (1M). İkisi farklıysa ofis ikisini birden gösterir: örneğin *%37* ve *Claude'da %62*. Eşitlemek için uygulamanın oto-sıkıştırma ayarında modelin kendi penceresini seç; o zaman tek rakam görünür.

</details>

<details>
<summary><b>Dolar tutarları faturam mı?</b></summary>

Hayır. **BUGÜN**, **BU SOHBET** ve **Maliyet** sekmesi, tokenların API liste fiyatlarıyla ne tutacağını gösterir. Abonelikte bu bir karşılıktır, ödenen ücret değildir. Fiyatlar tek yerdedir: `hooks/fiyat.ts`.

</details>

<details>
<summary><b>BU SOHBET neden BUGÜN'den yüksek?</b></summary>

Bir sohbet birkaç güne yayılabilir. **BUGÜN** yalnız bugünü, bu bilgisayardaki bütün Claude Code sohbetleri üzerinden sayar; **BU SOHBET** sohbetin tamamını.

</details>

<details>
<summary><b>Kadran, kota bandı ya da Orkestra gerekli mi?</b></summary>

Hayır. Her biri bir şey katar (başka uygulamalardaki dış ajanlar ve maliyet verisi; ortak oto-sıkıştırma ayarı ve tahmin; model yönlendirme), ama ofis tek başına çalışır.

</details>

<details>
<summary><b>Çalışanın figürünü model mi belirler, platform mu?</b></summary>

Platform. Claude Code turuncu, Codex yeşil, Antigravity ve Gemini CLI mavi. Model ve efor masa plakasında yazar.

</details>

<details>
<summary><b>Windows dışında çalışır mı?</b></summary>

Ofis, Claude Code nerede çalışıyorsa orada çalışır. Codex ve Antigravity koşuları için süreç taraması ve sistem teması okuması Windows araçlarını kullanır (`tasklist`, `powershell.exe`, `reg query`). Başka sistemlerde dış koşular yine bu sohbetin kabuk çağrılarından, Codex oturum günlüklerinden, Antigravity konuşma dosyalarından ve Kadran'dan bulunur.

</details>

## Sorun giderme

<details>
<summary><b>Panel kendiliğinden açılmıyor.</b></summary>

Otomatik açılma yalnız Claude masaüstü uygulamasında ve VS Code'da çalışır. Başka yerde `/ofis` çalıştır. Eklenti seçeneği `otomatikAc`'ın `false` olmadığına da bak.

</details>

<details>
<summary><b><code>/ofis</code> bulunamıyor.</b></summary>

Komut oturum başlarken kaydedilir. `/reload-plugins` çalıştır ya da yeni sohbet aç.

</details>

<details>
<summary><b>Ofis kıpırdamıyor.</b></summary>

**Ayarlar**'da **Hareket**'in açık olduğuna bak.

</details>

<details>
<summary><b>Resim kesiliyor ya da kenarda şerit kalıyor.</b></summary>

**Ayarlar**'daki **Boyut −/+**'yı kullan. Panelin piksel boyu, uygulamanın varsayılan yazı boyundan tahmin edilir.

</details>

<details>
<summary><b>Maliyet paneli boş ya da tarama başarısız diyor.</b></summary>

Node.js kur ve terminalde `node` çalıştığından emin ol. Büyük bir geçmişin ilk taraması birkaç on saniye sürebilir.

</details>

<details>
<summary><b>Dış ajanlar görünmüyor.</b></summary>

Bu sohbetin kabuğundan başlatılan koşular her zaman görünür. Ötekiler için günlükler (Codex), konuşma dosyaları (Antigravity), süreç taraması (Windows) ya da Kadran gerekir. Açık başka bir sohbetin başlattığı koşu bilerek yalnız o sohbetin ofisinde görünür.

</details>

<details>
<summary><b>Bir masada model yanlış ya da boş.</b></summary>

Yeni model adları genel bir kuralla ayrıştırılır (aile, sürüm, en çok iki ad sözcüğü), ama platformlar değişir. Önce modu güncelle; hâlâ yanlışsa kod asistanından modeli `hooks/model.ts` ve `hooks/logic.ts`'e eklemesini iste.

</details>

<details>
<summary><b>Sıkıştırma iki kez çalışıyor ya da hiç çalışmıyor.</b></summary>

Bu mod ile kota bandından yalnız biri sıkıştırır; ikisi aynı ayarı gösterir. Claude Code'un kendi motoru önce gelir ve tur ortasında da sıkıştırabilir: Eşiği modunkine eşit ya da altındaysa mod kenara çekilir, su sebilindeki kesikli çizgi *Claude* der. Tek ve net bir ayar için `~/.claude/settings.json` içine `"autoCompactWindow": 400000` yaz, `CLAUDE_AUTOCOMPACT_PCT_OVERRIDE` tanımsız kalsın.

</details>

## Gizlilik

Her şey yerelde çalışır. `plugin.json` hiçbir ağ adresi bildirmez, mod ağa çıkmaz. Komut metni, istem ve tam yol asla saklanmaz ve gösterilmez; dosyalar yalnız adıyla görünür.

<details>
<summary><b>Başlattığı süreçler</b></summary>

- `node`: maliyet tarayıcısı ve kendi bayat geçici dosyalarının günlük temizliği.
- Windows'ta: `reg query` (sistemin açık/koyu ayarı, dakikada en çok bir kez), `tasklist` ve `powershell.exe` (Codex/Antigravity koşuları için süreç bakışı ve bu sohbetin ana süreç kimliği). PowerShell yalnız yeni bir Codex ya da Antigravity süreci belirince açılır.

Kabuk komutlarından yalnız türetilmiş bilgi tutulur: hangi CLI başlatıldı, modeli, eforu, profil adı ve sandbox kipi.

</details>

<details>
<summary><b>Okuduğu dosyalar</b> (varsa)</summary>

| Dosya | Ne okunur |
|---|---|
| `~/.claude/projects/**/*.jsonl` | Maliyet paneli için yalnız `usage`, `model`, `message.id` ve `timestamp` alanları |
| `~/.codex/sessions` (ya da `CODEX_HOME`) | Yalnız yapı: oturum kimliği, alt ajanın ebeveyni ve takma adı, model, efor, tur açık mı, araç çağrısının türü. İleti, istem, komut, yol ya da araç çıktısı asla, `auth.json` asla |
| `~/.codex/config.toml` ve profil dosyaları | Yalnız model ve efor |
| Antigravity konuşma klasörleri | Yalnız dosya adları ve son yazma zamanları |
| Claude masaüstü uygulamasının `config.json`'u | Yalnız tema |
| Kadran'ın `ajanlar.json` ve `maliyet.json`'u (`KADRAN_DIZINI`, `%LOCALAPPDATA%\Kadran`, sonra eski `CETVEL_DIZINI`, `%LOCALAPPDATA%\Cetvel`) | Ajan karmaları, kısa adlar, model, efor, durum, etkinlik ve hata türleri, zamanlar, sayaçlar ve maliyet rakamları |
| Kota bandının `kota-tahmin.json`'u | Tahmini |

</details>

<details>
<summary><b>Yazdığı dosyalar</b></summary>

Hepsi `~/.claude/plugins/data/` altında:

- `piksel-ofis/`: maliyet önbelleği, süreç bakışının sonucu, sohbet başına kendi çağrılarının platformu ve zamanıyla bir sahiplik defteri.
- `claude-auto-compact/` (kota bandıyla ortak): sohbet başına küçük bir JSON dosyası ve "canlı" işareti.

</details>

## Geliştirme

Katkı notları [AGENTS.md](AGENTS.md)'de. Depo kökünde:

```
claude plugin validate .
claude plugin test .
node --test scripts/maliyet-tara.test.mjs
```

Bir değişiklik bitmeden üçü de geçmelidir (2.5.3: 216 eklenti testi, 8 tarayıcı testi).

## Bağlantılı projeler

| Proje | Ne işe yarar |
|---|---|
| [Kadran](https://github.com/yigityildiz0/kadran) | Bütün yapay zekâ limitleri tek kadranda (önceki adı Cetvel / Burette); ajan anlık görüntüsü ve maliyet dosyası bu ofisi besler. |
| [Kota bandı](https://github.com/yigityildiz0/claude-usage-band) | İstem kutusunun üstündeki kullanım bandı; oto-sıkıştırma ayarını ve tahminini paylaşır. |
| [Orkestra](https://github.com/yigityildiz0/orkestra) | Her alt görev için model, efor ve platform seçen Claude Code skill'i; bu ofis işçilerinin nerede oturduğunu gösterir. |

Yazarın diğer projeleri: [github.com/yigityildiz0](https://github.com/yigityildiz0).

## Lisans

[MIT](LICENSE) © Yiğit Yıldız

Bu deponun kodundaki karakterler, simgeler ve proplar bu proje için çizilmiş özgün piksel sanattır. Claude, Codex, Antigravity ve Gemini yalnız platform etiketi olarak anılır; bu proje sahipleriyle bağlantılı değildir ve onlarca onaylanmamıştır.

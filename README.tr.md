# Claude Code için Piksel Ofis

[English](README.md) | Türkçe

Piksel Ofis (`piksel-ofis`), Claude Code oturumunu yan panelde canlı bir piksel ofise çeviren bir moddur. Ana model patron masasında çalışır, her alt ajan kendi masasına oturur, dış ajanlar (Codex, Antigravity, Gemini CLI) da onların yanında yer alır. Her masa, çalışanın o an ne yaptığını gösterir; duvarlarda bağlam doluluğu, kalan kullanım hakkı, bitiş tahmini ve oturumun API fiyatlarıyla ne tutacağı durur.

Uzun ya da paralel Claude Code oturumları yürütüp kimin çalıştığını, kimin takıldığını, kimin seni beklediğini ve planından ne kaldığını bir bakışta görmek isteyenler içindir. Mod hiçbir modeli çağırmaz ve sistem istemine bir şey eklemez; bu yüzden token harcamaz.

```
/plugin install piksel-ofis --marketplace yigityildiz0/claude-pixel-office
```

![Kalabalık bir ofis: 17 alt ajanı gözetleyen patron, Codex ve Claude masaları, gösterge rafı ve skor tabelası](docs/img/ofis-genel-aciklamali.png)

1. **Tabela:** ofisin adı; bir tur sürerken **MESAİDE**, değilse **MOLA**. Yayımlanan sürümde *Piksel Ofis* yazar.
2. **LED skor tabelası:** **BUGÜN** (bu bilgisayardaki bütün Claude Code sohbetleri) ve **BU SOHBET**, tokenların API liste fiyatlarıyla karşılığıdır, faturan değildir. Altında **AJAN AKTİF** (çalışan masa / tüm masalar), **TUR**, **OKUMA**; yer kaldıkça başka sayaçlar (yazım, komut, web, arama, biten iş) da görünür.
3. **Beyaz tahta:** başlığı patronun durumudur (burada *DÜŞÜNÜYOR*); istek not kartını, o anki düşünceyi ve plan ilerlemesini taşır. Bu resimde bulanıklaştırıldı.
4. **Patron masası:** plaka *PATRON · Gözetliyor* der (ekip çalışıyor, patronun kendi aracı yok, dürbünle bakıyor). Altındaki satır, çalışan alt ajanları platforma göre sayar: *ALT AJAN 17 · Claude 10 · Codex 7 · Antigravity 0*.
5. **Gösterge rafı:** su sebili = **BAĞLAM DOLULUĞU**, batarya = **HAFTALIK KALAN**, halka = **BU HIZLA BİTER** (bu hızla verilen gün ve saatte biter).
6. **Bir Codex masası:** `>_` rozetli *Dış Uzman 2* kartı, plakada model ve efor (*GPT-6.3 Astra · orta*), altında etkinlik (*Kod okuyor*), monitörde o anki iş.
7. **Bir Claude alt ajan masası:** *Kâşif 6* (ajan türünden gelen unvan), *Sonnet 5.5 · orta*, büyüteçle *Web'de arıyor*. *Sonuca bakıyorum…* balonu, bir aracın sonucunun az önce döndüğünü söyler.
8. **Kayan yazı bandı:** canlı olay akışı, en yenisi solda. Bu resimde bulanıklaştırıldı.

> **Ekran görüntüleri hakkında.** Görüntüler yazarın kendi ofis kurulumundan, farklı sürümlerde (bir kısmı 2.4 öncesi) alındı; düzen ve etiketler hem birbirinden hem senin göreceğinden farklı olabilir. O kurulum farklı ve özel bir karakter seti çizer, masa rozetleri farklıdır; resimlerde tabela *Piksel Ofis* olarak yeniden boyandı ve platform rozetleri yeniden çizildi, ama figürler hâlâ o özel setten. Yayımlanan eklenti kendi özgün figürlerini (Claude Code turuncu, Codex yeşil, Antigravity mavi) ve aşağıda anlatılan rozetleri çizer. Resimlerdeki model adları (GPT-6.3 Astra, Gemini 4 Hydrogen ve diğerleri) yalnız o an çalışan örneklerdir, desteklenen modellerin listesi değildir. Resimlerde istem metinleri, kişisel dosya adları ve özel adlar bulanıklaştırıldı ya da kapatıldı (dolar tutarları görünür kalır); aşağıdaki alt yazılarda geçen dosya adları genel örneklerdir.

## İçindekiler

- [Özellikler](#özellikler)
- [Nasıl çalışır](#nasıl-çalışır)
- [Resimlerle tur](#resimlerle-tur)
- [Kurulum](#kurulum)
- [Kullanım](#kullanım)
- [Güncelleme ve kaldırma](#güncelleme-ve-kaldırma)
- [Sorun giderme](#sorun-giderme)
- [Gizlilik](#gizlilik)
- [Geliştirme](#geliştirme)
- [İlişkili projeler](#ilişkili-projeler)
- [Lisans](#lisans)

## Özellikler

- **Ofis paneli doldurur.** Yerleşim motoru en-boy oranına ve ekip sayısına göre üç düzenden birini seçer, masaları figürler okunur kalacak boyda kurar; 260 px genişlikten itibaren çalışır. Yukarıdan aşağı bölgeler: duvar (tabela, saat, skor tabelası), gösterge rafı, patron şeridi, masa ızgarası, kayan bant.
- **Her platforma bir figür.** Görünüşü model değil platform belirler: Claude Code döngüleri (alt ajan, iş akışı ajanı, takım arkadaşı) turuncu, Codex yeşil, Antigravity ve Gemini CLI mavi; patron taçlı turuncu figürdür. Model ve efor masa plakasında yazar. Masa kartındaki rozet platformu söyler: `>_` Codex, mavi yukarı ok Antigravity, iki pencere başka bir Claude Code sohbeti, rozetsiz bu sohbetin Claude alt ajanı.
- **Etiketli göstergeler.** Her sayının altında etiketi vardır, kullanım hakkı her yerde **kalan** olarak okunur. 5 saatlik penceresi olmayan planlarda (ör. Ultra) o pencere hiç görünmez; model başına haftalık alt sayaç kendi batarya hücresini alır.
- **Yer değiştiren masalar.** Yeni gelen yürüyerek girer ve ilk boş masaya oturur; biri ayrılınca arkadakiler yürüyerek ilerler. 24 masa aşılırsa önce çalışanlar oturur. İç içe alt ajanlar onları başlatanın altına oturur, başlatan *Yedek Patron* olur. Görev, mesaj ve raporlar masalar arasında kâğıt uçakla uçar.
- **Etkinlik ve hata animasyonları.** Son araçlar, görev ve durum masada bir propa dönüşür (klavye, kod okuma, derleme, karşılaştırma, web araması, git işi ve daha fazlası). Hız sınırı, zaman aşımı, izin beklemesi, kopan bağlantı, bağlam taşması, kırılan derleme ve test, kota kilidi gibi durumların her birinin kendi kısa animasyonu vardır. Ham hata metni, komut ve tam yol asla çizilmez.
- **Dış ajanlar.** Codex ve Antigravity koşuları bu sohbetin kabuk çağrılarından, Codex oturum günlüklerinden, Antigravity konuşma dosyalarından, Windows'ta hafif bir süreç taramasından ve kuruluysa [Kadran](https://github.com/yigityildiz0/kadran)'ın ajan anlık görüntüsünden bulunur. Her koşu yalnız onu başlatan sohbetin ofisinde oturur (bkz. [sahiplik](#sahiplik-masa-kimin)).
- **Maliyet paneli.** **Maliyet** sekmesi bu sohbeti, bugünü, bu haftayı ve bu ayı API liste fiyatlarıyla gösterir (karşılıktır, aboneliğin ücreti değildir). Hafta, haftalık limitin son yenilendiği andan başlar.
- **Yorgunluk.** Kullanım hakkı azaldıkça ofis yorulur: yavaş yürüme, esneme, ter, uyuklama.
- **İki dil, iki tema.** Türkçe ya da İngilizce (Ayarlar → dil düğmesi, *Dil: Türkçe* ya da *Language: English*); açık ya da koyu tema, Claude masaüstü uygulamasının kendi ayarından okunur.
- **Bilgisayarı yormaz.** Yinelenen bütün işler tek uyarlamalı zamanlayıcıdadır ve kimse bakmazken yavaşlar; sonsuz animasyonlar saniyede ~30 adımla sınırlıdır; resim bir boyut ve öğe bütçesinde kalır; önbelleklerin sabit tavanı vardır; eski geçici dosyalar günde bir kez temizlenir.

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

Batarya planın sahip olduğu her pencereden kalanı gösterir. Kota bandı çalışıyorsa ofis bandın tahminini kullanır, böylece ikisi aynı şeyi söyler; yoksa kendi hesabını yapar. Yorgunluk animasyonları ve yürüyüşü yavaşlatır, ter ya da uyuklama ekler.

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
  ENG -->|"evet"| EC["Motor sıkıştırır, tur ortasında da;<br/>kesikli çizgi motor der"]
  ENG -->|"hayır"| OC["Ofis turlar arasında<br/>bir kez sıkıştırır"]
```

Claude Code'un yerleşik oto-sıkıştırması tur ortasında da çalışabilir; ofis yalnız turlar arasında sıkıştırır. Bu yüzden motor önce gelir: motorun eşiği ofisinkine eşit ya da altındaysa ofis kenara çekilir, su sebilindeki kesikli çizgi motorun eşiğini gösterir (*motor*). Herhangi bir sıkıştırmadan sonra bağlam yeniden ölçülene ve en az 3 dakika geçene kadar yenisi tetiklenmez. Önerilen motor ayarı: `~/.claude/settings.json` içinde `"autoCompactWindow": 400000`; `CLAUDE_AUTOCOMPACT_PCT_OVERRIDE` ortam değişkenini tanımsız bırakın.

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

Tarayıcı ileti metnini hiç çözmez. Bayt ofseti önbelleği tutar; her geçiş yalnız yeni kısmı okur. Hafta, haftalık limitin son yenilenmesinden başlar (bilinmiyorsa İstanbul saatiyle Pazar 10:00). Tarama için Node.js `PATH` üzerinde olmalıdır; yoksa panel Kadran'ın verdiğini gösterir ya da taramanın başarısız olduğunu söyler.

## Resimlerle tur

### Panel, nesneleri ve göstergeleri

![Sekmeler, duvar saati ve takvim, skor tabelası, bant, patron masası, görev panosu, göstergeler ve sayaçlar](docs/img/panel-ve-gostergeler-aciklamali.png)

Göstergelerin ofis nesnesi olduğu eski bir düzen (2.4 öncesi).

1. **Sekmeler:** *Genel* (ofis), *Ekip (6)* (ekip ve sayısı), *Bağlam* (bağlam dökümü) ve katlanan *Ayarlar*. 2.3'ten beri *Maliyet* sekmesi de var.
2. **Tabela:** *MOLA*, süren bir tur yok.
3. **Duvar saati ve takvim:** İstanbul saati, sıfırlanma noktasıyla 5 saatlik pencere yayı ve haftalık yenilenme günü işaretli hafta şeridi.
4. **Skor tabelası:** API fiyatlarıyla *BUGÜN* ve *BU SOHBET*.
5. **Kayan bant:** en yeni olay solda; dosyalar yalnız adıyla görünür (*Dedektif okudu · style.css*).
6. **Patron masası:** *PATRON · Boşta*, patronun modeli ve eforu (*Opus 5.5 · orta*).
7. **Görev panosu:** not kartında istek ve son adım (*düzenledi · notlar.md*).
8. **Su sebili, batarya, öğütücü:** bağlam (*%40*, 398 bin token), tahmin saatiyle 5 saatlik (*5S*) ve haftalık (*H*) pencere, oto-sıkıştırma eşiği (*oto %75*). 2.4'ten beri batarya kalanı gösterir.
9. **Kitaplık, arşiv, sunucu dolabı:** okunan dosyalar (*99 dosya*), dosya yazımları (*27 yazım*), çalıştırılan komutlar (*337*).
10. **Kahve köşesi ve dinlenme:** biten her iş bir bardak (*15 iş bitti*); mesaj bekleyen takım arkadaşları kanepede dinlenir (*Dinlenme*).
11. **Derleme:** ön planda 8 sn'yi geçen ve ofisin adını koyamadığı kabuk komutu dönen çark ve *Derleniyor* olarak görünür.

### Çalışan ekip

![İşte altı Claude alt ajanı: kod yazıyor, derliyor, okuyor](docs/img/calisan-ekip-aciklamali.png)

1. **Kod yazma:** *Yazılımcı 3*'ün yanında klavye ve kod ekranı, *Kod yazıyor*.
2. **Derleme:** *Yazılımcı*'nın yanında *Derleniyor* çarkı.
3. **Skor tabelası:** API fiyatlarıyla bugün ve bu sohbet.
4. **Görev panosu.**
5. **Sayaçlar:** *103 dosya* okundu, *40 yazım*, *354* komut.
6. **Kayan bant:** *Yazılımcı 3 düzenledi · index.php* (yalnız dosya adı, yol asla).
7. **Bağlam, kalan hak ve oto-sıkıştırma** (önceki resimdeki gibi).

Masa unvanları ajan türünden ve görevden gelir: keşif ajanına *Kâşif*, kod yazana *Yazılımcı*, hata ayıklama görevine *Dedektif*, test koşana *Test Mühendisi*; tekrarlananlar numaralanır.

### Efor, sıradaki araç ve ısı işareti

![Yüksek eforda dokuz alt ajan: ısı işaretleri, sıradaki araçlar ve boş bir masa](docs/img/yuksek-efor-ve-sira-aciklamali.png)

1. **Patron plakası ve sayaç:** *ALT AJAN 9 · Claude 9 · Codex 0 · Antigravity 0*; yalnız çalışan masalar sayılır.
2. **Isı işareti** (alev, termometre, ter): efor ayarı değil, ağır yük. Bir iş 30 dakikayı geçince ya da 150 araç çağrısına varınca, ofis yorgunken (yorgunluk 2 ve üstü) ya da hata serisi sırasında çıkar; patronda bağlam %85'i geçince.
3. **Model plakası:** *Sonnet 5.5 · yüksek*, model ve sözcükle efor.
4. **"Sırada" balonu:** model henüz bir araç çağrısı yazıyor; balon, araç çalışmadan önce aracı ve belli olunca dosyayı söyler (*Sırada: Yazma · main.js*).
5. **Sıradaki boş masa:** *Sıradaki*, yeni gelenin oturacağı masa.
6. **Gösterge rafı:** bağlam, haftalık kalan, hız.
7. **Skor tabelası.**
8. **Terazi:** *Karşılaştırıyor*.
9. **Kod sayfası:** *Kod okuyor*.

<p>
  <img src="docs/img/kesit-yuk-ikonu.png" alt="Yakın plan: veri süzen ve dosya arayan masaların üstünde ısı işareti" width="420">
  <img src="docs/img/kesit-sinama-ve-karsilastirma.png" alt="Yakın plan: düşünen test mühendisi ve karşılaştıran kâşif" width="420">
</p>

Yakın planlar: *Veri süzüyor* (huni) ve *Dosya arıyor* (kitaplık) üstünde ısı işareti; düşünen bir *Test Mühendisi* ve terazisiyle karşılaştıran bir *Kâşif*.

### Dış uzman

![İki Claude alt ajanının yanında kendi masasında bir Antigravity koşusu](docs/img/dis-uzman-aciklamali.png)

1. **Antigravity masası:** platform rozetli *Dış Uzman*, model ve efor (*Gemini 4 Hydrogen · çok yüksek*), durum ve masadaki süre (*Düşünüyor · 0dk*). Anten, hattaki dış işçiyi gösterir.
2. **Kayan bant:** *Dış Uzman Gemini 4 Hydrogen · çok yüksek · başladı · Antigravity*.
3. **Patron sayacı:** *ALT AJAN 3 · Claude 2 · Codex 0 · Antigravity 1*.
4. **Görev panosu.**
5. **Gösterge rafı:** bağlam %55, haftalık %66 kalan, bu hızla Salı 14:58'de biter.
6. **Skor tabelası:** *BU SOHBET*, *BUGÜN*'den yüksek olabilir: bir sohbet birkaç güne yayılabilir.
7. **Bir Claude masası:** *Asistan*, *Sonnet 5.5 · orta*, *Derleniyor · 10dk* (bu masada on dakika).
8. **Selam:** yeni gelen otururken selam verir (*Merhaba patron!*); burada kısmen örtülü.

### İş akışı ajanları, hatalar ve boş masalar

![Eski bir ofis: araç hatası bildiren iş akışı ajanları, bir Antigravity masası, boş masalar, komut çalıştıran patron](docs/img/is-akisi-ve-hata-aciklamali.png)

Eski çizim ve etiketlerle erken bir sürüm (1.x).

1. **Araç hatası:** iki iş akışı ajanı *Araç hata verdi, bakıyorum* der.
2. **Antigravity masası:** *Flash #4*, bir Gemini Flash koşusu.
3. **Boş masalar:** *Hazır masa*. 2.4'ten beri yalnız ilk boş masa *Sıradaki* etiketini taşır.
4. **Skor tabelası (eski):** *TUR 9 · AJAN 5/5 · ARAÇ 148 · BUGÜN $18.50*.
5. **Batarya ve öğütücü:** *5S %75*, *H %56*, tahmin saati, *oto %75*.
6. **Komut çalıştıran patron:** balon, çağrının tek satırlık açıklamasını gösterir; komutun kendisini asla.
7. **Sekmeler.**
8. **Sıradaki araç:** *Sırada: Okuma* (bir okuma çalışmak üzere).

![Yakın plan: araç hataları, işini bitiren bir Antigravity koşusu, masasına yürüyen biri, boş masalar](docs/img/kesit-hata-ve-hazir-masa.png)

Aynı sürümden yakın plan: işini bitiren bir koşu (*Gemini · Bitirdi*), başının üstünde adıyla masalar arasında yürüyen bir başkası ve oturabileceği hazır masalar.

## Kurulum

Claude Code 2.1.345 ile denendi.

1. Sayfanın başındaki kurulum satırını Claude Code'da çalıştır.
2. Açık sohbetlerde `/reload-plugins` çalıştır.

Claude masaüstü uygulamasında ve VS Code'da panel, oturum başlarken kendiliğinden açılır. Kapatmak için eklenti seçeneği `otomatikAc`'ı `false` yap. Terminalde paneli `/ofis` ile aç.

İsteğe bağlı:

- Maliyet taraması için `PATH` üzerinde **Node.js**.
- Başka terminal ve uygulamalardaki ajanları görmek ve maliyet verisini paylaşmak için **[Kadran](https://github.com/yigityildiz0/kadran)**.
- Tek oto-sıkıştırma ayarı ve tek tahmin için **[Kota bandı](https://github.com/yigityildiz0/claude-usage-band)** (`kota-bandi`).

## Kullanım

- `/ofis` paneli yeniden açar.
- Sekmeler: **Genel** (ofis), **Ekip** (ağaç olarak ekip: her alt ajan onu işe alanın altında; bir çalışana tıklamak konuşmasını açar), **Bağlam** (bağlam dökümü), **Maliyet**.
- **Ayarlar:** oto-sıkıştırma aç/kapat, eşik −5/+5, şimdi sıkıştır, hareket aç/kapat, resmin altında açıklamalar aç/kapat, boyut −/+ (%70-130), dil ve küçük bir kaynak satırı (dosya sayısı, boyut, son temizlik).
- Yeni sohbette oto-sıkıştırma açık ve %75'tedir. Claude Code'un kendi sıkıştırmasının eşiği bu değere eşit ya da altındaysa önce o çalışır ([Oto-sıkıştırma: kim sıkıştırır?](#oto-sıkıştırma-kim-sıkıştırır)); önerilen motor ayarı `~/.claude/settings.json` içinde `"autoCompactWindow": 400000`'dir.

## Güncelleme ve kaldırma

- `/plugin` menüsünden güncelle ya da `/plugin marketplace update claude-pixel-office`, ardından `/reload-plugins` çalıştır.
- `/plugin uninstall piksel-ofis` ile kaldır. Geride iki veri klasörü kalır: `~/.claude/plugins/data/piksel-ofis/` (maliyet önbelleği ve küçük durum dosyaları) ve ortak `~/.claude/plugins/data/claude-auto-compact/` (kota bandı da kurulu değilse elle sil).

Değişiklikler için [CHANGELOG.md](CHANGELOG.md).

## Sorun giderme

- **Panel kendiliğinden açılmıyor.** Otomatik açılma yalnız Claude masaüstü uygulamasında ve VS Code'da çalışır. Başka yerde `/ofis` çalıştır.
- **`/ofis` bulunamıyor.** Komut oturum başlarken kaydedilir. `/reload-plugins` çalıştır ya da yeni sohbet aç.
- **Ofis kıpırdamıyor.** **Ayarlar**'da **Hareket**'in açık olduğuna bak.
- **Resim kesiliyor ya da kenarda şerit kalıyor.** **Ayarlar**'daki **Boyut −/+**'yı kullan; panelin piksel boyu uygulamanın varsayılan yazı boyundan tahmin edilir.
- **Maliyet paneli boş ya da tarama başarısız diyor.** Node.js kur ve terminalde `node` çalıştığından emin ol. Büyük bir geçmişin ilk taraması birkaç on saniye sürebilir.
- **Dış ajanlar görünmüyor.** Bu sohbetin kabuğundan başlatılan koşular her zaman görünür. Ötekiler için günlükleri (Codex), konuşma dosyaları (Antigravity), süreç taraması (Windows) ya da Kadran gerekir. Açık başka bir sohbetin başlattığı koşu bilerek yalnız o sohbetin ofisinde görünür.
- **Bir masada model yanlış ya da boş.** Yeni model adları genel bir kuralla ayrıştırılır (aile, sürüm, en çok iki ad sözcüğü), ama platformlar değişir. Önce modu güncelle; hâlâ yanlışsa kod asistanından modeli `hooks/model.ts` ve `hooks/logic.ts`'e eklemesini iste.
- **Sıkıştırma iki kez çalışıyor ya da hiç çalışmıyor.** Bu mod ile kota bandından yalnız biri sıkıştırır; ikisi aynı ayarı gösterir. Claude Code'un kendi motoru önce gelir ve tur ortasında da sıkıştırabilir: eşiği modunkine eşit ya da altındaysa mod kenara çekilir, su sebilindeki kesikli çizgi *motor* der. Tek ve net bir ayar için `~/.claude/settings.json` içine `"autoCompactWindow": 400000` yazın, `CLAUDE_AUTOCOMPACT_PCT_OVERRIDE` tanımsız kalsın.

## Gizlilik

- Her şey yerelde çalışır. `plugin.json` hiçbir ağ adresi bildirmez, mod ağa çıkmaz.
- Başlattığı süreçler: `node` (maliyet tarayıcısı ve kendi bayat geçici dosyalarının günlük temizliği); Windows'ta `reg query` (sistemin açık/koyu ayarı, dakikada en çok bir kez), `tasklist` ve `powershell.exe` (Codex/Antigravity koşuları için süreç bakışı ve bu sohbetin ana süreç kimliği). PowerShell yalnız yeni bir Codex ya da Antigravity süreci belirince açılır.
- Kabuk komutlarından yalnız türetilmiş bilgi tutulur: hangi CLI başlatıldı, modeli, eforu, profil adı ve sandbox kipi. Komut metni, istem ve tam yol asla saklanmaz ve gösterilmez; dosyalar yalnız adıyla görünür.
- Varsa okuduğu dosyalar:
  - `~/.claude/projects/**/*.jsonl`: maliyet paneli için yalnız `usage`, `model`, `message.id` ve `timestamp` alanları;
  - `~/.codex/sessions` (ya da `CODEX_HOME`): yalnız yapı (oturum kimliği, alt ajanın ebeveyni ve takma adı, model, efor, tur açık mı, araç çağrısının türü); ileti, istem, komut, yol ya da araç çıktısı asla, `auth.json` asla;
  - `~/.codex/config.toml` ve profil dosyaları: yalnız model ve efor;
  - Antigravity konuşma klasörleri: yalnız dosya adları ve son yazma zamanları;
  - Claude masaüstü uygulamasının `config.json`'u: yalnız tema;
  - Kadran'ın `ajanlar.json` ve `maliyet.json`'u (`KADRAN_DIZINI`, `%LOCALAPPDATA%\Kadran`, sonra eski `CETVEL_DIZINI`, `%LOCALAPPDATA%\Cetvel`): ajan karmaları, kısa adlar, model, efor, durum, etkinlik ve hata türleri, zamanlar, sayaçlar ve maliyet rakamları;
  - kota bandının `kota-tahmin.json`'u: tahmini.
- `~/.claude/plugins/data/` altında yazdığı dosyalar: `piksel-ofis/` (maliyet önbelleği, süreç bakışının sonucu, sohbet başına kendi çağrılarının platformu ve zamanıyla bir sahiplik defteri) ve ortak `claude-auto-compact/` (sohbet başına küçük bir JSON dosyası ve "canlı" işareti).

## Geliştirme

Katkı notları [AGENTS.md](AGENTS.md)'de. Depo kökünde `claude plugin validate .` ve `claude plugin test .` ikisi de geçmelidir (2.5.1'de 202 test). Maliyet tarayıcısının kendi testleri: `node --test scripts/maliyet-tara.test.mjs`.

## İlişkili projeler

- [Kadran](https://github.com/yigityildiz0/kadran) (önceki adı Cetvel / Burette): bütün yapay zekâ limitleri tek kadranda; ajan anlık görüntüsü ve maliyet dosyası bu ofisi besler.
- [Kota bandı](https://github.com/yigityildiz0/claude-usage-band): istem kutusunun üstündeki kullanım bandı; oto-sıkıştırma ayarını ve tahminini paylaşır.
- [Orkestra](https://github.com/yigityildiz0/orkestra): her alt görev için model, efor ve platform seçen Claude Code skill'i; bu ofis işçilerinin nerede oturduğunu gösterir.
- Yazarın diğer projeleri: [github.com/yigityildiz0](https://github.com/yigityildiz0).

## Lisans

[MIT](LICENSE) © Yiğit Yıldız

Bu deponun kodundaki karakterler, simgeler ve proplar bu proje için çizilmiş özgün piksel sanattır. Claude, Codex, Antigravity ve Gemini yalnız platform etiketi olarak anılır; bu proje sahipleriyle bağlantılı değildir ve onlarca onaylanmamıştır.

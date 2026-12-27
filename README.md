<a id="english"></a>

# Pixel Office for Claude Code

<p align="center">
  <img src="assets/logo.svg" width="112" height="112" alt="Claude Pixel Office logo: a crowned orange pixel creature, Clawd, at a cozy desk">
</p>

**A Claude Code mod that shows the work of your chat as one live pixel-art office, seen from above.**

> [!IMPORTANT]
> **This is a mod for Claude Code, not a separate app.** It is a plugin that draws one pane beside your chat. There is no program to open, no window of its own, no server and no account. Its whole purpose is to show what your own chat is doing, so without Claude Code there is nothing to show.

[![Latest release](https://img.shields.io/github/v/release/yigityildiz0/claude-pixel-office)](https://github.com/yigityildiz0/claude-pixel-office/releases/latest)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![Claude Code plugin](https://img.shields.io/badge/Claude%20Code-plugin-D97757)](https://github.com/yigityildiz0/claude-pixel-office)
[![Runs in](https://img.shields.io/badge/runs%20in-desktop%20app%20%7C%20VS%20Code%20%7C%20terminal-555)](#installation)
[![Network: none](https://img.shields.io/badge/network-none-2EA043)](#privacy)
[![Languages: 5](https://img.shields.io/badge/lang-EN%20%7C%20TR%20%7C%20DE%20%7C%20ES%20%7C%20FR-informational)](#tabs-settings-and-languages)

**English** | [Türkçe](#turkce)

<p align="center">
  <a href="https://github.com/yigityildiz0/claude-pixel-office/releases/latest/download/claude-pixel-office.zip"><img src="https://img.shields.io/badge/Download-claude--pixel--office.zip-D97757?style=for-the-badge&logo=github" alt="Download claude-pixel-office.zip (latest release)"></a>
  <a href="https://github.com/yigityildiz0/claude-pixel-office/releases"><img src="https://img.shields.io/badge/Releases-all%20versions-24292F?style=for-the-badge" alt="All releases"></a>
  <a href="CHANGELOG.md"><img src="https://img.shields.io/badge/Changelog-what%20changed-6E40C9?style=for-the-badge" alt="Changelog"></a>
</p>

![Agents walk in through the door and sit down, one leaves, one goes to the front desk to ask for permission](docs/img/office.gif)

<sub>Sample picture. Every picture on this page is drawn by the mod's own code with a made-up team; none is a screenshot of a real chat.</sub>

One look at the pane answers three things: who is doing what, who is stuck, and who is waiting for you.

## Start in three steps

1. **Install.** Open a chat in Claude Code, paste this line where you normally type your message, and press Enter. (It is not a PowerShell or Terminal command.)

   ```
   /plugin install piksel-ofis --marketplace yigityildiz0/claude-pixel-office
   ```

2. **Load it.** In a chat that was already open, type `/reload-plugins` and press Enter. A new chat needs nothing.
3. **Look.** In the desktop app and VS Code the office opens beside the chat by itself. Anywhere else type `/ofis`. No agents running yet? `/ofis demo` fills the room with a pretend team and spends no tokens.

Needs Claude Code 2.1.354 or newer. If a step does not work, see [Installation](#installation) and [FAQ](#faq-and-troubleshooting).

## How it works

```mermaid
flowchart LR
  A["Your chat<br/>and its subagents"] --> D["Who is here,<br/>doing what"]
  B["Codex, Antigravity, Gemini runs<br/>started by this chat"] --> D
  D --> E["The room"]
  D --> F["The list beside it"]
```

## Reading the room

![The office with numbered marks](docs/img/office-annotated.png)

| # | Part | What it tells you |
|:-:|---|---|
| 1 | Window | The time of day; the light in the room follows it. |
| 2 | Plan board | Steps of the plan that are done. |
| 3 | Week chart | Where the week stands, when the allowance runs out at this pace, when it renews. With too few readings it says so. |
| 4 | Wall clock | The time. |
| 5 | Context cooler | How full the context is. It drains while the chat is being compacted. |
| 6 | Allowance shelf | How much allowance is left. |
| 7 | Door | Agents walk in and out here. |
| 8 | Front desk | **Amber:** someone is waiting for **you**: a permission, a question or a plan. |
| 9 | Boss desk | Your main chat, wearing the crown. |
| 10 | A desk | Name, and the file or command in hand. The hat and the things on the desk follow the job. |
| 11 | Red desk | Stuck. The list beside the room says why. |
| 12 | Green desk | Done; they walk out a little later. |
| 13 | Sofa | Idle. |

The window, the clock, the week chart and reset times follow your computer's time zone.

## Characters

![Every character in eight poses](docs/img/characters.png)

Clawd, the orange block creature: Claude. Penguin: Codex. Star: Gemini and Antigravity. Whale: DeepSeek. Stone golem: GLM. Owl: Qwen. Moon: Kimi. Astronaut: Grok. Llama: Llama and local runners. Paper bag: Other, a further outside platform. **Robot: any other model, under its own name.**

The character follows the platform or the model's own identifier, so a new version of a known family needs no update. Clawd is Anthropic's character, drawn here as a fan version; every other drawing is original.

## What the desks say

![Working, thinking, waiting for you, stuck, done, idle](docs/img/states.png)

| State | What you see |
|---|---|
| Working | At the desk, typing or reading. |
| Thinking | A speech bubble with dots. |
| Waiting for you | Amber, at the front desk by the door; their own desk is kept. Amber means nothing else. |
| Stuck | Red desk with a cross. A turning arrow means it is trying again. |
| Done | Green desk with a tick. |
| Idle | On the sofa, with a mug or asleep. |

An agent waiting for its own helper or a background job counts as working. If the whole office is held (allowance used up, sign-in or credit needed) the lamps go out; the wall and the door say when it opens, if known. Outside agents carry on.

### Desks change with the job

![Sixteen kinds of desk](docs/img/task-desks.png)

When the job changes, the new things arrive in a box.

## What every button does

![Three clicks: the developer answers, the whip cracks over the same desk, the context cooler drips](docs/img/play.png)

| Button | What it really does | Reaches Claude? |
|---|---|:-:|
| **Office** / **Meters** | Switches between the room and the figures. | No |
| A click in the room | The person or thing you clicked answers with a move and a line. Click again and it goes further. | No |
| **Take the whip** / **Put the whip back** | Turns your click into a whip crack: people flinch, then hurry or protest; things shake. A rope frame shows that you hold it. **It is a joke: no agent works any faster.** | No |
| **Tell it to hurry** | Sends one line to the chat in your name: *Move faster: skip any unnecessary step.* At most once a minute, and only while something is running. If you have a draft in the message box, the line waits there for you. It never turns on a paid fast mode. | **Yes** |
| A name in the list | Opens the conversation of that Claude agent. | No |
| **Open**, on a call for you | Opens the agent that is waiting for you. | No |
| **Settings** | Folds out motion, language and the count of surprises you have found. | No |
| **Refresh**, under Meters | Counts the context or the cost again. | No |
| **End the demo** | Sends the pretend team home. | No |

Clicking in the room and the whip work in the desktop app only.

- **The room follows the work.** A red test turning green, a finished plan, a release, a new allowance: each has its own short moment. Nothing is celebrated while someone is waiting for you.
- **Surprises.** Small things are hidden in the room. **Settings** shows how many you have found, not what they are.

### See it full without spending a token

`/ofis demo` fills the room with a pretend team for three minutes; `/ofis demo 40` picks the size (1 to 150) and `/ofis demo stop` ends it. It calls no model, touches no figures and steps aside as soon as a real agent starts, someone waits for you or a limit notice appears. The pane says it is a demo the whole time.

## Tabs, settings and languages

- **Office:** the room and the list. Click a Claude agent in the list to open its conversation.
- **Meters:** context broken down, allowance left with a forecast, cost at API list prices.

| Setting | Where | Values | Default |
|---|---|---|---|
| Motion | **Settings** in the pane | on, off | on |
| Language | **Settings** in the pane | English, Turkish, German, Spanish, French | the app's own language |
| Open by itself (`otomatikAc`) | `/plugin`, the mod's options | on, off | on; desktop app and VS Code only |
| Light or dark | nothing to set | follows the app | |

A choice made in the pane holds in every chat on this computer. The pane fits from a narrow column to a full screen; in a terminal it is text only.

![The same room in the light and in the dark look](docs/img/themes.png)

## From zero to a hundred

![The same office with no subagents, two agents and a hundred](docs/img/scale.png)

The room is laid out for the number of people in it. A newcomer takes a free desk; when desks run out, the room grows. In very large crowds the desk labels are left out and the list keeps every name. Checked from 280 to 1100 px wide with 0 to 150 people: everyone has a place, and a frame is drawn in 10 ms or less in the test run.

## Night and a low allowance

![A night room and a room with the weekly allowance nearly gone](docs/img/night-and-limit.png)

At night the lamps light the desks. Under 15 % of allowance left, the room switches to saving light.

<details>
<summary><b>Details: whose agents sit here, forecast, cost, settings</b></summary>

- **Whose agents:** only the ones this chat started. Codex, Antigravity and Gemini CLI runs are found from this chat's shell calls, the tools' own session files, a light process check on Windows and, if installed, [Kadran](https://github.com/yigityildiz0/kadran). A run of another open chat shows only there.
- **Allowance and forecast:** the percentages are the limit figures Claude Code reports; the shelf shows the tighter of the 5-hour and weekly windows. The forecast extends the pace of recent readings (or takes the [usage band](https://github.com/yigityildiz0/claude-usage-band)'s fresh one, so both say the same). It is an estimate.
- **Cost:** this chat, today, this week, this month at API list prices; on a subscription it is an equivalent, not a bill. Today, week and month count all your Claude Code chats; the week starts at the weekly limit's last reset. From Kadran if present, otherwise from the engine or a local log scan that needs Node.js. Prices are in `hooks/fiyat.ts`.
- **Plugin option** (in `/plugin`): `otomatikAc`, on by default, opens the pane when a session starts (desktop app and VS Code).

</details>

## Installation

Needs Claude Code 2.1.354 or newer. In Claude Code:

```
/plugin install piksel-ofis --marketplace yigityildiz0/claude-pixel-office
```

If the one-step line is not recognised:

```
/plugin marketplace add yigityildiz0/claude-pixel-office
/plugin install piksel-ofis@claude-pixel-office
```

Run `/reload-plugins` in chats that are already open. The pane opens by itself in the desktop app and VS Code; `/ofis` opens it anywhere.

<details>
<summary><b>From the zip</b></summary>

1. Download [claude-pixel-office.zip](https://github.com/yigityildiz0/claude-pixel-office/releases/latest/download/claude-pixel-office.zip) (always the latest release).
2. Extract it to a folder you will keep.
3. Add that folder as a marketplace. A relative path must start with `./`.

```
/plugin marketplace add ./claude-pixel-office
/plugin install piksel-ofis@claude-pixel-office
```

</details>

## Update and uninstall

Telling your AI assistant "update it" is enough: the downloaded files include `UPDATE.md`, which says where they came from. By hand: `/plugin marketplace update claude-pixel-office`, then `/reload-plugins`.

To remove it: `/plugin uninstall piksel-ofis`. Its data stays in `~/.claude/plugins/data/piksel-ofis/`; delete that folder if you are done. Changes between versions are in the [CHANGELOG](CHANGELOG.md).

## FAQ and troubleshooting

| Question or problem | Answer |
|---|---|
| Is it an app I can run on its own? | No. It is a Claude Code mod and lives in Claude Code's own pane. You install it with `/plugin` and open it with `/ofis`. |
| Does it spend tokens? | No. It calls no model and adds nothing to the prompt; the one exception is the sentence sent by *Tell it to hurry*. |
| Can I see it without running agents? | Yes: `/ofis demo`. It still needs Claude Code, since the office is a mod inside it. |
| Does it need a graphics card? | No. The room is a small drawing in Claude Code's own pane. |
| Does it compact the chat? | No. Since 4.0 it only shows compaction; the setting lives in Claude Code and the usage band. |
| Two context percentages? | The office divides by the model's window. If Claude Code's compaction window is smaller, Meters names both. |
| Outside Windows? | It runs wherever Claude Code runs; the process check and system theme lookup are Windows only. |
| The pane does not open by itself | It does so only in the desktop app and VS Code. Run `/ofis`; check `otomatikAc`. |
| `/ofis` is not found | Run `/reload-plugins` or start a new chat. |
| Nothing moves | Turn motion on in **Settings**; the system's reduced-motion setting also stops it. |
| The picture is cut off or too small | Make the pane wider; the room fits itself to it. |
| Clicking does nothing | Reactions work in the desktop app only. |
| Cost is empty or the scan failed | Install Node.js so that `node` runs from a terminal. |
| An outside agent is missing | Only runs of this chat are shown. |

## Privacy

Everything stays on your computer. `plugin.json` declares no network hosts and the mod makes no network requests. The picture shows short things only: a file's name, a kind of command, a site's name. The list adds one short line, such as a job title, a search term or the gist of a thought. Full prompts, commands and paths are not shown.

<details>
<summary><b>Processes it starts, files it reads and writes</b></summary>

It starts `node` (cost scan, cleanup of its own stale files) and, on Windows, `reg query` (light or dark), `tasklist` and `powershell.exe` (to find Codex and Antigravity runs and this chat's process).

| Read, when present | What is taken |
|---|---|
| Claude Code session logs (`~/.claude/projects`) | Token usage, model, message id and time, for the cost figures |
| Codex session logs and config | Structure, model and effort; not the messages |
| Antigravity and Gemini conversation folders | File names and times |
| Claude settings and desktop app config | Language and theme |
| Workflow scripts the chat runs | Names for their agents |
| Kadran's and the usage band's files | Outside agents, cost figures, the forecast |

It writes only under `~/.claude/plugins/data/piksel-ofis/` (cost cache and small state files) and keeps your settings in Claude Code's plugin store.

</details>

## For AI assistants

If someone gave you this link: this repository is a **Claude Code plugin (mod)** named `piksel-ofis`, written in TypeScript and loaded by Claude Code. It is not a standalone app, a website, an npm package or an MCP server.

- **Install:** `/plugin install piksel-ofis --marketplace yigityildiz0/claude-pixel-office` inside Claude Code 2.1.354 or newer, then `/reload-plugins`.
- **Use:** `/ofis` opens the pane, `/ofis demo` shows a pretend team, `/ofis demo stop` ends it.
- **Limits:** read-only view of the chat it runs in. It calls no model and makes no network request. The one thing it can send is the *Tell it to hurry* line, and only when the person presses that button.
- **More:** [llms.txt](llms.txt) (purpose, files, settings and defaults, limits), [AGENTS.md](AGENTS.md) (working on the code), [UPDATE.md](UPDATE.md) (updating an installed copy).

## Development

Notes for contributors are in [AGENTS.md](AGENTS.md).

```
claude plugin validate --strict .
claude plugin test .
node --test scripts/maliyet-tara.test.mjs
```

## Related projects

| Project | What it is |
|---|---|
| [claude-usage-band](https://github.com/yigityildiz0/claude-usage-band) | Limits, forecast, context and auto-compaction above the prompt box. |
| [orkestra](https://github.com/yigityildiz0/orkestra) | A skill that picks model, effort and platform for each sub-task; here you watch them work. |
| [kadran](https://github.com/yigityildiz0/kadran) | A tray app for AI limits; the office can read its agent and cost files. |
| [obsidian-mindscape](https://github.com/yigityildiz0/obsidian-mindscape) | Your Obsidian vault as a 3D brain or galaxy. |
| [obsidian-agent-pulse](https://github.com/yigityildiz0/obsidian-agent-pulse) | Which AI agent is reading or writing your vault, live. |
| [yorunge-tema](https://github.com/yigityildiz0/yorunge-tema) | A sun-and-orbits backdrop theme for Claude Code. |

## License

[MIT](LICENSE) © Yiğit Yıldız

The pixel art was made for this project. The Claude character is a fan drawing of Clawd, which belongs to Anthropic; the other characters and the props are original. Claude, Codex, Antigravity, Gemini and the other names are used only as platform and model labels; this project is not affiliated with or endorsed by their owners.

---

<a id="turkce"></a>

# Claude Code için Piksel Ofis

**Sohbetindeki çalışmayı, yukarıdan görülen tek odalı canlı bir piksel ofis olarak gösteren Claude Code modu.**

> [!IMPORTANT]
> **Bu, Claude Code için bir moddur; ayrı bir uygulama değildir.** Sohbetinin yanına tek bir panel çizen bir eklentidir. Açılacak bir programı, kendi penceresi, sunucusu ya da hesabı yoktur. Bütün amacı senin sohbetinin ne yaptığını göstermektir; Claude Code olmadan gösterecek bir şeyi de olmaz.

[English](#english) | **Türkçe**

![Ajanlar kapıdan girip masasına oturuyor, biri çıkıyor, biri izin istemek için danışmaya yürüyor](docs/img/office.gif)

<sub>Örnek görüntü. Bu sayfadaki bütün görselleri modun kendi çizim kodu, uydurma bir ekiple çizdi; hiçbiri gerçek bir sohbetin ekran görüntüsü değildir.</sub>

Panele bir kez bakmak üç soruyu yanıtlar: kim ne yapıyor, takılan var mı, seni bekleyen var mı.

## Üç adımda başla

1. **Kur.** Claude Code'da bir sohbet aç, bu satırı mesaj yazdığın yere yapıştır ve Enter'a bas. (PowerShell ya da Terminal komutu değildir.)

   ```
   /plugin install piksel-ofis --marketplace yigityildiz0/claude-pixel-office
   ```

2. **Yükle.** Zaten açık olan sohbette `/reload-plugins` yazıp Enter'a bas. Yeni sohbette buna gerek yoktur.
3. **Bak.** Masaüstü uygulamasında ve VS Code'da ofis sohbetin yanında kendiliğinden açılır. Başka yerde `/ofis` yaz. Çalışan ajanın yoksa `/ofis demo` odayı uydurma bir ekiple doldurur, token harcamaz.

Claude Code 2.1.354 ya da üstü gerekir. Bir adım yürümezse [Kurulum](#kurulum) ile [sık sorulanlara](#sık-sorulanlar-ve-sorun-giderme) bak.

## Nasıl çalışır

```mermaid
flowchart LR
  A["Sohbetin ve<br/>alt ajanları"] --> D["Kim burada,<br/>ne yapıyor"]
  B["Bu sohbetin başlattığı<br/>Codex, Antigravity, Gemini işleri"] --> D
  D --> E["Oda"]
  D --> F["Yanındaki liste"]
```

## Odayı okumak

![Numaralı işaretlerle ofis](docs/img/office-annotated.tr.png)

| # | Parça | Ne anlatır |
|:-:|---|---|
| 1 | Pencere | Günün saati; odanın ışığı da ona uyar. |
| 2 | Plan tahtası | Planın biten adımları. |
| 3 | Hafta çizelgesi | Haftanın neresindesin, hak bu hızla ne zaman biter, ne zaman yenilenir. Ölçüm azsa bunu söyler. |
| 4 | Duvar saati | Saat. |
| 5 | Sebil | Bağlamın ne kadar dolu olduğu. Sohbet özetlenirken boşalır. |
| 6 | Raf | Kalan hak. |
| 7 | Kapı | Ajanlar buradan girip çıkar. |
| 8 | Danışma | **Kehribar:** biri **seni** bekliyor: izin, soru ya da plan onayı. |
| 9 | Patron masası | Ana sohbetin; taç onda. |
| 10 | Masa | Ad ve elindeki dosya ya da komut. Şapka ile masadaki eşya işe göre değişir. |
| 11 | Kırmızı masa | Takıldı. Nedeni yandaki listede yazar. |
| 12 | Yeşil masa | Bitti; biraz sonra yürüyüp çıkar. |
| 13 | Koltuk | Boşta. |

Pencere, saat, hafta çizelgesi ve yenilenme anları bilgisayarının saat dilimine uyar. Görsellerin bir bölümü İngilizce odayla çekildi; panel Türkçede aynı yazıları Türkçe çizer.

## Karakterler

![Bütün karakterler sekiz duruşta](docs/img/characters.png)

Clawd, turuncu blok yaratık: Claude. Penguen: Codex. Yıldız: Gemini ve Antigravity. Balina: DeepSeek. Taş golem: GLM. Baykuş: Qwen. Ay: Kimi. Astronot: Grok. Lama: Llama ve yerel model çalıştırıcıları. Kese kâğıtlı: Diğer, ayrı bir dış platform. **Robot: tanınmayan her model, kendi adıyla.**

Karakter platforma ya da modelin kendi kimliğine göre seçilir; bilinen bir ailenin yeni sürümü güncelleme istemez. Clawd, Anthropic'in karakteridir ve burada hayran çizimidir; öteki çizimlerin hepsi özgündür.

## Masalar ne söylüyor

![Çalışıyor, düşünüyor, seni bekliyor, takıldı, bitti, boşta](docs/img/states.png)

| Durum | Ne görürsün |
|---|---|
| Çalışıyor | Masasında yazıyor ya da okuyor. |
| Düşünüyor | Noktalı konuşma balonu. |
| Seni bekliyor | Kehribar; kapının yanındaki danışmada, masası ona ayrılmış. Kehribar başka hiçbir anlama gelmez. |
| Takıldı | Çarpılı kırmızı masa. Dönen ok, yeniden denediğini gösterir. |
| Bitti | Onay işaretli yeşil masa. |
| Boşta | Koltukta, elinde fincanla ya da uykuda. |

Kendi yardımcısını ya da arka plandaki işini bekleyen ajan çalışıyor sayılır. Bütün ofis durduysa (hak bitti, giriş ya da kredi gerekiyor) lambalar söner; ne zaman açılacağı biliniyorsa duvarda ve kapıda yazar. Dış ajanlar işini sürdürür.

### Masalar işe göre değişir

![On altı masa türü](docs/img/task-desks.png)

Sırasıyla: kod, okuma, arama, sınama, komut, plan, inceleme, web, tasarım, görsel, video, ses, veri, yazı, mesaj, işe alım. İş değişince yeni eşya koliyle gelir.

## Her düğme ne yapar

![Üç tıklama: yazılımcı yanıt veriyor, aynı masada kırbaç şaklıyor, sebil damlıyor](docs/img/play.png)

| Düğme | Gerçekte ne yapar | Claude'a gider mi? |
|---|---|:-:|
| **Ofis** / **Sayaçlar** | Oda ile sayılar arasında geçer. | Hayır |
| Odada bir yere tıklamak | Tıkladığın kişi ya da eşya bir hareket ve sözle karşılık verir. Yeniden tıklayınca iş büyür. | Hayır |
| **Kırbacı al** / **Kırbacı bırak** | Tıklaman kırbaç olur: kişi irkilir, sonra hızlanır ya da itiraz eder; eşya sarsılır. Odanın çevresindeki ip, kırbacın sende olduğunu gösterir. **Şakadır: hiçbir ajan gerçekte hızlanmaz.** | Hayır |
| **Daha hızlı ol de** | Sohbete senin adına tek cümle yazar: *Daha hızlı ilerle: gereksiz adımı atla.* Dakikada en çok bir kez ve yalnız çalışan bir iş varken. Mesaj kutusunda taslağın varsa cümle orada bekler. Ücretli hız kipini hiçbir zaman açmaz. | **Evet** |
| Listedeki bir ad | O Claude ajanının konuşmasını açar. | Hayır |
| Sana gelen çağrıdaki **Aç** | Seni bekleyen ajanı açar. | Hayır |
| **Ayarlar** | Hareketi, dili ve bulduğun sürprizlerin sayısını gösterir. | Hayır |
| Sayaçlar'daki **Yenile** | Bağlamı ya da maliyeti yeniden sayar. | Hayır |
| **Gösteriyi bitir** | Uydurma ekibi eve yollar. | Hayır |

Odaya tıklamak ve kırbaç yalnız masaüstü uygulamasında çalışır.

- **Oda işi izler.** Kırmızı testin yeşile dönmesi, biten plan, çıkan sürüm, yenilenen hak: her birinin kısa bir anı vardır. Biri seni beklerken kutlama yapılmaz.
- **Sürprizler.** Odada küçük şeyler saklıdır. **Ayarlar** kaçını bulduğunu gösterir, ne olduklarını söylemez.

### Token harcamadan dolu hâlini gör

`/ofis demo` odayı üç dakikalığına uydurma bir ekiple doldurur; `/ofis demo 40` kişi sayısını seçer (1-150), `/ofis demo dur` bitirir. Model çağırmaz, sayaçlara dokunmaz; gerçek bir ajan başlayınca, biri seni bekleyince ya da limit uyarısı çıkınca hemen çekilir. Panel bu süre boyunca bunun gösteri olduğunu yazar.

## Sekmeler, ayarlar ve diller

- **Ofis:** oda ve liste. Listede bir Claude ajanına tıklayınca konuşması açılır.
- **Sayaçlar:** bağlamın dökümü, kalan hak ve tahmini, API liste fiyatıyla maliyet.

| Ayar | Yeri | Değerler | Varsayılan |
|---|---|---|---|
| Hareket | Paneldeki **Ayarlar** | açık, kapalı | açık |
| Dil | Paneldeki **Ayarlar** | Türkçe, İngilizce, Almanca, İspanyolca, Fransızca | uygulamanın dili |
| Kendiliğinden açılma (`otomatikAc`) | `/plugin` içinde, modun ayarları | açık, kapalı | açık; yalnız masaüstü uygulaması ve VS Code |
| Açık ya da koyu görünüm | ayarı yoktur | uygulamayı izler | |

Panelde yaptığın seçim bu bilgisayardaki bütün sohbetlerde geçerlidir. Panel dar sütundan tam ekrana kadar uyum sağlar; terminalde yalnız metindir.

![Aynı oda açık ve koyu görünümde](docs/img/themes.png)

## Sıfırdan yüze

![Aynı ofis: alt ajan yokken, iki ajanla ve yüz ajanla](docs/img/scale.png)

Oda içindeki kişi sayısına göre kurulur. Yeni gelen boş bir masaya oturur; masa kalmazsa oda büyür. Çok kalabalıkta masalardaki yazılar kaldırılır, adların hepsi listede durur. 280-1100 piksel genişlikte 0-150 kişiyle denendi: herkesin yeri var ve bir kare sınama ortamında en çok 10 ms'de çiziliyor.

## Gece ve azalan hak

![Gece odası ve haftalık hakkı bitmek üzere olan oda](docs/img/night-and-limit.png)

Gece masaları lambalar aydınlatır. Kalan hak %15'in altına inince oda tasarruf ışığına geçer.

<details>
<summary><b>Ayrıntılar: kimin ajanları, tahmin, maliyet, ayar</b></summary>

- **Kimin ajanları:** yalnız bu sohbetin başlattıkları. Codex, Antigravity ve Gemini CLI işleri bu sohbetin kabuk çağrılarından, araçların kendi oturum dosyalarından, Windows'ta hafif bir süreç denetiminden ve kuruluysa [Kadran](https://github.com/yigityildiz0/kadran)'dan bulunur. Açık başka bir sohbetin işi yalnız orada görünür.
- **Kalan hak ve tahmin:** yüzdeler Claude Code'un bildirdiği sınır bilgisidir; raf, 5 saatlik ve haftalık pencereden daha dar olanı gösterir. Tahmin, son ölçümlerdeki hızı ileriye uzatır ([kullanım bandı](https://github.com/yigityildiz0/claude-usage-band) çalışıyorsa ikisi aynı şeyi söylesin diye onun güncel tahmini alınır). Kesin değildir.
- **Maliyet:** bu sohbet, bugün, bu hafta, bu ay, API liste fiyatıyla; abonelikte fatura değil karşılıktır. Bugün, hafta ve ay bütün Claude Code sohbetlerini sayar; hafta, haftalık hakkın son yenilenmesinden başlar. Kadran varsa ondan, yoksa motorun tahmininden ya da Node.js isteyen yerel günlük taramasından gelir. Fiyatlar `hooks/fiyat.ts` içindedir.
- **Eklenti ayarı** (`/plugin` içinde): `otomatikAc` varsayılan olarak açıktır; oturum başlarken paneli açar (masaüstü uygulaması ve VS Code).

</details>

## Kurulum

Claude Code 2.1.354 ya da üstü gerekir. Claude Code içinde:

```
/plugin install piksel-ofis --marketplace yigityildiz0/claude-pixel-office
```

Tek adımlık satır tanınmazsa:

```
/plugin marketplace add yigityildiz0/claude-pixel-office
/plugin install piksel-ofis@claude-pixel-office
```

Zaten açık sohbetlerde `/reload-plugins` çalıştır. Panel masaüstü uygulamasında ve VS Code'da kendiliğinden açılır; `/ofis` her yerde açar.

<details>
<summary><b>Zip dosyasından kurulum</b></summary>

1. [claude-pixel-office.zip](https://github.com/yigityildiz0/claude-pixel-office/releases/latest/download/claude-pixel-office.zip) dosyasını indir (hep son sürümdür).
2. Saklayacağın bir klasöre aç.
3. O klasörü pazar yeri olarak ekle. Göreli yol `./` ile başlamalı.

```
/plugin marketplace add ./claude-pixel-office
/plugin install piksel-ofis@claude-pixel-office
```

</details>

## Güncelleme ve kaldırma

Yapay zekâna "güncelle" demen yeter: indirilen dosyanın içinde, nereden geldiğini anlatan `UPDATE.md` var. Elle yapmak istersen `/plugin marketplace update claude-pixel-office`, ardından `/reload-plugins`.

Kaldırmak için `/plugin uninstall piksel-ofis`. Verisi `~/.claude/plugins/data/piksel-ofis/` klasöründe kalır; ofisle işin bittiyse sil. Sürümler arası değişiklikler [CHANGELOG](CHANGELOG.md) dosyasında.

## Sık sorulanlar ve sorun giderme

| Soru ya da sorun | Yanıt |
|---|---|
| Tek başına çalışan bir uygulama mı? | Hayır. Claude Code modudur ve Claude Code'un kendi panelinde yaşar. `/plugin` ile kurulur, `/ofis` ile açılır. |
| Token harcar mı? | Hayır. Model çağırmaz, isteme bir şey eklemez; tek istisna *Daha hızlı ol de* düğmesinin gönderdiği cümledir. |
| Ajan çalıştırmadan görebilir miyim? | Evet: `/ofis demo`. Yine de Claude Code gerekir, çünkü ofis onun içindeki bir moddur. |
| Ekran kartı gerekir mi? | Hayır. Oda, Claude Code'un kendi panelinde küçük bir çizimdir. |
| Sohbeti sıkıştırır mı? | Hayır. 4.0'dan beri yalnız gösterir; ayar Claude Code'da ve kullanım bandındadır. |
| İki ayrı bağlam yüzdesi? | Ofis modelin penceresine böler. Claude Code'un sıkıştırma penceresi daha küçükse Sayaçlar ikisini de yazar. |
| Windows dışında? | Claude Code'un çalıştığı her yerde çalışır; süreç denetimi ve sistem temasına bakış yalnız Windows'tadır. |
| Panel kendiliğinden açılmıyor | Yalnız masaüstü uygulamasında ve VS Code'da açılır. `/ofis` yaz; `otomatikAc` ayarına bak. |
| `/ofis` bulunamıyor | `/reload-plugins` çalıştır ya da yeni sohbet aç. |
| Hiçbir şey oynamıyor | **Ayarlar**'da hareketi aç; sistemin hareket azaltma ayarı da durdurur. |
| Resim kesik ya da küçük | Paneli genişlet; oda kendini ona uydurur. |
| Tıklayınca bir şey olmuyor | Tepkiler yalnız masaüstü uygulamasında çalışır. |
| Maliyet boş ya da tarama çalışmadı | Terminalde `node` çalışacak biçimde Node.js kur. |
| Bir dış ajan görünmüyor | Yalnız bu sohbetin işleri gösterilir. |

## Gizlilik

Her şey bilgisayarında kalır. `plugin.json` hiçbir ağ adresi bildirmez, mod ağa çıkmaz. Resimde yalnız kısa şeyler yazar: dosyanın adı, komutun türü, sitenin adı. Liste tek kısa satır ekler: iş başlığı, aranan söz ya da düşüncenin özü. İstemin, komutun ve yolun tamamı gösterilmez.

<details>
<summary><b>Başlattığı süreçler, okuduğu ve yazdığı dosyalar</b></summary>

`node` (maliyet taraması, kendi eskimiş dosyalarının temizliği) ve Windows'ta `reg query` (açık ya da koyu görünüm), `tasklist`, `powershell.exe` (Codex ile Antigravity işlerini ve bu sohbetin sürecini bulmak için) çalıştırır.

| Varsa okunan | Ne alınır |
|---|---|
| Claude Code oturum günlükleri (`~/.claude/projects`) | Maliyet için token kullanımı, model, ileti kimliği ve zaman |
| Codex oturum günlükleri ve ayarı | Yapı, model ve efor; iletiler alınmaz |
| Antigravity ve Gemini konuşma klasörleri | Dosya adları ve zamanları |
| Claude ayarları ve masaüstü uygulamasının ayar dosyası | Dil ve tema |
| Sohbetin çalıştırdığı Workflow betikleri | Ajanlarının adı |
| Kadran'ın ve kullanım bandının dosyaları | Dış ajanlar, maliyet, tahmin |

Yalnız `~/.claude/plugins/data/piksel-ofis/` altına yazar (maliyet önbelleği ve küçük durum dosyaları); ayarlarını Claude Code'un eklenti deposunda tutar.

</details>

## Yapay zekâ asistanları için

Biri sana bu bağlantıyı verdiyse: bu depo `piksel-ofis` adlı bir **Claude Code eklentisidir (modudur)**; TypeScript ile yazılmıştır ve Claude Code tarafından yüklenir. Ayrı bir uygulama, web sitesi, npm paketi ya da MCP sunucusu değildir.

- **Kurulum:** Claude Code 2.1.354 ya da üstünde `/plugin install piksel-ofis --marketplace yigityildiz0/claude-pixel-office`, ardından `/reload-plugins`.
- **Kullanım:** `/ofis` paneli açar, `/ofis demo` uydurma bir ekip gösterir, `/ofis demo dur` bitirir.
- **Sınırlar:** çalıştığı sohbeti yalnız okur ve gösterir. Model çağırmaz, ağ isteği yapmaz. Gönderebildiği tek şey *Daha hızlı ol de* cümlesidir; onu da yalnız kişi düğmeye basınca yollar.
- **Devamı:** [llms.txt](llms.txt) (amaç, dosyalar, ayarlar ve varsayılanlar, sınırlar), [AGENTS.md](AGENTS.md) (kod üzerinde çalışmak), [UPDATE.md](UPDATE.md) (kurulu kopyayı güncellemek).

## Geliştirme

Katkı notları [AGENTS.md](AGENTS.md) dosyasında.

```
claude plugin validate --strict .
claude plugin test .
node --test scripts/maliyet-tara.test.mjs
```

## Bağlantılı projeler

| Proje | Ne yapar |
|---|---|
| [claude-usage-band](https://github.com/yigityildiz0/claude-usage-band) | İstem kutusunun üstünde haklar, tahmin, bağlam ve oto-sıkıştırma. |
| [orkestra](https://github.com/yigityildiz0/orkestra) | Her alt iş için model, efor ve platform seçen skill; burada da onları çalışırken izlersin. |
| [kadran](https://github.com/yigityildiz0/kadran) | Yapay zekâ haklarını gösteren tepsi uygulaması; ofis ajan ve maliyet dosyalarını okuyabilir. |
| [obsidian-mindscape](https://github.com/yigityildiz0/obsidian-mindscape) | Obsidian kasanı 3B beyin ya da galaksi olarak gezersin. |
| [obsidian-agent-pulse](https://github.com/yigityildiz0/obsidian-agent-pulse) | Kasanı o an hangi yapay zekâ ajanının okuyup yazdığını gösterir. |
| [yorunge-tema](https://github.com/yigityildiz0/yorunge-tema) | Claude Code için güneş ve yörünge halkalarından oluşan arka plan teması. |

## Lisans

[MIT](LICENSE) © Yiğit Yıldız

Piksel çizimler bu proje için yapıldı. Claude karakteri, Anthropic'e ait Clawd'ın hayran çizimidir; öteki karakterler ve eşyalar özgündür. Claude, Codex, Antigravity, Gemini ve öteki adlar yalnız platform ve model etiketi olarak geçer; bu projenin sahipleriyle bağı ya da onayı yoktur.

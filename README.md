# Pixel Office for Claude Code

**A Claude Code mod that turns your session into a live pixel-art office: the main model at the boss's desk, every subagent and outside agent at a desk of its own.**

[![Latest release](https://img.shields.io/github/v/release/yigityildiz0/claude-pixel-office)](https://github.com/yigityildiz0/claude-pixel-office/releases/latest)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![Claude Code plugin](https://img.shields.io/badge/Claude%20Code-plugin-D97757)](https://github.com/yigityildiz0/claude-pixel-office)
[![Runs in](https://img.shields.io/badge/runs%20in-desktop%20app%20%7C%20VS%20Code%20%7C%20terminal-555)](#installation)
[![Network: none](https://img.shields.io/badge/network-none-2EA043)](#privacy)
[![Languages: EN | TR](https://img.shields.io/badge/lang-EN%20%7C%20TR-informational)](#usage)

**English** | [Türkçe](README.tr.md)

<p align="center">
  <a href="https://github.com/yigityildiz0/claude-pixel-office/releases/latest/download/claude-pixel-office.zip"><img src="https://img.shields.io/badge/Download-claude--pixel--office.zip-D97757?style=for-the-badge&logo=github" alt="Download claude-pixel-office.zip (latest release)"></a>
  <a href="https://github.com/yigityildiz0/claude-pixel-office/releases"><img src="https://img.shields.io/badge/Releases-all%20versions-24292F?style=for-the-badge" alt="All releases"></a>
  <a href="CHANGELOG.md"><img src="https://img.shields.io/badge/Changelog-what%20changed-6E40C9?style=for-the-badge" alt="Changelog"></a>
</p>

Install from inside Claude Code:

```
/plugin install piksel-ofis --marketplace yigityildiz0/claude-pixel-office
```

Then run `/reload-plugins` in chats that are already open. Other ways to install (two-step, from the zip) are under [Installation](#installation).

![A busy office: the boss watching 17 subagents, Codex and Claude desks, the gauge rack and the scoreboard](docs/img/ofis-genel-aciklamali.png)

| # | Part | What it shows |
|:-:|---|---|
| 1 | **Sign** | The office name and **MESAİDE** (on duty) while a turn runs, **MOLA** (break) otherwise. The published build reads *Piksel Ofis*. |
| 2 | **LED scoreboard** | **BUGÜN** (today, every Claude Code chat on this computer) and **BU SOHBET** (this chat) are what the tokens would cost at API list prices, not your bill. Below: **AJAN AKTİF** (desks at work / all desks), **TUR** (turns), **OKUMA** (file reads); more counters (writes, commands, web, search, finished jobs) appear when there is room. |
| 3 | **Whiteboard** | Its title is the boss's state (here *DÜŞÜNÜYOR*, thinking); it holds the request note, the current thought and plan progress. Blurred in this picture. |
| 4 | **Boss desk** | The plate says *PATRON · Gözetliyor* (boss · watching: the team is busy and the boss has no tool of its own running, so it holds binoculars). The line under it counts the subagents at work by platform: *ALT AJAN 17 · Claude 10 · Codex 7 · Antigravity 0*. |
| 5 | **Gauge rack** | Water cooler = **BAĞLAM DOLULUĞU** (context fill), battery = **HAFTALIK KALAN** (weekly allowance left), ring = **BU HIZLA BİTER** (at this pace it runs out on the given day and time). |
| 6 | **A Codex desk** | Card *Dış Uzman 2* (outside expert) with the `>_` badge, the model and effort on the plate (*GPT-6.3 Astra · orta*), the activity under it (*Kod okuyor*, reading code) and the current work on the monitor. |
| 7 | **A Claude subagent desk** | *Kâşif 6* (explorer, from the agent type), *Sonnet 5.5 · orta*, *Web'de arıyor* with a magnifier prop. The bubble *Sonuca bakıyorum…* means a tool result has just come back. |
| 8 | **Ticker** | The live event feed, newest on the left. Blurred in this picture. |

<details>
<summary><b>About the screenshots</b> (versions, private art, what is blurred)</summary>

The screenshots come from the author's own build of the office, taken at different versions (some before 2.4), so layouts and labels differ between them and from what you will see. That build draws a different, private character set and its desk badges differ; in the pictures its sign is repainted to read *Piksel Ofis* and the platform badges are redrawn, but the figures themselves are still that private set. The published plugin draws its own original figures (orange for Claude Code, green for Codex, blue for Antigravity) and the badges described below.

Model names in the pictures (GPT-6.3 Astra, Gemini 4 Hydrogen and others) are only examples of what was running at the time, not a list of supported models. Prompt text, personal file names and private names are blurred or covered (dollar amounts stay visible); file names in the captions are generic stand-ins.

</details>

<details>
<summary><b>Turkish labels and their English mode</b></summary>

The interface is Turkish by default; switch it to English under **Ayarlar** (Settings). These are the labels you meet most, with the text the English mode draws.

| Turkish | English mode | Where |
|---|---|---|
| MESAİDE / MOLA | ON DUTY / BREAK | Sign |
| BUGÜN / BU SOHBET | TODAY / THIS CHAT | Scoreboard (API-price equivalent) |
| AJAN AKTİF · OKUMA · YAZIM · KOMUT · ARAMA · BİTEN İŞ | AGENTS ON · READS · WRITES · COMMANDS · SEARCHES · DONE | Scoreboard counters |
| BAĞLAM DOLULUĞU | CONTEXT USED | Water cooler |
| HAFTALIK · KALAN | WEEKLY · LEFT | Battery |
| BU HIZLA BİTER · Yeter · YENİLENİR | RUNS OUT AT THIS PACE · Enough · RESETS | Pace ring |
| PATRON · Gözetliyor | BOSS · Keeping watch | Boss plate |
| ALT AJAN | SUBAGENTS | Boss counter |
| Dış Uzman · Yedek Patron | Outside Expert · Deputy Boss | Desk titles |
| Kâşif · Yazılımcı · Dedektif · Test Mühendisi | Scout · Developer · Detective · Test Engineer | Desk titles |
| Derleniyor · Bitirdi | Compiling · Finished | Desk states |
| Genel · Ekip · Bağlam · Maliyet · Ayarlar | Office · Team · Context · Cost · Settings | Tabs |

</details>

## Contents

- [Who it is for](#who-it-is-for)
- [Features](#features)
- [How it works](#how-it-works)
- [A tour in pictures](#a-tour-in-pictures)
- [Installation](#installation)
- [Usage](#usage)
- [Using it with Orkestra](#using-it-with-orkestra)
- [Update and uninstall](#update-and-uninstall)
- [FAQ](#faq)
- [Troubleshooting](#troubleshooting)
- [Privacy](#privacy)
- [Development](#development)
- [Related projects](#related-projects)
- [License](#license)

## Who it is for

People who run long or parallel Claude Code sessions and want to see at a glance who is busy, who is stuck, who is waiting for them and how much of the plan is left. Each desk shows what its worker is doing right now; the walls show context use, usage left, a pace forecast and what the session would have cost at API prices.

The mod never calls a model and adds nothing to the system prompt, so it spends no tokens.

## Features

| Feature | In short |
|---|---|
| **The office fills the pane** | The layout engine picks one of three arrangements by aspect ratio and team size and sizes desks so the figures stay readable, from 260 px wide up. Zones from top to bottom: wall (sign, clock, scoreboard), gauge rack, boss strip, desk grid, ticker. |
| **One figure per platform** | The platform picks the look, never the model: orange for Claude Code loops (subagents, workflow agents, teammates), green for Codex, blue for Antigravity and the Gemini CLI; the boss is the orange figure with a crown. The model and effort are written on the desk plate. |
| **Platform badges** | `>_` Codex, a blue up-arrow Antigravity, two windows another Claude Code chat, no badge a Claude subagent of this chat. |
| **Labelled gauges** | Every number has its label under it, and the allowance always reads as what is **left**. Plans without a 5-hour window (for example Ultra) show none; a per-model weekly sub-limit gets its own battery cell. |
| **Desks that move** | Newcomers walk in and take the first free desk; when someone leaves, the rest walk forward. Past 24 desks those at work sit first. Nested subagents sit under whoever started them and become a *Yedek Patron* (deputy boss). Orders, messages and reports fly between desks as paper planes. |
| **Activity and error animations** | Recent tools, the task and the worker's state become a prop at the desk (typing, reading code, compiling, comparing, searching the web, git work and more). Rate limits, timeouts, permission waits, lost connections, context overflow, failed builds and tests and quota locks each have their own short animation. Raw error text, commands and full paths are never drawn. |
| **Outside agents** | Codex and Antigravity runs are found from this chat's shell calls, Codex's session logs, Antigravity's conversation files, a light process scan on Windows and, if installed, [Kadran](https://github.com/yigityildiz0/kadran)'s agent snapshot. Each run sits only in the office of the chat that started it (see [ownership](#ownership-whose-desk-is-it)). |
| **Cost panel** | A **Maliyet** (Cost) tab shows this chat, today, this week and this month at API list prices (an equivalent, not what a subscription costs). The week starts where the weekly limit last reset. |
| **Fatigue** | As the allowance runs low the office tires: slower walks, yawns, sweat, naps. |
| **Two languages, two themes** | Turkish or English (**Ayarlar** → *Dil: Türkçe* / *Language: English*); light or dark, read from the Claude desktop app's own setting. |
| **Light on the machine** | One adaptive timer drives every recurring job and slows down when nobody is looking; endless animations are capped at about 30 steps a second; the picture keeps under a size and element budget; caches have fixed ceilings; old temporary files are cleaned once a day. |

## How it works

```mermaid
flowchart LR
  subgraph IN["Inputs"]
    E["Claude Code events<br/>tool calls, agent start/stop,<br/>model stream, hooks"]
    U["Usage and limits<br/>context, 5-hour, weekly"]
    SH["This chat's shell calls<br/>codex, agy, gemini"]
  end
  subgraph OUT["Outside agent sources"]
    K["Kadran snapshot<br/>ajanlar.json"]
    CX["Codex session logs<br/>~/.codex/sessions"]
    AG["Antigravity<br/>conversation files"]
    PS["Process scan<br/>tasklist, then PowerShell"]
  end
  OWN{"Ownership check<br/>sahiplik.ts"}
  ST["Session state<br/>workers, usage, turn,<br/>stats, feed, costs"]
  ACT["Activity, mascot, title<br/>activities.ts, logic.ts"]
  LAY["Layout<br/>grid, desks, routes"]
  DRAW["Drawing<br/>scene.ts, props.ts, gauges.ts"]
  PANE["Pane<br/>one SVG, scaled to fit"]
  E --> ST
  U --> ST
  SH --> ST
  K --> OWN
  CX --> OWN
  AG --> OWN
  PS --> OWN
  OWN -->|"runs of this chat<br/>or of nobody"| ST
  ST --> ACT --> LAY --> DRAW --> PANE
```

Everything the pane draws comes from one session state. Outside agents pass through the ownership check first, so a run started by another open chat never becomes a desk here.

### Ownership: whose desk is it?

```mermaid
sequenceDiagram
  participant A as Chat A office
  participant B as Chat B office
  participant BOOK as Ownership book<br/>sahiplik.CHAT.json
  participant RUN as codex run
  A->>BOOK: records its own shell call, platform and time only
  A->>RUN: starts codex from its shell
  Note over A,B: the run is visible machine-wide, in Kadran, Codex logs and the process list
  B->>RUN: sees the run
  B->>B: host process of the run is not B's Claude process
  B->>BOOK: another chat's call matches the run better than B's own calls
  B-->>RUN: foreign, no desk in B's office
  A->>RUN: same host, or its own call matches
  A-->>RUN: desk in A's office
```

Each office knows the process id of its own Claude Code host and keeps a small book of its own shell calls that start outside runs (platform and time, never the command). A run whose host is another chat's process, or that another chat's call matches strictly better, is skipped. A run nobody's call matches (your own terminal, the Codex app) is shown in every office, as before. Before 2.5.0, Codex or Antigravity agents of another chat could take desks in this chat's office.

### Usage left, pace and fatigue

```mermaid
flowchart TD
  L["Limits from the engine<br/>five_hour, seven_day,<br/>seven_day_MODEL"] --> R["Left per window<br/>100 minus used"]
  R --> BAT["Battery cells<br/>5S KALAN, HAFTALIK KALAN,<br/>a model sub-limit"]
  L --> P{"Usage band forecast<br/>kota-tahmin.json<br/>fresh under 3 min,<br/>same window?"}
  P -->|"yes"| PACE["Band's pace"]
  P -->|"no"| OWNP["Office's own pace<br/>from recent readings"]
  PACE --> RING["Pace ring<br/>Yeter, BU HIZLA BİTER time,<br/>or YENİLENİR"]
  OWNP --> RING
  L --> F["Fatigue level from the higher of<br/>5-hour and weekly use"]
  F --> F0["under 60 %: 0, normal speed"]
  F --> F1["60 to 79 %: 1, speed 0.85"]
  F --> F2["80 to 91 %: 2, speed 0.7, sweat"]
  F --> F3["92 % or more, or the 5-hour window<br/>fills within 30 min: 3, speed 0.5,<br/>idle desks nap"]
```

The battery shows what is left of each window the plan has. When the companion usage band is running, the office takes the band's forecast so both tell the same story; otherwise it computes its own. Fatigue slows animations and walking and adds sweat or naps.

### Auto-compaction: who compacts?

```mermaid
flowchart TD
  M["Context % measured"] --> ON{"Auto-compaction on<br/>and % at or over<br/>the threshold?"}
  ON -->|"no"| NO["Nothing to do"]
  ON -->|"yes"| HOLD{"A turn is running, or just<br/>compacted (wait for a new<br/>measure and 3 min)?"}
  HOLD -->|"yes"| NO
  HOLD -->|"no"| BAND{"Usage band running<br/>for this chat?"}
  BAND -->|"yes"| BC["The band compacts"]
  BAND -->|"no"| ENG{"Engine threshold known and<br/>at or below the office's?"}
  ENG -->|"yes"| EC["The engine compacts, mid-turn too;<br/>the dashed line reads Claude"]
  ENG -->|"no"| OC["The office compacts once,<br/>between turns"]
```

Claude Code's own auto-compaction can run in the middle of a turn; the office only compacts between turns. So the engine goes first: when its threshold is at or below the office's, the office stands aside and the dashed line on the water cooler shows the engine's threshold (*Claude*). If the context passes that threshold by 10 points and the engine still has not compacted, the office takes over between turns. After any compaction nothing triggers again until the context is measured anew and at least 3 minutes have passed.

Recommended engine setting in `~/.claude/settings.json`, with the `CLAUDE_AUTOCOMPACT_PCT_OVERRIDE` environment variable left unset:

```json
{
  "autoCompactWindow": 400000
}
```

### The cost panel

```mermaid
flowchart LR
  T["Every 3 minutes<br/>one scan at a time"] --> KC{"Kadran maliyet.json?"}
  KC -->|"found"| KD["Today and this month<br/>from Kadran"]
  T --> SC["node scripts/maliyet-tara.mjs<br/>child process, incremental,<br/>150 s budget, 768 MB heap"]
  SC --> RD["Reads ~/.claude/projects/**/*.jsonl<br/>only usage, model, message id, time"]
  RD --> DD["De-duplicated by message id,<br/>token totals per model"]
  DD --> PR["hooks/fiyat.ts<br/>API list prices"]
  KD --> CP["Maliyet tab and scoreboard<br/>this chat, today, week, month"]
  PR --> CP
```

The scanner never parses message text. It keeps a byte-offset cache so each pass reads only what is new, and the week starts at the weekly limit's last reset (Sunday 10:00 Istanbul time when that is unknown). Node.js must be on `PATH` for the scan; without it the panel shows what Kadran provides or says the scan failed.

## A tour in pictures

### The pane, its objects and gauges

![The pane with tabs, wall clock and calendar, scoreboard, ticker, boss desk, task board, gauges and counters](docs/img/panel-ve-gostergeler-aciklamali.png)

An older layout (before 2.4), where the gauges were office objects.

| # | Part | What it shows |
|:-:|---|---|
| 1 | **Tabs** | *Genel* (office), *Ekip (6)* (team, with the count), *Bağlam* (context breakdown) and the folding *Ayarlar* (settings). Since 2.3 there is also *Maliyet* (cost). |
| 2 | **Sign** | *MOLA*, no turn is running. |
| 3 | **Wall clock and calendar** | Istanbul time, the 5-hour window as an arc with its reset point, and a week strip with the weekly reset day marked. |
| 4 | **Scoreboard** | *BUGÜN* and *BU SOHBET* at API prices. |
| 5 | **Ticker** | Newest event on the left; files appear by base name only (*Dedektif okudu · style.css*). |
| 6 | **Boss desk** | *PATRON · Boşta* (idle), the boss's model and effort (*Opus 5.5 · orta*). |
| 7 | **Task board** | The request as a note card and the last step (*düzenledi · notlar.md*, edited). |
| 8 | **Water cooler, battery, shredder** | Context (*%40*, 398k tokens), the 5-hour (*5S*) and weekly (*H*) windows with the forecast time, and the auto-compaction threshold (*oto %75*). Since 2.4 the battery reads as what is left. |
| 9 | **Bookshelf, archive, server rack** | Files read (*99 dosya*), file writes (*27 yazım*), commands run (*337*). |
| 10 | **Coffee corner and lounge** | One cup per finished job (*15 iş bitti*); teammates idle while they wait for a message rest on the sofa (*Dinlenme*). |
| 11 | **Compiling** | A shell command in the foreground for more than 8 s that the office could not name shows a turning gear and *Derleniyor*. |

### A working team

![Six Claude subagents at work: typing, compiling, reading](docs/img/calisan-ekip-aciklamali.png)

| # | Part | What it shows |
|:-:|---|---|
| 1 | **Typing** | A keyboard and code screen beside *Yazılımcı 3* (developer), *Kod yazıyor*. |
| 2 | **Compiling** | The gear of *Derleniyor* beside *Yazılımcı*. |
| 3 | **Scoreboard** | Today and this chat at API prices. |
| 4 | **Task board** | The request and the last step. |
| 5 | **Counters** | *103 dosya* read, *40 yazım* written, *354* commands. |
| 6 | **Ticker** | *Yazılımcı 3 düzenledi · index.php* (a base name, never a path). |
| 7 | **Context, allowance and auto-compaction** | As in the previous picture. |

Desk titles come from the agent type and the task: *Kâşif* for an explorer, *Yazılımcı* when it writes code, *Dedektif* for a debugging task, *Test Mühendisi* for a test run; repeats are numbered.

### Effort, the next tool and the heat sign

![Nine subagents on high effort with heat signs, queued tools and a free desk](docs/img/yuksek-efor-ve-sira-aciklamali.png)

| # | Part | What it shows |
|:-:|---|---|
| 1 | **Boss plate and counter** | *ALT AJAN 9 · Claude 9 · Codex 0 · Antigravity 0*; only desks at work are counted. |
| 2 | **Heat sign** (flame, thermometer, sweat) | A heavy load, not the effort setting. It shows when a job has run for more than 30 minutes or made 150 tool calls, when the office is tired (fatigue 2 or more), or during an error streak; on the boss, when context passes 85 %. |
| 3 | **Model plate** | *Sonnet 5.5 · yüksek*, the model and the effort in words. |
| 4 | **"Sırada" bubble** | The model is still writing a tool call; the bubble names the tool and, once it is known, the file (*Sırada: Yazma · main.js*) before the tool runs. |
| 5 | **The next free desk** | *Sıradaki*, the desk the next newcomer will take. |
| 6 | **Gauge rack** | Context, weekly left, pace. |
| 7 | **Scoreboard** | Today and this chat at API prices. |
| 8 | **Scales** | *Karşılaştırıyor*, comparing. |
| 9 | **Code page** | *Kod okuyor*, reading code. |

<p>
  <img src="docs/img/kesit-yuk-ikonu.png" alt="Close-up: heat signs over a desk filtering data and a desk searching files" width="420">
  <img src="docs/img/kesit-sinama-ve-karsilastirma.png" alt="Close-up: a test engineer thinking and an explorer comparing" width="420">
</p>

Close-ups: the heat sign over *Veri süzüyor* (filtering data, a funnel) and *Dosya arıyor* (searching files, a bookshelf); a *Test Mühendisi* thinking and a *Kâşif* comparing with scales.

### An outside expert

![An Antigravity run at its own desk next to two Claude subagents](docs/img/dis-uzman-aciklamali.png)

| # | Part | What it shows |
|:-:|---|---|
| 1 | **Antigravity desk** | *Dış Uzman* (outside expert) with the platform badge, the model and effort (*Gemini 4 Hydrogen · çok yüksek*), the state and minutes at the desk (*Düşünüyor · 0dk*). The antenna marks an outside worker on the line. |
| 2 | **Ticker** | *Dış Uzman Gemini 4 Hydrogen · çok yüksek · başladı · Antigravity* (started). |
| 3 | **Boss counter** | *ALT AJAN 3 · Claude 2 · Codex 0 · Antigravity 1*. |
| 4 | **Task board** | The request and the last step. |
| 5 | **Gauge rack** | Context 55 %, weekly 66 % left, at this pace it runs out Tuesday 14:58. |
| 6 | **Scoreboard** | *BU SOHBET* can be higher than *BUGÜN*: a chat can span several days. |
| 7 | **A Claude desk** | *Asistan*, *Sonnet 5.5 · orta*, *Derleniyor · 10dk* (ten minutes at this desk). |
| 8 | **Greeting** | A newcomer says hello as it sits down (*Merhaba patron!*), partly covered here. |

### Workflow agents, errors and free desks

![An older office: workflow agents reporting a tool error, an Antigravity desk, free desks, the boss running a command](docs/img/is-akisi-ve-hata-aciklamali.png)

An early version (1.x), with older art and labels.

| # | Part | What it shows |
|:-:|---|---|
| 1 | **Tool error** | Two workflow agents say *Araç hata verdi, bakıyorum* (the tool failed, I'm looking). |
| 2 | **Antigravity desk** | *Flash #4*, a Gemini Flash run. |
| 3 | **Free desks** | *Hazır masa* (ready desk). Since 2.4 only the first free desk is labelled, with *Sıradaki*. |
| 4 | **Scoreboard (older)** | *TUR 9 · AJAN 5/5 · ARAÇ 148 · BUGÜN $18.50*. |
| 5 | **Battery and shredder** | *5S %75*, *H %56*, the forecast time, *oto %75*. |
| 6 | **Boss running a command** | The bubble shows the call's one-line description, never the command itself. |
| 7 | **Tabs** | As in the first picture of this tour. |
| 8 | **A queued tool** | *Sırada: Okuma* (a read is about to run). |

![Close-up: tool errors, a finished Antigravity run, one walking to its desk, free desks](docs/img/kesit-hata-ve-hazir-masa.png)

Close-up of the same version: a finished run (*Gemini · Bitirdi*), another walking between desks with its name over its head, and the ready desks it can take.

## Installation

Tested with Claude Code 2.1.345.

### From the marketplace (recommended)

Run in Claude Code:

```
/plugin install piksel-ofis --marketplace yigityildiz0/claude-pixel-office
```

If your version does not recognise the one-step line, add the marketplace first and install from it:

```
/plugin marketplace add yigityildiz0/claude-pixel-office
/plugin install piksel-ofis@claude-pixel-office
```

Then run `/reload-plugins` in chats that are already open.

<details>
<summary><b>From the zip</b> (offline copy of the latest release)</summary>

1. Download [claude-pixel-office.zip](https://github.com/yigityildiz0/claude-pixel-office/releases/latest/download/claude-pixel-office.zip). The link always points to the latest release.
2. Extract it to a folder you will keep. You need the folder that holds `.claude-plugin/marketplace.json`.
3. In Claude Code, add that folder as a local marketplace and install from it. Use its path: an absolute path, or a relative one that starts with `./` (a bare `name/name` is read as a GitHub repository).

```
/plugin marketplace add ./claude-pixel-office
/plugin install piksel-ofis@claude-pixel-office
```

From a shell, `claude plugin marketplace add <folder>` and `claude plugin install piksel-ofis@claude-pixel-office` do the same. To move to a newer release, download the zip again, replace the folder and run `/plugin marketplace update claude-pixel-office`.

</details>

### Opening the pane

In the Claude desktop app and in VS Code the pane opens by itself when a session starts. To turn that off, set the plugin option `otomatikAc` ("open automatically") to `false`. In a terminal, open the pane with `/ofis`.

### Optional companions

| Companion | What it adds |
|---|---|
| **Node.js** on `PATH` | The cost scan for the **Maliyet** tab. |
| **[Kadran](https://github.com/yigityildiz0/kadran)** | Agents from other terminals and apps, and shared cost figures. |
| **[Usage band](https://github.com/yigityildiz0/claude-usage-band)** (`kota-bandi`) | One shared auto-compaction setting and one forecast. |

## Usage

- `/ofis` opens the pane again.
- Auto-compaction is on at 75 % in a new chat. Claude Code's own compaction goes first when its threshold is at or below that (see [Auto-compaction: who compacts?](#auto-compaction-who-compacts)).

| Tab | What it shows |
|---|---|
| **Genel** (Office) | The office itself. |
| **Ekip** (Team) | The team as a tree: each subagent under the one that hired it. Click a worker to open its conversation. |
| **Bağlam** (Context) | A breakdown of the context. |
| **Maliyet** (Cost) | This chat, today, this week and this month at API list prices. |
| **Ayarlar** (Settings) | Folds open the controls below. |

<details>
<summary><b>Settings in detail</b></summary>

| Control | What it does | Default and range |
|---|---|---|
| **Oto-sıkıştırma** (Auto-compact) | Turns the office's auto-compaction on or off; the button shows the threshold. | On, 75 % |
| **−5 / +5** | Moves the threshold (shown only while auto-compaction is on). | 15 to 95 %, steps of 5 |
| **Şimdi sıkıştır** (Compact now) | Compacts this chat at once. | |
| **Hareket** (Motion) | Animations on or off. | On |
| **Açıklamalar** (Legend) | A legend under the picture that explains each object. | Off |
| **Boyut − / +** (Size) | Scales the picture when it is cut off or leaves a strip. | 100 %, 70 to 130 % in steps of 10 |
| **Dil: Türkçe / Language: English** | Switches the interface language; the picture is redrawn at once. | Turkish |
| Resource line | Files and size in the folders the office writes to, and the last cleanup. | |

Plugin option (set in the `/plugin` menu):

| Option | What it does | Default |
|---|---|---|
| `otomatikAc` | Opens the pane by itself when a session starts (desktop app and VS Code). | `true` |

</details>

## Using it with Orkestra

[Orkestra](https://github.com/yigityildiz0/orkestra) is a Claude Code skill that picks the model, effort and platform for each sub-task. Orkestra decides **who does what**; Pixel Office lets you **watch it happen**. Neither needs the other, and the office needs no setting for Orkestra.

```mermaid
flowchart TB
  BOSS["Your Claude Code chat<br/>boss desk"] --> ORK["Orkestra picks model,<br/>effort and platform per sub-task"]
  ORK --> CL["Claude subagents<br/>one desk each, orange"]
  ORK --> CX["codex in the chat's shell<br/>Dış Uzman desk, green"]
  ORK --> AG["agy or gemini in the chat's shell<br/>Dış Uzman desk, blue"]
  CL --> BACK["Results return to the boss"]
  CX --> BACK
  AG --> BACK
  PO["Pixel Office pane"] -.->|"watches, never calls a model"| CL
  PO -.-> CX
  PO -.-> AG
```

- **Claude subagents** come from the engine's own agent list; each desk plate shows the model and effort that was picked.
- **Codex, Antigravity and Gemini CLI runs** that Orkestra starts from this chat's shell are seen from the shell call itself (CLI, model, effort; never the command text) and sit as *Dış Uzman* desks with their platform badge.
- **Ownership:** a run that Orkestra starts in one chat sits only in that chat's office, even with several chats open.
- **Boss counter:** *ALT AJAN n · Claude a · Codex b · Antigravity c* tells you at a glance how the work was spread.

To install Orkestra, see its [installation section](https://github.com/yigityildiz0/orkestra#install).

## Update and uninstall

- Update from the `/plugin` menu, or run `/plugin marketplace update claude-pixel-office` and then `/reload-plugins`.
- See [CHANGELOG.md](CHANGELOG.md) for what changed.

<details>
<summary><b>Uninstall</b> and what stays behind</summary>

```
/plugin uninstall piksel-ofis
```

Two data folders stay behind:

| Folder | What it holds | Delete it? |
|---|---|---|
| `~/.claude/plugins/data/piksel-ofis/` | Cost cache and small state files | Yes, if you are done with the office |
| `~/.claude/plugins/data/claude-auto-compact/` | The auto-compaction setting shared with the usage band | Only if the usage band is not installed either |

</details>

## FAQ

<details>
<summary><b>Does it spend tokens?</b></summary>

No. The mod never calls a model and adds nothing to the system prompt. It only reads events and files and draws a picture.

</details>

<details>
<summary><b>The office says 37 % context, Claude's bar says 62 %. Which one is right?</b></summary>

Both, over different windows. Claude's own bar divides the tokens by its **compaction window** (597K under `auto`; 400K if you set it so). The office divides by the **model's window** (1M). Where the two differ, the office shows both, e.g. *%37* and *Claude'da %62*. To make them equal, choose the model's own window in the app's auto-compaction setting; then only one figure is shown.

</details>

<details>
<summary><b>Are the dollar amounts my bill?</b></summary>

No. **BUGÜN**, **BU SOHBET** and the **Maliyet** tab show what the tokens would cost at API list prices. On a subscription that is an equivalent, not a charge. Prices live in one place, `hooks/fiyat.ts`.

</details>

<details>
<summary><b>Why does BU SOHBET show more than BUGÜN?</b></summary>

A chat can span several days. **BUGÜN** counts only today, across every Claude Code chat on this computer; **BU SOHBET** counts the whole chat.

</details>

<details>
<summary><b>Do I need Kadran, the usage band or Orkestra?</b></summary>

No. Each one adds something (outside agents from other apps and cost figures; a shared auto-compaction setting and forecast; model routing), but the office works on its own.

</details>

<details>
<summary><b>Does the model or the platform decide a worker's figure?</b></summary>

The platform. Orange for Claude Code, green for Codex, blue for Antigravity and the Gemini CLI. The model and effort are written on the desk plate.

</details>

<details>
<summary><b>Does it work outside Windows?</b></summary>

The office runs wherever Claude Code runs. The process scan for Codex and Antigravity runs and the system theme lookup use Windows tools (`tasklist`, `powershell.exe`, `reg query`); elsewhere outside runs are still found from this chat's shell calls, Codex's session logs, Antigravity's conversation files and Kadran.

</details>

## Troubleshooting

<details>
<summary><b>The pane does not open by itself.</b></summary>

Automatic opening works only in the Claude desktop app and VS Code. Elsewhere, run `/ofis`. Also check that the plugin option `otomatikAc` is not `false`.

</details>

<details>
<summary><b><code>/ofis</code> is not found.</b></summary>

The command is registered when a session starts. Run `/reload-plugins` or start a new chat.

</details>

<details>
<summary><b>The office stands still.</b></summary>

Open **Ayarlar** and check that **Hareket** (motion) is on.

</details>

<details>
<summary><b>The picture is cut off or leaves a strip.</b></summary>

Use **Boyut −/+** in **Ayarlar**. The pane's pixel size is estimated from the app's default type size.

</details>

<details>
<summary><b>The cost panel is empty or says the scan failed.</b></summary>

Install Node.js and make sure `node` runs from a terminal. The first scan of a large history can take a few tens of seconds.

</details>

<details>
<summary><b>Outside agents are missing.</b></summary>

Runs started from this chat's shell are always seen. Others need their logs (Codex), conversation files (Antigravity), the process scan (Windows) or Kadran. A run started by another open chat shows only in that chat's office, by design.

</details>

<details>
<summary><b>A desk shows a model wrong or blank.</b></summary>

New model names are parsed by a general rule (family, version, up to two name words), but platforms change. Update the mod first; if it is still wrong, ask your coding assistant to add the model to `hooks/model.ts` and `hooks/logic.ts`.

</details>

<details>
<summary><b>Compaction runs twice or never.</b></summary>

Only one of this mod and the usage band compacts; both show the same setting. Claude Code's own engine goes first and can compact mid-turn: when its threshold is at or below the mod's, the mod stands aside and the dashed line on the water cooler reads *Claude*. For one clear setting, put `"autoCompactWindow": 400000` in `~/.claude/settings.json` and leave `CLAUDE_AUTOCOMPACT_PCT_OVERRIDE` unset.

</details>

## Privacy

Everything runs locally. `plugin.json` declares no network hosts and the mod makes no network requests. Command text, prompts and full paths are never stored or shown; files appear by base name.

<details>
<summary><b>Processes it starts</b></summary>

- `node`: the cost scanner and the daily cleanup of its own stale temporary files.
- On Windows: `reg query` (the system light/dark setting, at most once a minute), `tasklist` and `powershell.exe` (the process look for Codex/Antigravity runs and this chat's host process id). PowerShell starts only when a new Codex or Antigravity process appears.

From shell commands it keeps only derived facts: which CLI was started, its model, effort, profile name and sandbox mode.

</details>

<details>
<summary><b>Files it reads</b> (when they exist)</summary>

| File | What is read |
|---|---|
| `~/.claude/projects/**/*.jsonl` | Only the `usage`, `model`, `message.id` and `timestamp` fields, for the cost panel |
| `~/.codex/sessions` (or `CODEX_HOME`) | Only structure: session id, parent and nickname of a subagent, model, effort, whether a turn is open, the kind of tool call. Never messages, prompts, commands, paths or tool output, never `auth.json` |
| `~/.codex/config.toml` and profile files | Model and effort only |
| Antigravity conversation folders | File names and last-write times only |
| The Claude desktop app's `config.json` | Theme only |
| Kadran's `ajanlar.json` and `maliyet.json` (`KADRAN_DIZINI`, `%LOCALAPPDATA%\Kadran`, then the older `CETVEL_DIZINI`, `%LOCALAPPDATA%\Cetvel`) | Agent hashes, short names, model, effort, state, activity and error kinds, times, counters and cost figures |
| The usage band's `kota-tahmin.json` | Its forecast |

</details>

<details>
<summary><b>Files it writes</b></summary>

All under `~/.claude/plugins/data/`:

- `piksel-ofis/`: cost cache, the process-look result, one ownership book per chat with platform and time of its own calls.
- `claude-auto-compact/` (shared with the usage band): one small JSON file per chat and an "alive" marker.

</details>

## Development

Notes for contributors are in [AGENTS.md](AGENTS.md). From the repository root:

```
claude plugin validate .
claude plugin test .
node --test scripts/maliyet-tara.test.mjs
```

All must pass before a change is done (2.5.3: 216 plugin tests, 8 scanner tests).

## Related projects

| Project | What it is |
|---|---|
| [Kadran](https://github.com/yigityildiz0/kadran) | Every AI limit on one dial (formerly Cetvel / Burette); its agent snapshot and cost file feed this office. |
| [Usage band](https://github.com/yigityildiz0/claude-usage-band) | The usage band above the prompt box; it shares the auto-compaction setting and its forecast. |
| [Orkestra](https://github.com/yigityildiz0/orkestra) | A Claude Code skill that picks the model, effort and platform for each sub-task; this office shows where its workers sit. |

More from the author: [github.com/yigityildiz0](https://github.com/yigityildiz0).

## License

[MIT](LICENSE) © Yiğit Yıldız

The characters, icons and props in this repository's code are original pixel art made for this project. Claude, Codex, Antigravity and Gemini are named only as platform labels; this project is not affiliated with or endorsed by their owners.

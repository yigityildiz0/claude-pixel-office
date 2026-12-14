<a id="english"></a>

# Pixel Office for Claude Code

**A Claude Code mod that turns your session into a live pixel-art office: the main model at the boss's desk, every subagent and outside agent at a desk of its own.**

[![Latest release](https://img.shields.io/github/v/release/yigityildiz0/claude-pixel-office)](https://github.com/yigityildiz0/claude-pixel-office/releases/latest)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![Claude Code plugin](https://img.shields.io/badge/Claude%20Code-plugin-D97757)](https://github.com/yigityildiz0/claude-pixel-office)
[![Runs in](https://img.shields.io/badge/runs%20in-desktop%20app%20%7C%20VS%20Code%20%7C%20terminal-555)](#installation)
[![Network: none](https://img.shields.io/badge/network-none-2EA043)](#privacy)
[![Languages: EN | TR](https://img.shields.io/badge/lang-EN%20%7C%20TR-informational)](#usage)

**English** | [Türkçe](#turkce)

<p align="center">
  <a href="https://github.com/yigityildiz0/claude-pixel-office/releases/latest/download/claude-pixel-office.zip"><img src="https://img.shields.io/badge/Download-claude--pixel--office.zip-D97757?style=for-the-badge&logo=github" alt="Download claude-pixel-office.zip (latest release)"></a>
  <a href="https://github.com/yigityildiz0/claude-pixel-office/releases"><img src="https://img.shields.io/badge/Releases-all%20versions-24292F?style=for-the-badge" alt="All releases"></a>
  <a href="CHANGELOG.md"><img src="https://img.shields.io/badge/Changelog-what%20changed-6E40C9?style=for-the-badge" alt="Changelog"></a>
</p>

Pixel Office is a Claude Code plugin that turns your chat into a live pixel-art office.
Claude sits at the boss’s desk. Each helper gets its own desk, including outside helpers started by this chat.
As they work, the desks show what they’re doing and the office gauges show how much usage you have left.

```mermaid
flowchart LR
  A["Claude Code<br/>chat activity"] --> D["Update the office"]
  B["Outside helpers"] --> C["Keep only helpers<br/>started by this chat"]
  C --> D
  U["Remaining usage"] --> D
  D --> E["Live view of desks,<br/>activity and gauges"]
```

<p align="center">
  <a href="#installation"><img src="https://img.shields.io/badge/Installation-D97757?style=for-the-badge" alt="Installation"></a>
  <a href="#how-it-works"><img src="https://img.shields.io/badge/How%20it%20works-24292F?style=for-the-badge" alt="How it works"></a>
  <a href="#a-tour-in-pictures"><img src="https://img.shields.io/badge/Picture%20tour-6E40C9?style=for-the-badge" alt="Picture tour"></a>
  <a href="#faq"><img src="https://img.shields.io/badge/FAQ-555555?style=for-the-badge" alt="FAQ"></a>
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

---

<a id="turkce"></a>

# Claude Code için Piksel Ofis

**Claude Code oturumunu canlı bir piksel ofise çeviren mod: ana model patron masasında, her alt ajan ve dış ajan kendi masasında.**

[![Son sürüm](https://img.shields.io/github/v/release/yigityildiz0/claude-pixel-office?label=s%C3%BCr%C3%BCm)](https://github.com/yigityildiz0/claude-pixel-office/releases/latest)
[![Lisans: MIT](https://img.shields.io/badge/lisans-MIT-blue)](LICENSE)
[![Claude Code eklentisi](https://img.shields.io/badge/Claude%20Code-eklentisi-D97757)](https://github.com/yigityildiz0/claude-pixel-office)
[![Çalıştığı yer](https://img.shields.io/badge/%C3%A7al%C4%B1%C5%9Ft%C4%B1%C4%9F%C4%B1%20yer-masa%C3%BCst%C3%BC%20uygulamas%C4%B1%20%7C%20VS%20Code%20%7C%20terminal-555)](#kurulum)
[![Ağ: yok](https://img.shields.io/badge/a%C4%9F-yok-2EA043)](#gizlilik)
[![Dil: EN | TR](https://img.shields.io/badge/dil-EN%20%7C%20TR-informational)](#kullanım)

[English](#english) | **Türkçe**

<p align="center">
  <a href="https://github.com/yigityildiz0/claude-pixel-office/releases/latest/download/claude-pixel-office.zip"><img src="https://img.shields.io/badge/%C4%B0ndir-claude--pixel--office.zip-D97757?style=for-the-badge&logo=github" alt="claude-pixel-office.zip dosyasını indir (son sürüm)"></a>
  <a href="https://github.com/yigityildiz0/claude-pixel-office/releases"><img src="https://img.shields.io/badge/S%C3%BCr%C3%BCmler-t%C3%BCm%20s%C3%BCr%C3%BCmler-24292F?style=for-the-badge" alt="Bütün sürümler"></a>
  <a href="CHANGELOG.md"><img src="https://img.shields.io/badge/De%C4%9Fi%C5%9Fiklik%20g%C3%BCnl%C3%BC%C4%9F%C3%BC-yenilikler-6E40C9?style=for-the-badge" alt="Değişiklik günlüğü"></a>
</p>

Piksel Ofis, Claude Code'daki sohbetinizi canlı bir piksel ofisine dönüştüren eklenti.
Claude patron masasına oturur. Bu sohbetin başlattığı dış yardımcılar da dahil, her yardımcının ayrı masası var.
Masalardan kimin ne yaptığını, göstergelerden ne kadar kullanım hakkınız kaldığını görebilirsiniz.

```mermaid
flowchart LR
  A["Claude Code'daki<br/>sohbet etkinliği"] --> D["Ofis güncellenir"]
  B["Dış yardımcılar"] --> C["Yalnız bu sohbetin<br/>başlattıkları seçilir"]
  C --> D
  U["Kalan kullanım hakkı"] --> D
  D --> E["Masalar, yapılan işler<br/>ve göstergeler canlı görünür"]
```

<p align="center">
  <a href="#kurulum"><img src="https://img.shields.io/badge/Kurulum-D97757?style=for-the-badge" alt="Kurulum"></a>
  <a href="#nasıl-çalışır"><img src="https://img.shields.io/badge/Nas%C4%B1l%20%C3%A7al%C4%B1%C5%9F%C4%B1r-24292F?style=for-the-badge" alt="Nasıl çalışır"></a>
  <a href="#resimlerle-tur"><img src="https://img.shields.io/badge/Resimlerle%20tur-6E40C9?style=for-the-badge" alt="Resimlerle tur"></a>
  <a href="#sss"><img src="https://img.shields.io/badge/S%C4%B1k%20sorulanlar-555555?style=for-the-badge" alt="Sık sorulanlar"></a>
</p>

Claude Code içinde kur:

```
/plugin install piksel-ofis --marketplace yigityildiz0/claude-pixel-office
```

Ardından açık sohbetlerde `/reload-plugins` çalıştır. Öteki kurulum yolları (iki adımlı, zip'ten) [Kurulum](#kurulum) bölümünde.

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

Orkestra'yı kurmak için [kurulum bölümüne](https://github.com/yigityildiz0/orkestra/blob/HEAD/#turkce#kurulum) bak.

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

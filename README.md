# Pixel Office for Claude Code

English | [Türkçe](README.tr.md)

Pixel Office (`piksel-ofis`) is a Claude Code mod that turns your session into a live pixel-art office in a side pane. The main model works at the boss's desk, every subagent gets a desk of its own, and outside agents (Codex, Antigravity, the Gemini CLI) sit with them. Each desk shows what its worker is doing right now, and the walls show context use, usage left, a pace forecast and what the session would have cost at API prices.

It is for people who run long or parallel Claude Code sessions and want to see at a glance who is busy, who is stuck, who is waiting for them and how much of the plan is left. The mod never calls a model and adds nothing to the system prompt, so it spends no tokens.

```
/plugin install piksel-ofis --marketplace yigityildiz0/claude-pixel-office
```

![A busy office: the boss watching 17 subagents, Codex and Claude desks, the gauge rack and the scoreboard](docs/img/ofis-genel-aciklamali.png)

1. **Sign:** the office name and **MESAİDE** (on duty) while a turn runs, **MOLA** (break) otherwise. The published build reads *Piksel Ofis*.
2. **LED scoreboard:** **BUGÜN** (today, every Claude Code chat on this computer) and **BU SOHBET** (this chat) are what the tokens would cost at API list prices, not your bill. Below: **AJAN AKTİF** (desks at work / all desks), **TUR** (turns), **OKUMA** (file reads); more counters (writes, commands, web, search, finished jobs) appear when there is room.
3. **Whiteboard:** its title is the boss's state (here *DÜŞÜNÜYOR*, thinking); it holds the request note, the current thought and plan progress. Blurred in this picture.
4. **Boss desk:** the plate says *PATRON · Gözetliyor* (boss · watching: the team is busy and the boss has no tool of its own running, so it holds binoculars). The line under it counts the subagents at work by platform: *ALT AJAN 17 · Claude 10 · Codex 7 · Antigravity 0*.
5. **Gauge rack:** water cooler = **BAĞLAM DOLULUĞU** (context fill), battery = **HAFTALIK KALAN** (weekly allowance left), ring = **BU HIZLA BİTER** (at this pace it runs out on the given day and time).
6. **A Codex desk:** card *Dış Uzman 2* (outside expert) with the `>_` badge, the model and effort on the plate (*GPT-6.3 Astra · orta*), the activity under it (*Kod okuyor*, reading code) and the current work on the monitor.
7. **A Claude subagent desk:** *Kâşif 6* (explorer, from the agent type), *Sonnet 5.5 · orta*, *Web'de arıyor* with a magnifier prop. The bubble *Sonuca bakıyorum…* means a tool result has just come back.
8. **Ticker:** the live event feed, newest on the left. Blurred in this picture.

> **About the screenshots.** They come from the author's own build of the office, taken at different versions (some before 2.4), so layouts and labels differ between them and from what you will see. That build draws a different, private character set and its desk badges differ; in the pictures its sign is repainted to read *Piksel Ofis* and the platform badges are redrawn, but the figures themselves are still that private set. The published plugin draws its own original figures (orange for Claude Code, green for Codex, blue for Antigravity) and the badges described below. Model names in the pictures (GPT-6.3 Astra, Gemini 4 Hydrogen and others) are only examples of what was running at the time, not a list of supported models. Prompt text, personal file names and private names are blurred or covered in the pictures (dollar amounts stay visible); file names in the captions below are generic stand-ins.

## Contents

- [Features](#features)
- [How it works](#how-it-works)
- [A tour in pictures](#a-tour-in-pictures)
- [Installation](#installation)
- [Usage](#usage)
- [Update and uninstall](#update-and-uninstall)
- [Troubleshooting](#troubleshooting)
- [Privacy](#privacy)
- [Development](#development)
- [Related projects](#related-projects)
- [License](#license)

## Features

- **The office fills the pane.** The layout engine picks one of three arrangements by aspect ratio and team size and sizes desks so the figures stay readable, from 260 px wide up. Zones from top to bottom: wall (sign, clock, scoreboard), gauge rack, boss strip, desk grid, ticker.
- **One figure per platform.** The platform picks the look, never the model: orange for Claude Code loops (subagents, workflow agents, teammates), green for Codex, blue for Antigravity and the Gemini CLI; the boss is the orange figure with a crown. The model and effort are written on the desk plate. A desk card badge names the platform: `>_` Codex, a blue up-arrow Antigravity, two windows another Claude Code chat, no badge a Claude subagent of this chat.
- **Labelled gauges.** Every number has its label under it, and the allowance always reads as what is **left**. Plans without a 5-hour window (for example Ultra) show none; a per-model weekly sub-limit gets its own battery cell.
- **Desks that move.** Newcomers walk in and take the first free desk; when someone leaves, the rest walk forward. Past 24 desks those at work sit first. Nested subagents sit under whoever started them and become a *Yedek Patron* (deputy boss). Orders, messages and reports fly between desks as paper planes.
- **Activity and error animations.** Recent tools, the task and the worker's state become a prop at the desk (typing, reading code, compiling, comparing, searching the web, git work and more). Rate limits, timeouts, permission waits, lost connections, context overflow, failed builds and tests and quota locks each have their own short animation. Raw error text, commands and full paths are never drawn.
- **Outside agents.** Codex and Antigravity runs are found from this chat's shell calls, from Codex's session logs, from Antigravity's conversation files, from a light process scan on Windows and, if installed, from [Kadran](https://github.com/yigityildiz0/kadran)'s agent snapshot. Each run sits in the office of the chat that started it only (see [ownership](#ownership-whose-desk-is-it)).
- **Cost panel.** A **Maliyet** tab shows this chat, today, this week and this month at API list prices (an equivalent, not what a subscription costs). The week starts where the weekly limit last reset.
- **Fatigue.** As the allowance runs low the office tires: slower walks, yawns, sweat, naps.
- **Two languages, two themes.** Turkish or English (Ayarlar → the language button, *Dil: Türkçe* or *Language: English*); light or dark, read from the Claude desktop app's own setting.
- **Light on the machine.** One adaptive timer drives every recurring job and slows down when nobody is looking; endless animations are capped at about 30 steps a second; the picture keeps under a size and element budget; caches have fixed ceilings; old temporary files are cleaned once a day.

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
  ENG -->|"yes"| EC["The engine compacts, mid-turn too;<br/>the dashed line reads motor"]
  ENG -->|"no"| OC["The office compacts once,<br/>between turns"]
```

Claude Code's own auto-compaction can run in the middle of a turn; the office only compacts between turns. So the engine goes first: when its threshold is at or below the office's, the office stands aside and the dashed line on the water cooler shows the engine's threshold (*motor*). After any compaction nothing triggers again until the context is measured anew and at least 3 minutes have passed. Recommended engine setting: `"autoCompactWindow": 400000` in `~/.claude/settings.json`; leave the `CLAUDE_AUTOCOMPACT_PCT_OVERRIDE` environment variable unset.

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

1. **Tabs:** *Genel* (office), *Ekip (6)* (team, with the count), *Bağlam* (context breakdown) and the folding *Ayarlar* (settings). Since 2.3 there is also *Maliyet* (cost).
2. **Sign:** *MOLA*, no turn is running.
3. **Wall clock and calendar:** Istanbul time, the 5-hour window as an arc with its reset point, and a week strip with the weekly reset day marked.
4. **Scoreboard:** *BUGÜN* and *BU SOHBET* at API prices.
5. **Ticker:** newest event on the left; files appear by base name only (*Dedektif okudu · style.css*).
6. **Boss desk:** *PATRON · Boşta* (idle), the boss's model and effort (*Opus 5.5 · orta*).
7. **Task board:** the request as a note card and the last step (*düzenledi · notlar.md*, edited).
8. **Water cooler, battery, shredder:** context (*%40*, 398k tokens), the 5-hour (*5S*) and weekly (*H*) windows with the forecast time, and the auto-compaction threshold (*oto %75*). Since 2.4 the battery reads as what is left.
9. **Bookshelf, archive, server rack:** files read (*99 dosya*), file writes (*27 yazım*), commands run (*337*).
10. **Coffee corner and lounge:** one cup per finished job (*15 iş bitti*); teammates idle while they wait for a message rest on the sofa (*Dinlenme*).
11. **Compiling:** a shell command in the foreground for more than 8 s that the office could not name shows a turning gear and *Derleniyor*.

### A working team

![Six Claude subagents at work: typing, compiling, reading](docs/img/calisan-ekip-aciklamali.png)

1. **Typing:** a keyboard and code screen beside *Yazılımcı 3* (developer), *Kod yazıyor*.
2. **Compiling:** the gear of *Derleniyor* beside *Yazılımcı*.
3. **Scoreboard:** today and this chat at API prices.
4. **Task board.**
5. **Counters:** *103 dosya* read, *40 yazım* written, *354* commands.
6. **Ticker:** *Yazılımcı 3 düzenledi · index.php* (a base name, never a path).
7. **Context, allowance and auto-compaction** (as in the previous picture).

Desk titles come from the agent type and the task: *Kâşif* for an explorer, *Yazılımcı* when it writes code, *Dedektif* for a debugging task, *Test Mühendisi* for a test run; repeats are numbered.

### Effort, the next tool and the heat sign

![Nine subagents on high effort with heat signs, queued tools and a free desk](docs/img/yuksek-efor-ve-sira-aciklamali.png)

1. **Boss plate and counter:** *ALT AJAN 9 · Claude 9 · Codex 0 · Antigravity 0*; only desks at work are counted.
2. **Heat sign** (flame, thermometer, sweat): a heavy load, not the effort setting. It shows when a job has run for more than 30 minutes or made 150 tool calls, when the office is tired (fatigue 2 or more), or during an error streak; on the boss, when context passes 85 %.
3. **Model plate:** *Sonnet 5.5 · yüksek*, the model and the effort in words.
4. **"Sırada" bubble:** the model is still writing a tool call; the bubble names the tool and, once it is known, the file (*Sırada: Yazma · main.js*) before the tool runs.
5. **The next free desk:** *Sıradaki*, the desk the next newcomer will take.
6. **Gauge rack:** context, weekly left, pace.
7. **Scoreboard.**
8. **Scales:** *Karşılaştırıyor*, comparing.
9. **Code page:** *Kod okuyor*, reading code.

<p>
  <img src="docs/img/kesit-yuk-ikonu.png" alt="Close-up: heat signs over a desk filtering data and a desk searching files" width="420">
  <img src="docs/img/kesit-sinama-ve-karsilastirma.png" alt="Close-up: a test engineer thinking and an explorer comparing" width="420">
</p>

Close-ups: the heat sign over *Veri süzüyor* (filtering data, a funnel) and *Dosya arıyor* (searching files, a bookshelf); a *Test Mühendisi* thinking and a *Kâşif* comparing with scales.

### An outside expert

![An Antigravity run at its own desk next to two Claude subagents](docs/img/dis-uzman-aciklamali.png)

1. **Antigravity desk:** *Dış Uzman* (outside expert) with the platform badge, the model and effort (*Gemini 4 Hydrogen · çok yüksek*), the state and minutes at the desk (*Düşünüyor · 0dk*). The antenna marks an outside worker on the line.
2. **Ticker:** *Dış Uzman Gemini 4 Hydrogen · çok yüksek · başladı · Antigravity* (started).
3. **Boss counter:** *ALT AJAN 3 · Claude 2 · Codex 0 · Antigravity 1*.
4. **Task board.**
5. **Gauge rack:** context 55 %, weekly 66 % left, at this pace it runs out Tuesday 14:58.
6. **Scoreboard:** *BU SOHBET* can be higher than *BUGÜN*: a chat can span several days.
7. **A Claude desk:** *Asistan*, *Sonnet 5.5 · orta*, *Derleniyor · 10dk* (ten minutes at this desk).
8. **Greeting:** a newcomer says hello as it sits down (*Merhaba patron!*), partly covered here.

### Workflow agents, errors and free desks

![An older office: workflow agents reporting a tool error, an Antigravity desk, free desks, the boss running a command](docs/img/is-akisi-ve-hata-aciklamali.png)

An early version (1.x), with older art and labels.

1. **Tool error:** two workflow agents say *Araç hata verdi, bakıyorum* (the tool failed, I'm looking).
2. **Antigravity desk:** *Flash #4*, a Gemini Flash run.
3. **Free desks:** *Hazır masa* (ready desk). Since 2.4 only the first free desk is labelled, with *Sıradaki*.
4. **Scoreboard (older):** *TUR 9 · AJAN 5/5 · ARAÇ 148 · BUGÜN $18.50*.
5. **Battery and shredder:** *5S %75*, *H %56*, the forecast time, *oto %75*.
6. **Boss running a command:** the bubble shows the call's one-line description, never the command itself.
7. **Tabs.**
8. **A queued tool:** *Sırada: Okuma* (a read is about to run).

![Close-up: tool errors, a finished Antigravity run, one walking to its desk, free desks](docs/img/kesit-hata-ve-hazir-masa.png)

Close-up of the same version: a finished run (*Gemini · Bitirdi*), another walking between desks with its name over its head, and the ready desks it can take.

## Installation

Tested with Claude Code 2.1.345.

1. Run the install line at the top of this page in Claude Code.
2. Run `/reload-plugins` in chats that are already open.

In the Claude desktop app and in VS Code the pane opens by itself when a session starts. To turn that off, set the plugin option `otomatikAc` ("open automatically") to `false`. In a terminal, open the pane with `/ofis`.

Optional:

- **Node.js** on `PATH`, for the cost scan.
- **[Kadran](https://github.com/yigityildiz0/kadran)**, to see agents from other terminals and apps and to share its cost figures.
- **[Usage band](https://github.com/yigityildiz0/claude-usage-band)** (`kota-bandi`), to share one auto-compaction setting and one forecast.

## Usage

- `/ofis` opens the pane again.
- Tabs: **Genel** (the office), **Ekip** (the team as a tree: each subagent under the one that hired it; click a worker to open its conversation), **Bağlam** (context breakdown), **Maliyet** (cost).
- **Ayarlar** (settings): auto-compaction on/off, threshold −5/+5, compact now, motion on/off, legend under the picture on/off, size −/+ (70 to 130 %), language, and a small resource line (files, size, last cleanup).
- Auto-compaction is on at 75 % in a new chat. Claude Code's own compaction goes first when its threshold is at or below that (see [Auto-compaction: who compacts?](#auto-compaction-who-compacts)); the recommended engine setting is `"autoCompactWindow": 400000` in `~/.claude/settings.json`.

## Update and uninstall

- Update from the `/plugin` menu, or run `/plugin marketplace update claude-pixel-office` and then `/reload-plugins`.
- Uninstall with `/plugin uninstall piksel-ofis`. Two data folders stay behind: `~/.claude/plugins/data/piksel-ofis/` (cost cache and small state files) and the shared `~/.claude/plugins/data/claude-auto-compact/` (delete it only if the usage band is not installed either).

See [CHANGELOG.md](CHANGELOG.md) for what changed.

## Troubleshooting

- **The pane does not open by itself.** Automatic opening works only in the Claude desktop app and VS Code. Elsewhere, run `/ofis`.
- **`/ofis` is not found.** The command is registered when a session starts. Run `/reload-plugins` or start a new chat.
- **The office stands still.** Open **Ayarlar** and check that **Hareket** (motion) is on.
- **The picture is cut off or leaves a strip.** Use **Boyut −/+** in **Ayarlar**; the pane's pixel size is estimated from the app's default type size.
- **The cost panel is empty or says the scan failed.** Install Node.js and make sure `node` runs from a terminal. The first scan of a large history can take a few tens of seconds.
- **Outside agents are missing.** Runs started from this chat's shell are always seen. Others need their logs (Codex), conversation files (Antigravity), the process scan (Windows) or Kadran. A run started by another open chat shows only in that chat's office, by design.
- **A desk shows a model wrong or blank.** New model names are parsed by a general rule (family, version, up to two name words), but platforms change. Update the mod first; if it is still wrong, ask your coding assistant to add the model to `hooks/model.ts` and `hooks/logic.ts`.
- **Compaction runs twice or never.** Only one of this mod and the usage band compacts; both show the same setting. Claude Code's own engine goes first and can compact mid-turn: when its threshold is at or below the mod's, the mod stands aside and the dashed line on the water cooler reads *motor*. For one clear setting, put `"autoCompactWindow": 400000` in `~/.claude/settings.json` and leave `CLAUDE_AUTOCOMPACT_PCT_OVERRIDE` unset.

## Privacy

- Everything runs locally. `plugin.json` declares no network hosts and the mod makes no network requests.
- Processes it starts: `node` (the cost scanner and the daily cleanup of its own stale temporary files), and on Windows `reg query` (the system light/dark setting, at most once a minute), `tasklist` and `powershell.exe` (the process look for Codex/Antigravity runs and this chat's host process id). PowerShell starts only when a new Codex or Antigravity process appears.
- From shell commands it keeps only derived facts: which CLI was started, its model, effort, profile name and sandbox mode. Command text, prompts and full paths are never stored or shown; files appear by base name.
- Files it reads when they exist:
  - `~/.claude/projects/**/*.jsonl`: only the `usage`, `model`, `message.id` and `timestamp` fields, for the cost panel;
  - `~/.codex/sessions` (or `CODEX_HOME`): only structure (session id, parent and nickname of a subagent, model, effort, whether a turn is open, the kind of tool call); never messages, prompts, commands, paths or tool output, never `auth.json`;
  - `~/.codex/config.toml` and profile files: model and effort only;
  - Antigravity conversation folders: file names and last-write times only;
  - the Claude desktop app's `config.json`: theme only;
  - Kadran's `ajanlar.json` and `maliyet.json` (`KADRAN_DIZINI`, `%LOCALAPPDATA%\Kadran`, then the older `CETVEL_DIZINI`, `%LOCALAPPDATA%\Cetvel`): agent hashes, short names, model, effort, state, activity and error kinds, times, counters and cost figures;
  - the usage band's `kota-tahmin.json`: its forecast.
- Files it writes, under `~/.claude/plugins/data/`: `piksel-ofis/` (cost cache, the process-look result, one ownership book per chat with platform and time of its own calls) and the shared `claude-auto-compact/` (one small JSON file per chat and an "alive" marker).

## Development

Notes for contributors are in [AGENTS.md](AGENTS.md). From the repository root, `claude plugin validate .` and `claude plugin test .` must both pass (202 tests in 2.5.1). The cost scanner has its own tests: `node --test scripts/maliyet-tara.test.mjs`.

## Related projects

- [Kadran](https://github.com/yigityildiz0/kadran) (formerly Cetvel / Burette): every AI limit on one dial; its agent snapshot and cost file feed this office.
- [Usage band](https://github.com/yigityildiz0/claude-usage-band): the usage band above the prompt box; it shares the auto-compaction setting and its forecast.
- [Orkestra](https://github.com/yigityildiz0/orkestra): a Claude Code skill that picks the model, effort and platform for each sub-task; this office shows where its workers sit.
- More from the author: [github.com/yigityildiz0](https://github.com/yigityildiz0).

## License

[MIT](LICENSE) © Yiğit Yıldız

The characters, icons and props in this repository's code are original pixel art made for this project. Claude, Codex, Antigravity and Gemini are named only as platform labels; this project is not affiliated with or endorsed by their owners.

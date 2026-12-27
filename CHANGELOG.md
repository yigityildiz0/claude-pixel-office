# Changelog

All notable changes to Pixel Office (`piksel-ofis`). Versions between 1.2.0 and 2.5.0 were not published separately; their notes are kept here in order.

## 4.2.2 (2026-12-27)

### Fixed
- On Windows the office started helper processes too often. On a busy computer each one held the chat, and every button in it, for seconds. In our test with six chats that no longer happened.

### Changed
- **Claude's character is now Clawd**, plainly drawn, in place of the fox.
- Light or dark is asked once in 10 minutes for all chats, so after a change of the Windows theme the office follows within 10 minutes.
- The longer a look at the process list takes, the more seldom it is taken. A Codex or agy run the chat starts itself is still looked for at once.

## 4.2.0 (2026-12-27)

### Added
- Warmer faces, with a different look for working, thinking, waiting, stuck, done and idle.
- The whip cracks on things too, the room shows you are holding it, and the boss has new lines.
- Curtains, a hanging plant, a calmer floor and softer shadows.

### Changed
- On the week chart "Now" stays beside its pin, and the real time is written under the clock.
- Balloons leave faces and wall labels clear wherever there is room.
- The cost scan runs only while Meters is open, and chats share its result. A closed pane polls far less often.

### Fixed
- Settings, the surprise count and the weekly readings now last: a damaged store file is repaired at start.
- The list of weekly readings no longer freezes when full; it covers the whole week.
- "No word from the subagent" goes away once the agent has stopped.
- The demo no longer says "Nobody is working right now"; `/ofis demo 0` shows the help.

### Removed
- The picture size setting (- / +) and the "Resource use" line.

### Known limits
- Checked in the test run and by looking at rendered pictures, not by eye in the live pane. The repair of a damaged store was tested, not yet seen on a real one.

## 4.1.1 (2026-12-22)

### Fixed
- The demo no longer hides a real notice: when your allowance runs out or you are signed out, it ends and the card shows. While such a notice is up, `/ofis demo` says why it will not start.

## 4.1.0 (2026-12-22)

### Added
- **`/ofis demo [0-150]`** fills the room with a pretend team for three minutes, so you can see the office without running an agent. `/ofis demo stop` ends it. No model call, no figures touched; it steps aside when a real agent starts.
- **Objects answer in their own way** when clicked, and clicking again takes it further. Every character has its own words and its own move.
- **Moments from the work:** a red test turning green, a finished plan, a release, a new allowance, a compacted context, a crowded room. None while someone is waiting for you.
- **A quiet room is not a still one:** more small events when nobody works.
- **Surprises are counted.** Settings shows how many you have found, not what they are.

### Changed
- The plugin and command descriptions say plainly that this is a mod inside Claude Code, not a separate app.

### Fixed
- The empty front desk no longer says it is waiting for your approval.
- In crowded rooms, clicking the head of some people did nothing.
- Two objects of the same kind, one above the other, could answer for each other.

### Known limits
- Checked with 0 to 150 people in the test run and by looking at rendered pictures, not by eye in the live pane.
- In a narrow pane the wall has no room for the clock.

## 4.0.1 (2026-12-22)

The office is drawn again from the ground up. Versions between 2.5.3 and 4.0.1 were not published.

### Changed
- **One room, seen from above.** Every agent has a desk in the same room, from none to more than a hundred. Newcomers walk in through the door; when desks run out the room grows.
- **New characters.** A fox for Claude, a penguin for Codex, a star for Gemini and Antigravity, plus DeepSeek, GLM, Qwen, Kimi, Grok, Llama and a paper bag for other platforms. An unknown model is a robot under its own name.
- **States you can read from across the room.** Waiting for you stands in amber at the front desk, stuck is a red desk, done is a green one, idle is on the sofa.
- **Desks follow the job:** code, reading, search, tests, commands, design, video, hiring and more.
- **The wall holds the figures:** window (day and night), plan board, week chart with the run-out forecast, clock, context water cooler, allowance shelf.
- **Two tabs, Office and Meters.** Meters holds the context breakdown, the allowance left and the cost.
- **Five languages:** English, Turkish, German, Spanish, French. Language, motion and size are kept for every chat.
- **Times follow your computer's time zone,** daylight saving included. They were fixed to UTC+3 before.
- **Requires Claude Code 2.1.354 or newer.**

### Added
- Click people and objects for a reaction, and *Take the whip* (desktop app).
- *Tell it to hurry*: sends one short sentence to the chat.

### Removed
- **Auto-compaction.** The office only shows compaction; its setting, the *Compact now* button and the takeover are gone. Use Claude Code's own setting or the usage band.
- The old building: the sign, the LED scoreboard, the whiteboard with the current thought, the gauge rack with its ring, the event ticker.
- The Team tree, the separate Context and Cost tabs, the legend switch and the fatigue slow-down.

## 2.5.3 (2026-12-13)

### Fixed
- **Two bars, two percentages.** Claude's own context bar divides by its compaction window (597K under `auto`, 400K if set so), the office by the model's window (1M): the same chat read 37 % in one and 62 % in the other. Where the two windows differ, the office now names both: *Claude'da %62* beside its own %37, in the water cooler's tip, the text line, the screen-reader text and the Context tab. Where they are equal, nothing is added. Its own figure and the compaction thresholds are unchanged.
- 216 tests pass; not yet tried live in the desktop app.

## 2.5.2 (2026-12-13)

### Fixed
- **Other chats' agents.** A Codex or agy subagent started by another chat no longer sits down at an orphan desk in this office.
- **Takeover.** If the context passes the engine's threshold by 10 points and the engine still has not compacted, the office compacts between turns and says so in a toast.
- **Real engine threshold.** `CLAUDE_AUTOCOMPACT_PCT_OVERRIDE` is taken into account and the threshold is ignored when auto-compact is off.
- **Compaction state.** A precompute is no longer taken for a real compaction; the boss can no longer be stuck in "compacting" after a failed one; the compaction loop runs long enough for real compactions (up to 150 s).
- **Context gauge.** The percentage updates during a turn and is cleared after a compaction; the Context tab no longer stays on "calculating"; `/clear` resets it.
- **Label.** The dashed line and the toolbar read *Claude* instead of *motor*.
- 211 tests pass; not yet tried live in the desktop app.

## 2.5.1 (2026-12-13)

### Fixed
- **Engine first.** Claude Code's own auto-compaction can run in the middle of a turn, the office only between turns. When the engine's threshold is at or below the office's, the office no longer races it and stands aside; the dashed line on the water cooler then shows the engine's threshold (*motor*). With no known engine threshold the old behaviour stays.
- **Locks and timeouts.** A compaction that a hook vetoed, that failed or that was cut short by a new turn no longer blocks the next attempt. After any compaction (the engine's, `/compact`, the usage band's) the office waits until the context is measured again and at least 3 minutes have passed, so it never summarises a summary. The percentage right after a compaction is no longer kept from before it.
- **Shared setting.** A newer setting is never overwritten by an older shared file; if the shared file cannot be written, a toast says the setting only holds in this pane. The chat id is read again after `/clear`.
- **Context scale.** The context and its threshold are drawn on the model's own window, as the top bar reads it.

### Changed
- README (EN/TR): new "Auto-compaction: who compacts?" diagram and the recommended engine setting, `"autoCompactWindow": 400000` in `~/.claude/settings.json`, with `CLAUDE_AUTOCOMPACT_PCT_OVERRIDE` left unset; generic file names in the captions; a note on what is blurred in the pictures.
- A `.gitignore` for `.claude-plugin/types/` and `node_modules/`.

## 2.5.0 (2026-12-13)

### Fixed
- **Outside agents of another chat no longer sit in this chat's office.** With several chats open, a Codex or Antigravity run started by one chat showed as a desk in every chat's office. Each office now knows its own Claude Code host process and keeps an ownership book of its own shell calls (platform and time only, `sahiplik.<chat>.json`); a run hosted by another chat, or matched better by another chat's call, is skipped. Runs nobody started from a chat (your own terminal, the Codex app) still show everywhere (`hooks/sahiplik.ts`, `tests/sahiplik.test.tsx`).
- **Light theme.** The theme is read from the desktop app's real config file (`%APPDATA%\Claude`, else the packaged app's `%LOCALAPPDATA%\Claude-Data\<id>\config.json`); when the app follows the system, Windows' own setting is read with `reg query` at most once a minute. Before, the office was always drawn dark.

### Changed
- **One forecast with the usage band.** When `kota-bandi` runs, the office uses its shared forecast (`kota-tahmin.json`) for the same window; a forecast older than 3 minutes or for another window is ignored.
- **Cheaper process look.** Two name-filtered `tasklist` calls run first; PowerShell starts only when a new Codex or Antigravity process appears, and an unchanged set of processes reuses the last result.
- **Weekly cost** starts at the weekly limit's own reset instead of a fixed Sunday 10:00.
- **Team tab** is a tree: each subagent sits indented under the one that hired it.
- `plugin.json` declares `network.hosts: []`: the office makes no network requests.

## 2.4.2

### Changed
- **Resource guard.** Once a day the office's own folder and the shared auto-compact folder drop stale temporary (`.tmp`, older than 1 hour) and lock (`.kilit`, older than 15 minutes) files; the cost cache and process-look result are kept. The cost scan runs with a time budget (150 s, resumed on the next pass), a 768 MB heap ceiling and a 250 000-message cap, and does not rewrite an unchanged cache.
- **One adaptive timer** drives every recurring job: once a second while the office is in use, slower when idle; a second `session.start` (for example `/clear`) no longer doubles the timers.
- Endless animations are capped at about 30 steps a second; the picture keeps under 128 KB and 2 400 elements; a pane not drawn for 2 minutes is treated as hidden and redrawn less often.
- In-memory maps and sets are capped. A small "Kaynak kullanımı" (resource use) line in the settings shows files, size and the last cleanup (`hooks/kaynak.ts`, `tests/kaynak.test.tsx`, `tests/v242.test.tsx`).

## 2.4.0

### Changed
- **Redesign in zones:** wall (sign, clock, scoreboard), gauge rack (a cabinet in a wide pane, a band in the middle, one row under 380 px), boss strip, desk grid, ticker.
- **Labelled gauges:** every number has its label under it (BAĞLAM DOLULUĞU, HAFTALIK KALAN, BU HIZLA BİTER, BUGÜN, BU SOHBET, AJAN AKTİF, TUR, OKUMA, YAZIM, KOMUT, WEB, ARAMA, BİTEN İŞ). The allowance reads as what is **left** everywhere. Plans without a 5-hour window (Ultra) show none; a per-model weekly counter only fills its own battery cell.
- **Desk badges:** `>_` Codex, an up-arrow Antigravity, two windows another Claude Code chat. Model names are shortened on narrow cards.
- Animations: screen light at work, an amber ring on a desk waiting for you, idle breathing, a shake and red "!" on errors, amber/red marks on the boss as the allowance runs low, walkers drawn in depth order.
- Settings: size −/+ (70 to 130 %) and a legend under the picture. The smallest pane is 260 px wide.

## 2.3.0

### Fixed
- **Agent count.** Kadran's snapshot also lists every other Claude Code chat's loops on the computer; the office seated them and showed dozens of desks for one or two real helpers. Now only Codex and Antigravity agents sit from Kadran; this chat's Claude agents come from the engine's own list. A finished agent says *Bitirdi* for 7 s and walks out after 6 s.

### Added
- **Codex session logs.** Codex runs that Kadran does not see (the desktop app, `codex exec`) sit from `~/.codex/sessions` (or `CODEX_HOME`). Only structure is read: session id, subagent parent and nickname, model, effort, whether a turn is open, the kind of tool call. Logs over 3.5 MB are not read; their desk takes the model and effort from Codex's config. A run Kadran also lists is one desk (`hooks/codex.ts`).
- **New model names** are parsed by a general rule (family, version, up to two name words) instead of a fixed list (`hooks/model.ts`).
- **Boss counter** on the boss desk: *ALT AJAN n · Claude a · Codex b · Antigravity c*, desks at work only.
- **Cost tab** (*Maliyet*): what this chat, today, this week and this month would cost at API list prices; input, output, 5-minute and 1-hour cache writes and cache reads priced apart. Prices live in one place, `hooks/fiyat.ts`. Token totals come from `scripts/maliyet-tara.mjs` (Node.js), which reads only the `usage`, `model`, `message.id` and `timestamp` fields of `~/.claude/projects/**/*.jsonl`, de-duplicates by message id and scans incrementally. Kadran's `maliyet.json` is used for today and the month when it is fresh.
- **Language:** Ayarlar → *Dil: Türkçe / Language: English*; the toolbar, tabs, cost panel, team list and the labels, states and bubbles in the picture are translated (`hooks/dil.ts`, `hooks/dil-sozluk.ts`).

### Changed
- **Kadran first:** the snapshot folder is looked up in `KADRAN_DIZINI`, `%LOCALAPPDATA%\Kadran`, then the older `CETVEL_DIZINI`, `%LOCALAPPDATA%\Cetvel`. Kadran was formerly named Cetvel (Burette in English).
- An agent needs an event within the last 3 minutes to take a desk for the first time (was 10).

### Public build
- The author's private orchestration platform and its mascot are not part of the published plugin; Codex runs on an open model (GLM, DeepSeek and others) show as Codex.

## 1.2.0

First public release: the pane-filling office, three original platform figures, moving desks, nested subagents, activity and error animations, auto-compaction shared with the usage band, and the optional Burette (now Kadran) bridge.

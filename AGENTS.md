# AGENTS.md

Notes for agents and people contributing to Pixel Office (`piksel-ofis`), a Claude Code mod.

## Layout

| Path | What it holds |
|---|---|
| `.claude-plugin/plugin.json` | Mod manifest (name, version, `network.hosts: []`, options) |
| `.claude-plugin/marketplace.json` | Marketplace entry for `/plugin install` |
| `hooks/hooks.json` | Lists the hooks module (`register.tsx`) |
| `hooks/register.tsx` | Event wiring, state atoms, timers, outside-agent polling, the cost panel, the pane and its UI |
| `hooks/logic.ts` | Pure helpers: tool reading, titles, mascots, efforts, outside CLI parsing, forecast, fatigue |
| `hooks/model.ts` | General model id parser (family, version, name words, effort suffixes) |
| `hooks/layout.ts` | Layout engine: zones, grid, desks, routes |
| `hooks/scene.ts` | Draws the office SVG and keeps it under the size and element budget |
| `hooks/props.ts` | Office objects, desk cards, platform badges, scoreboard, ticker |
| `hooks/gauges.ts` | The gauge rack: context, allowance left, pace ring, each with its label |
| `hooks/kota.ts` | Limit windows read off the response (5-hour, weekly, per-model, spend) |
| `hooks/hud.ts` | Scales the scene to the pane's pixels, frame-rate cap |
| `hooks/events.ts` | Short scenes between desks: paper planes, calls, deliveries, walks |
| `hooks/activities.ts` | Picks an activity or error animation for each worker |
| `hooks/activity-data.ts` | Activity table, prop strips (PNG/SVG), keyframes, keyword triggers |
| `hooks/char-data.ts` | The three original characters, drawn in code as pixel grids |
| `hooks/pixel-png.ts` | Tiny paletted PNG encoder used by `char-data.ts` |
| `hooks/characters.ts` | Draws characters from their strips, size budget fallbacks |
| `hooks/sprites.ts`, `hooks/sprite-data.ts` | Small animated icons |
| `hooks/cetvel.ts` | Reader for Kadran's agent snapshot (`ajanlar.json`; Kadran was formerly Cetvel/Burette) |
| `hooks/codex.ts` | Reader for Codex session logs (structure only) |
| `hooks/surec.ts` | Outside runs seen as processes (`tasklist`, then PowerShell) |
| `hooks/sahiplik.ts` | Ownership: which chat's office an outside run belongs to |
| `hooks/maliyet.ts`, `hooks/fiyat.ts`, `hooks/gunluk.ts` | Cost panel: windows, API list prices (one table), the day's cost across chats |
| `hooks/dil.ts`, `hooks/dil-sozluk.ts` | Turkish/English text tables and language choice |
| `hooks/kaynak.ts` | Resource guard: rotation, caps, adaptive timer |
| `hooks/shared.ts` | Auto-compaction setting and forecast file shared with the usage band mod |
| `scripts/maliyet-tara.mjs` | Incremental token scanner for the cost panel (run as a child `node` process) |
| `types/index.d.ts` | State types |
| `tests/*.test.tsx`, `tests/zaman.ts` | Test suites and the shared test timeout |
| `scripts/maliyet-tara.test.mjs` | Tests for the scanner (`node --test`) |
| `docs/img/` | Screenshots used by the READMEs |

## Test

From the repository root:

```
claude plugin validate .
claude plugin test .
node --test scripts/maliyet-tara.test.mjs
```

All must pass before a change is done (2.5.1: 202 plugin tests, 8 scanner tests). Do not delete tests; when behaviour changes on purpose, update the assertions so they keep their meaning.

## Rules

- `hooks/shared.ts` and `hooks/kaynak.ts` must stay byte-identical with the copies in the usage band mod. Do not edit them here alone.
- Interface text is Turkish first; every fixed string shown in the picture or the panels needs its English entry in `hooks/dil.ts` or `hooks/dil-sozluk.ts`. Comments and docs may be English or Turkish.
- Art must be original. Do not add another product's mascot, logo or look-alike (for example a starburst, a cloud mark or a four-pointed star). Brand names may appear only as platform labels. Screenshots in `docs/img/` come from the author's own build and are not a source for art.
- Characters are drawn in code (`hooks/char-data.ts`). Keep the 24 x 24 frame, the foot anchor and the state names (`idle`, `walk`, `wave`, `work`, `think`, `read`, `wait`, `done`, `fail`, `run`): activity anchors in `activity-data.ts` depend on them.
- Character kinds are `turuncu` (Claude Code), `yesil` (Codex) and `mavi` (Antigravity, Gemini CLI). A new kind needs an `ao` offset in every `ACTS` entry.
- The platform picks the figure and the badge, never the model.
- Keep the drawing under the surface's size and element limits; `scene.ts` and `hud.ts` budget the SVG and tests check it.
- Privacy: never store or draw raw commands, prompts, error text or full paths. Keep only derived facts such as the CLI name, model id, effort and a file's base name. Codex logs: structure fields only. Claude logs: `usage`, `model`, `message.id`, `timestamp` only.
- No network requests (`network.hosts` stays empty). Child processes are limited to `node` (cost scanner, cleanup) and, on Windows, `reg query`, `tasklist` and `powershell.exe` (theme, process look, host process id); keep them rare and time-limited through the adaptive timer.
- Outside runs must pass the ownership check (`sahiplik.ts`) before they take a desk.

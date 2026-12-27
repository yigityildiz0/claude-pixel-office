# AGENTS.md

Notes for agents and people contributing to Pixel Office (`piksel-ofis`), a Claude Code mod.

## Layout

| Path | What it holds |
|---|---|
| `.claude-plugin/plugin.json` | Mod manifest (name, version, `network.hosts: []`, options) |
| `.claude-plugin/marketplace.json` | Marketplace entry for `/plugin install` |
| `hooks/hooks.json`, `hooks/register.tsx` | Entry: names the hooks module and wires it |
| `hooks/algilama.ts` | Detection: events, state updates, timers, outside-agent polling, the cost scan, `/ofis` |
| `hooks/durum.ts`, `hooks/cizim.ts`, `hooks/hud.ts` | State atoms, the last frame, the picture at the pane's size |
| `hooks/panel.tsx` | The pane: three widths, Office and Meters tabs, settings, terminal text |
| `hooks/kisi.ts`, `hooks/logic.ts`, `hooks/model.ts` | State, name and short words of a worker; tool reading; model id parser and character choice |
| `hooks/oda-sahne.ts` | Engine state to scene: who, doing what, which character, wall texts, light |
| `hooks/oda-plan.ts` | Room layout, from 0 to 100+ people |
| `hooks/oda-yol.ts` | Fixed desk numbers, seating, walking, the door |
| `hooks/oda-ciz.ts` | Scene to one SVG, poses, loops, size budget |
| `hooks/oda-esya.ts`, `hooks/oda-renk.ts`, `hooks/piksel.ts` | Furniture, palette and light, pixel grids |
| `hooks/oda-canli.ts`, `hooks/olay.ts` | Small events in the room: drawing and choosing |
| `hooks/maskot-genel.ts`, `hooks/maskot-dunya.ts`, `hooks/maskot-ortak.ts`, `hooks/maskotlar.ts` | Characters, their shared poses, the roster |
| `hooks/yama.ts`, `hooks/tepki.ts`, `hooks/sozler.ts`, `hooks/turler.ts` | Clicking: hit areas, reactions, the lines said, the hurry button |
| `hooks/yuz.ts` | Small faces in the list |
| `hooks/masa.ts`, `hooks/activities.ts`, `hooks/activity-data.ts` | Which job a desk shows; activity and error catalogue |
| `hooks/hafta.ts`, `hooks/kota.ts`, `hooks/shared.ts` | Week forecast, limit windows, the usage band's forecast (read only) |
| `hooks/maliyet.ts`, `hooks/fiyat.ts`, `scripts/maliyet-tara.mjs` | Cost windows, API list prices, the token scanner (child `node` process) |
| `hooks/cetvel.ts`, `hooks/codex.ts`, `hooks/surec.ts`, `hooks/sahiplik.ts`, `hooks/cagri.ts` | Outside runs (Kadran, Codex logs, processes), which chat owns them, open tool calls |
| `hooks/dil.ts`, `hooks/dil-sozluk.ts`, `hooks/dil-uc.ts` | Five languages |
| `hooks/kalici.ts`, `hooks/tercih.ts`, `hooks/bekleyis.ts`, `hooks/hareket.ts`, `hooks/kaynak.ts` | The store and its repair, kept settings, arrival and leave times, motion clock, resource guard |
| `types/index.d.ts` | State types |
| `tests/` | Test suites |
| `docs/img/` | Pictures used by the README |

## Test

From the repository root:

```
claude plugin validate --strict .
claude plugin test .
node --test scripts/maliyet-tara.test.mjs
```

All must pass before a change is done. Do not delete tests; when behaviour changes on purpose, update the assertions so they keep their meaning.

## Rules

- `hooks/kaynak.ts` follows the same rules as the resource guard in the usage band mod. Keep the two in step.
- Interface text is Turkish first; every fixed string shown in the picture or the panels needs its entry in the other four languages (`hooks/dil.ts`, `hooks/dil-sozluk.ts`, `hooks/dil-uc.ts`). Comments and docs may be English or Turkish.
- Art must be original. Do not add another product's mascot, logo or look-alike. Brand names may appear only as platform labels. Screenshots in `docs/img/` use this repository's own characters.
- Characters are drawn in code on one shared canvas with the same poses (`hooks/maskot-ortak.ts`). The character follows the platform; a model with its own family gets that family's figure, an unknown one the robot (`hooks/model.ts`).
- Text is written only on furniture and wall strips, never on the floor, so labels cannot overlap.
- Keep the picture under the surface's size limit (`oda-ciz.ts` budgets it and tests check it).
- Privacy: never store or draw raw commands, prompts, error text or full paths. Keep only derived facts such as the CLI name, model id, effort and a file's base name. Codex logs: structure fields only. Claude logs: `usage`, `model`, `message.id`, `timestamp` only.
- No network requests (`network.hosts` stays empty). Child processes are limited to `node` (cost scanner, cleanup) and, on Windows, `reg query`, `tasklist` and `powershell.exe` (theme, process look, host process id); keep them rare and time-limited through the adaptive timer.
- Outside runs must pass the ownership check (`sahiplik.ts`) before they take a desk.

## Updating this copy

If the user asks to update this project, or whether it is current, follow [UPDATE.md](UPDATE.md): it names the repository, this copy's version and the safe steps. Kullanıcı "güncelle" derse aynı dosyayı izle.

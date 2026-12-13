// 2.5.0: the light theme read from the app's real config (and Windows' own when the app follows the system), the
// band's pace taken for one forecast, the PowerShell process look skipped while tasklist shows nothing new, and the
// cost week turned where the weekly limit itself turns.
import { expect } from 'claude-code/testing'
import { test } from './zaman'

import { bandPaceOf, bandRate, forecast, themeOfReg, type BandPace } from '../hooks/logic'
import { boundsOf } from '../hooks/maliyet'
import { watchedSig } from '../hooks/surec'

const N = Date.UTC(2026, 11, 13, 8, 0, 0)
const H = 3_600_000
const RESET = N + 50 * H
const ISO = new Date(RESET).toISOString()

test('2.5.0: reg query answers read as a mode; anything else is unknown', () => {
  expect(themeOfReg('\r\nHKEY_CURRENT_USER\\...\\Personalize\r\n    AppsUseLightTheme    REG_DWORD    0x1\r\n')).toBe('light')
  expect(themeOfReg('    AppsUseLightTheme    REG_DWORD    0x0')).toBe('dark')
  expect(themeOfReg('ERROR: The system was unable to find the specified registry key or value.')).toBeUndefined()
})

test("2.5.0: the band's shared forecast gives the office its pace; a stale, foreign or broken one is ignored", () => {
  const pace: BandPace = { at: N - 30_000, list: [{ kind: 'seven_day', percent: 40, resetsAt: RESET, status: 'ok', projected: 90, runOutAt: 0 }] }
  // 50 points over 50 hours: 1 % an hour
  expect(Math.abs((bandRate('seven_day', 40, RESET, N, pace) as number) - 1)).toBeLessThan(1e-9)
  // 'out': 60 points left in 30 hours, 2 % an hour
  const out: BandPace = { at: N, list: [{ kind: 'seven_day', percent: 40, resetsAt: RESET, status: 'out', projected: 140, runOutAt: N + 30 * H }] }
  expect(Math.abs((bandRate('seven_day', 40, RESET, N, out) as number) - 2)).toBeLessThan(1e-9)
  // older than 3 minutes, another window (reset far off), another kind: none
  expect(bandRate('seven_day', 40, RESET, N, { ...pace, at: N - 4 * 60_000 })).toBeUndefined()
  expect(bandRate('seven_day', 40, RESET + 2 * H, N, pace)).toBeUndefined()
  expect(bandRate('five_hour', 40, RESET, N, pace)).toBeUndefined()
  // the forecast follows it: the band says "fills before the reset", so the office says so too
  const f = forecast('seven_day', 40, ISO, [], N, out)
  expect(f.fullAt).toBeDefined()
  expect(Math.abs((f.fullAt as number) - (N + 30 * H))).toBeLessThan(60_000)
  expect(f.tone).toBe('bad')
  // without the band, the office's own reading (no samples, a day in: the average)
  expect(forecast('seven_day', 40, ISO, [], N, undefined).fullAt).not.toBe(f.fullAt)
  // the file: runOutAt null (Infinity written by an older band) or garbage drops the row, never throws
  expect(bandPaceOf('{"at":1,"list":[{"kind":"seven_day","percent":1,"resetsAt":2,"status":"ok","projected":3,"runOutAt":null}]}')?.list).toEqual([])
  expect(bandPaceOf('not json')).toBeUndefined()
  expect(bandPaceOf('{"list":[]}')).toBeUndefined()
})

test('2.5.0: tasklist signature: only codex, agy and the command runner, sorted, empty when none runs', () => {
  const list = [
    '"System","4","Services","0","61.624 K"',
    '"codex.exe","37324","Console","1","66.032 K"',
    '"codex-windows-sandbox-service.exe","7280","Services","0","21.756 K"',
    '"agy.exe","900","Console","1","10 K"',
    '"codex-command-runner-x64.exe","12","Console","1","1 K"',
    '"Codex.exe","5","Console","1","1 K"',
  ].join('\r\n')
  expect(watchedSig(list)).toBe('agy.exe:900,codex-command-runner-x64.exe:12,codex.exe:37324,codex.exe:5')
  expect(watchedSig('"System","4","Services","0","61.624 K"\r\n"chrome.exe","1","Console","1","1 K"')).toBe('')
})

test('2.5.0: the cost week starts where the weekly limit started; a reset that is no use leaves Sunday 10:00', () => {
  const ist = (y: number, mo: number, d: number, h: number, mi = 0) => Date.UTC(y, mo - 1, d, h - 3, mi)
  const now = ist(2026, 12, 13, 11)
  // the limit resets Wednesday 15:00: the week began last Wednesday 15:00
  expect(boundsOf(now, new Date(ist(2026, 12, 16, 15)).toISOString()).week).toBe(ist(2026, 12, 9, 15))
  // none, a past one, one more than a week ahead, nonsense: the Sunday
  for (const r of [undefined, new Date(now - H).toISOString(), new Date(now + 8 * 24 * H).toISOString(), 'x']) expect(boundsOf(now, r).week).toBe(ist(2026, 12, 13, 10))
})

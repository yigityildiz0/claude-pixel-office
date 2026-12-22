// 2.5.3: the office says what Claude's own context bar reads (its compaction window), next to its own figure over the
// model's window: one chat, two bars, two numbers (37 % and 62 % for the same tokens) until the two windows are equal.
import { expect } from 'claude-code/testing'
import { test } from './zaman'

import type { Usage, Worker } from '../types'
import { baglamYazisi, claudeTag, hudSvg, useHudTheme } from '../hooks/hud'
import { claudePctOf } from '../hooks/shared'
import { setLang } from '../hooks/dil'

const N = Date.UTC(2026, 11, 13, 9, 0, 0)
const boss = (): Worker =>
  ({
    id: 'boss',
    n: -1,
    name: 'Patron',
    role: 'Patron',
    task: '',
    color: '#D97757',
    seat: -1,
    activity: 'thinking',
    bubble: '',
    detail: '',
    tools: 0,
    tokensOut: 0,
    since: N - 5000,
  }) as Worker
const TURN = { active: true, steps: 1, turns: 1, model: 'claude-opus-5-5', effort: 'xhigh' }
// 402 180 tokens: 40 % of the model's 1M window, 67 % of Claude's 597 242 one (what the user saw as 37 % against 62 %)
const usageOf = (extra: Partial<Usage> = {}): Usage => ({ ctxPct: 40, ctxTokens: 402_180, ctxWindow: 1_000_000, limits: [], at: N, ...extra })

test('2.5.3: Claude’s percent is the tokens over its compaction window, and shown only where that window is the smaller one', () => {
  expect(claudePctOf(402_180, 1_000_000, 597_242)).toBe(67)
  expect(claudePctOf(372_000, 1_000_000, 597_242)).toBe(62)
  // the 400K window the user may pick: 100 % of it when the context is 400K
  expect(claudePctOf(400_000, 1_000_000, 400_000)).toBe(100)
  // equal (or within 5 %) windows: one scale, no second figure
  expect(claudePctOf(402_180, 1_000_000, 1_000_000)).toBeUndefined()
  expect(claudePctOf(402_180, 1_000_000, 960_000)).toBeUndefined()
  expect(claudePctOf(402_180, 1_000_000, 940_000)).toBe(43)
  // unknown pieces: nothing, never a wrong number
  expect(claudePctOf(undefined, 1_000_000, 597_242)).toBeUndefined()
  expect(claudePctOf(402_180, 0, 597_242)).toBeUndefined()
  expect(claudePctOf(402_180, 1_000_000, undefined)).toBeUndefined()
  expect(claudePctOf(402_180, 1_000_000, 0)).toBeUndefined()
  // past the window it is capped, not left to run away
  expect(claudePctOf(9_000_000, 10_000_000, 100)).toBe(999)
})

test('2.5.3: the label reads in the chosen language and is empty when there is no second figure', () => {
  setLang('tr')
  expect(claudeTag(usageOf({ ctxClaudeWindow: 597_242 }))).toBe(" · Claude'da %67")
  expect(claudeTag(usageOf())).toBe('')
  expect(claudeTag(usageOf({ ctxClaudeWindow: 1_000_000 }))).toBe('')
  setLang('en')
  expect(claudeTag(usageOf({ ctxClaudeWindow: 597_242 }))).toBe(' · in Claude 67%')
  setLang('tr')
})

test('2.5.3: the picture’s text says it too, once, and not where the windows agree', () => {
  useHudTheme('dark')
  const draw = (usage: Usage) => hudSvg({ workers: [boss()], usage, turn: TURN, now: N, motion: true, width: 900, fill: 600 })
  const two = draw(usageOf({ ctxClaudeWindow: 597_242 }))
  expect(two.alt).toContain("Bağlam %40 · Claude'da %67.")
  expect(draw(usageOf()).alt).not.toContain("Claude'da")
  expect(draw(usageOf({ ctxClaudeWindow: 1_000_000 })).alt).not.toContain("Claude'da")
})

test('2.5.3: the line under the list and the meters say the second figure from the same reading', () => {
  setLang('tr')
  expect(baglamYazisi(usageOf({ ctxClaudeWindow: 597_242 }))).toBe("Bağlam %40 · Claude'da %67")
  expect(baglamYazisi(usageOf())).toBe('Bağlam %40')
  // not measured yet: nothing, never a wrong number
  expect(baglamYazisi({ ctxWindow: 0, limits: [], at: N })).toBe('')
})

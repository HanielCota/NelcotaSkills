// The detectors' arithmetic: WCAG contrast and CLS session windows.

import { expect, test } from 'bun:test'

import { blend, contrastRatio, parseRgb, requiredRatio, toHex } from './color.ts'
import { worstWindow, type Shift } from './shift.ts'

const WHITE = { r: 255, g: 255, b: 255, a: 1 }

const contrastFollowsWcag = () => {
  const black = parseRgb('rgb(0, 0, 0)')
  const grey = parseRgb('rgb(163, 163, 173)')

  expect(black).not.toBeNull()
  expect(grey).not.toBeNull()

  if (black === null || grey === null) return

  expect(contrastRatio(black, WHITE)).toBe(21)
  expect(contrastRatio(grey, WHITE)).toBe(2.5)
  expect(toHex(grey)).toBe('#a3a3ad')
}

const largeTextNeedsLess = () => {
  expect(requiredRatio(16, 400)).toBe(4.5)
  expect(requiredRatio(24, 400)).toBe(3)
  expect(requiredRatio(18.67, 700)).toBe(3)
  expect(requiredRatio(18.67, 400)).toBe(4.5)
}

const blendsTranslucentText = () => {
  const half = parseRgb('rgba(0, 0, 0, 0.5)')

  expect(half?.a).toBe(0.5)

  if (half === null) return

  expect(toHex(blend(half, WHITE))).toBe('#808080')
}

const shift = (time: number, value: number): Shift => ({ time, value, node: null, area: 1 })

const groupsShiftsInSessionWindows = () => {
  expect(worstWindow([])).toBeNull()

  // 0 and 500ms share a window; 2s later a new one starts.
  const worst = worstWindow([shift(0, 0.05), shift(500, 0.06), shift(2500, 0.08)])

  expect(worst?.value).toBeCloseTo(0.11)
  expect(worst?.shifts).toHaveLength(2)
}

const windowsEndAfterFiveSeconds = () => {
  const shifts = Array.from({ length: 12 }, (_, index) => shift(index * 600, 0.02))
  const worst = worstWindow(shifts)

  // At 600ms apart, a window holds the shifts of its first 5 seconds: 0 to 4800ms, nine of them.
  expect(worst?.shifts).toHaveLength(9)
}

test('contrast is the WCAG ratio, floored to two decimals', contrastFollowsWcag)

test('large text (24px, or 18.66px bold) needs 3:1', largeTextNeedsLess)

test('translucent text is blended over its background first', blendsTranslucentText)

test('layout shifts less than 1s apart add up in one window', groupsShiftsInSessionWindows)

test('a session window lasts at most 5s', windowsEndAfterFiveSeconds)

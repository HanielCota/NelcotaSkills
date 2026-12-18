import { expect, test } from 'bun:test'

import { inkVerdict } from '#skills/nelcota-inkline/scripts/probe/checks-box.ts'
import { isTopAligned, linesOf } from '#skills/nelcota-inkline/scripts/probe/checks-row.ts'

test('ink off-center with its mass centered is optical', () => {
  expect(inkVerdict('miss', 2.5, 0.2, 0.75)).toEqual({
    sev: 'optical',
    is: 'ink 2.5px, centroid 0.2px',
  })
})

test('with no centroid the ink verdict stands and no centroid is quoted', () => {
  expect(inkVerdict('miss', 2.5, null, 0.75)).toEqual({ sev: 'miss', is: 'ink 2.5px' })
})

test('start, baseline and the default stretch leave the icon at the top; center does not', () => {
  for (const value of [
    'start',
    'flex-start',
    'baseline',
    'last baseline',
    'normal',
    'stretch',
  ]) {
    expect(isTopAligned(value)).toBe(true)
  }

  for (const value of ['center', 'end', 'flex-end']) {
    expect(isTopAligned(value)).toBe(false)
  }
})

const ink = (capTop: number, baseline: number, lines = 1) => ({
  l: 0,
  r: 10,
  capTop,
  baseline,
  lastBaseline: baseline,
  lines,
  align: 'start',
})

test('a bold count inside a sentence shares its line; a title over a description does not', () => {
  expect(linesOf([ink(104, 114), ink(102.5, 114)])).toBe(1)
  expect(linesOf([ink(104, 114), ink(124, 134)])).toBe(2)
  expect(linesOf([ink(104, 114, 3)])).toBe(3)
})

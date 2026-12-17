import { expect, test } from 'bun:test'

import {
  inkVerdict,
  isTopAligned,
} from '../../../../skills/nelcota-inkline/scripts/probe/checks-row.ts'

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

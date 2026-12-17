import { expect, test } from 'bun:test'

import { inkVerdict } from './checks-row.ts'

test('ink off-center with its mass centered is optical', () => {
  expect(inkVerdict('miss', 2.5, 0.2, 0.75)).toEqual({ sev: 'optical', is: 'ink 2.5px, centroid 0.2px' })
})

test('with no centroid the ink verdict stands and no centroid is quoted', () => {
  expect(inkVerdict('miss', 2.5, null, 0.75)).toEqual({ sev: 'miss', is: 'ink 2.5px' })
})

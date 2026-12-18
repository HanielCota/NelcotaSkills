import { expect, test } from 'bun:test'

import { describeWidths, pickChanged } from '#skills/nelcota-sidebar/scripts/measure-widths.ts'

test('the column the toggle moved is found in whatever order the columns were named', () => {
  expect(pickChanged([48, 240], [48, 0])).toBe(1)
  expect(pickChanged([240, 48], [0, 48])).toBe(0)
})

test('the column that moved the most is picked', () => {
  expect(pickChanged([240, 20], [48, 21])).toBe(0)
  expect(pickChanged([20, 240, 48], [21, 240, 0])).toBe(2)
})

test('no column that moved more than half a pixel is no column at all', () => {
  expect(pickChanged([48, 240], [48, 240.4])).toBeNull()
  expect(pickChanged([], [])).toBeNull()
})

test('the widths read are listed by column', () => {
  expect(describeWidths(['.rail', '.panel'], [48, 240])).toBe('.rail 48px, .panel 240px')
})

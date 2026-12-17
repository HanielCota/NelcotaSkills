import { expect, test } from 'bun:test'

import { tagTop } from './overlay.ts'

test('a tag sits just above its box, in page coordinates', () => {
  expect(tagTop(200, 0)).toBe(198)
  expect(tagTop(4, 1000)).toBe(1002)
})

test('only a box at the very top of the page pushes its tag down', () => {
  expect(tagTop(4, 0)).toBe(16)
})

import { expect, test } from 'bun:test'

import { clipBox, lineCount } from '#skills/nelcota-inkline/scripts/probe/geometry.ts'

const frame = { l: 0, t: 0, r: 24, b: 24 }

test('a box is clipped to the part inside its frame', () => {
  expect(clipBox({ l: -4, t: 2, r: 20, b: 30 }, frame)).toEqual({ l: 0, t: 2, r: 20, b: 24 })
})

test('a box outside its frame has no ink, never a reversed box', () => {
  expect(clipBox({ l: 30, t: 2, r: 40, b: 20 }, frame)).toBeNull()
  expect(clipBox({ l: 2, t: -10, r: 20, b: -2 }, frame)).toBeNull()
})

test('a bigger or smaller word on the same line is one line; a wrapped word is another', () => {
  const text = { t: 100, b: 118 }
  const bold = { t: 96, b: 120 }
  const code = { t: 103, b: 117 }
  const wrapped = { t: 116, b: 134 }

  expect(lineCount([text, bold, code])).toBe(1)
  expect(lineCount([text, wrapped])).toBe(2)
  expect(lineCount([])).toBe(0)
})

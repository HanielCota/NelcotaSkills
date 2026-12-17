import { expect, test } from 'bun:test'

import { clipBox } from '../../../../skills/nelcota-inkline/scripts/probe/geometry.ts'

const frame = { l: 0, t: 0, r: 24, b: 24 }

test('a box is clipped to the part inside its frame', () => {
  expect(clipBox({ l: -4, t: 2, r: 20, b: 30 }, frame)).toEqual({ l: 0, t: 2, r: 20, b: 24 })
})

test('a box outside its frame has no ink, never a reversed box', () => {
  expect(clipBox({ l: 30, t: 2, r: 40, b: 20 }, frame)).toBeNull()
  expect(clipBox({ l: 2, t: -10, r: 20, b: -2 }, frame)).toBeNull()
})

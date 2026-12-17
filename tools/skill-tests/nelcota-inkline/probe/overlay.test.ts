import { expect, test } from 'bun:test'

import {
  placeTag,
  tagTop,
  type TagRect,
} from '../../../../skills/nelcota-inkline/scripts/probe/overlay.ts'

test('a tag sits just above its box, in page coordinates', () => {
  expect(tagTop(200, 0)).toBe(198)
  expect(tagTop(4, 1000)).toBe(1002)
})

test('only a box at the very top of the page pushes its tag down', () => {
  expect(tagTop(4, 0)).toBe(16)
})

test('overlapping tags drop duplicates and nudge distinct labels sideways', () => {
  const placed: TagRect[] = []
  const box = { l: 20, t: 100, r: 60, b: 120 }
  const first = placeTag(box, 'C1', { x: 0, y: 0 }, placed)
  const duplicate = placeTag(box, 'C1', { x: 0, y: 0 }, placed)
  const second = placeTag(box, 'C2', { x: 0, y: 0 }, placed)

  expect(first).toEqual({ left: 20, top: 98 })
  expect(duplicate).toBeNull()
  expect(second?.top).toBe(98)
  expect(second?.left).toBeGreaterThan(20)
})

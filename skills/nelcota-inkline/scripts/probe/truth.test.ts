import { expect, test } from 'bun:test'

import { classify, nearGroups, pickTruth } from './truth.ts'

const samples = (...values: number[]) => values.map((value) => ({ value }))

test('values closer than the window form one group; deliberate offsets start another', () => {
  const groups = nearGroups(samples(48, 30, 51, 48, 46, 30, 33, 48), 6)

  expect(groups.map((group) => group.map((sample) => sample.value))).toEqual([
    [30, 30, 33],
    [46, 48, 48, 48, 51],
  ])
})

test('a group never spans more than the window, even through a chain of small steps', () => {
  const groups = nearGroups(samples(0, 4, 8, 12), 6)

  expect(groups.map((group) => group.length)).toEqual([2, 2])
})

test('the truth is the value most members share, not their average', () => {
  expect(pickTruth([48, 48, 48, 51, 46], 0.75)).toBe(48)
  expect(pickTruth([16, 16, 16, 16, 16, 12], 0.75)).toBe(16)
})

test('values within the subpixel tolerance count as the same line', () => {
  expect(pickTruth([30, 30.4, 29.8, 33], 0.75)).toBe(30)
})

test('without a majority there is no truth', () => {
  expect(pickTruth([10, 10, 14, 14], 0.75)).toBeNull()
  expect(pickTruth([10, 12, 14], 0.75)).toBeNull()
})

test('deviations are ignored below the subpixel limit, warned below the miss limit, missed above', () => {
  expect(classify(0.5, 0.75, 2)).toBeNull()
  expect(classify(-0.75, 0.75, 2)).toBeNull()
  expect(classify(1, 0.75, 2)).toBe('warn')
  expect(classify(-2, 0.75, 2)).toBe('miss')
  expect(classify(3, 0.75, 2)).toBe('miss')
})

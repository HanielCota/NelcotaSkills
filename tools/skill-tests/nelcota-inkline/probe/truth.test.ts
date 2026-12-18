import { expect, test } from 'bun:test'

import {
  classify,
  isWithin,
  lineGroups,
  pickTruth,
} from '#skills/nelcota-inkline/scripts/probe/truth.ts'

const samples = (...values: number[]) => values.map((value) => ({ value }))

const valuesOf = (groups: { value: number }[][]) =>
  groups.map((group) => group.map((sample) => sample.value).sort((a, b) => a - b))

test('values closer than the window to a shared line join it; lines a window apart stay separate', () => {
  expect(valuesOf(lineGroups(samples(48, 30, 51, 48, 46, 30, 33, 48), 6, 0.75))).toEqual([
    [46, 48, 48, 48, 51],
    [30, 30, 33],
  ])
})

test('a stray value on one side does not split the column for a value on the other', () => {
  expect(valuesOf(lineGroups(samples(25, 30, 30, 30, 31.5), 6, 0.75))).toEqual([
    [25, 30, 30, 30, 31.5],
  ])
})

test('an indent of the full window is a line of its own, not a miss', () => {
  expect(valuesOf(lineGroups(samples(30, 30, 30, 36, 36), 6, 0.75))).toEqual([
    [30, 30, 30],
    [36, 36],
  ])
})

test('a pair shifted by the same bug still deviates from the larger line beside it', () => {
  expect(valuesOf(lineGroups(samples(40, 40, 40, 40, 42, 42), 6, 0.75))).toEqual([
    [40, 40, 40, 40, 42, 42],
  ])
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

test('a delta that was not measured gets no verdict', () => {
  expect(classify(Number.NaN, 0.75, 2)).toBeNull()
  expect(classify(Number.POSITIVE_INFINITY, 0.75, 2)).toBeNull()
})

test('the verdict follows the delta as the report prints it, to the hundredth', () => {
  expect(classify(1.996, 0.75, 2)).toBe('miss')
  expect(classify(0.754, 0.75, 2)).toBeNull()
  expect(isWithin(0.754, 0.75)).toBe(true)
  expect(isWithin(0.756, 0.75)).toBe(false)
})

import { expect, test } from 'bun:test'

import { formatSize, measureSize } from './format-size'

test('sizes pick the largest unit below 1024 with one decimal', () => {
  expect(measureSize(0)).toEqual({ value: 0, unit: 'bytes' })
  expect(measureSize(1023)).toEqual({ value: 1023, unit: 'bytes' })
  expect(measureSize(1024)).toEqual({ value: 1, unit: 'kilobytes' })
  expect(measureSize(1536)).toEqual({ value: 1.5, unit: 'kilobytes' })
  expect(measureSize(1024 * 1024)).toEqual({ value: 1, unit: 'megabytes' })
})

test('a size that rounds up to 1024 moves to the next unit', () => {
  expect(measureSize(1023.6)).toEqual({ value: 1, unit: 'kilobytes' })
  expect(measureSize(1024 * 1024 - 1)).toEqual({ value: 1, unit: 'megabytes' })
  expect(measureSize(1024 * 1024 - 52)).toEqual({ value: 1023.9, unit: 'kilobytes' })
})

test('invalid sizes fall back to zero bytes', () => {
  expect(measureSize(-1)).toEqual({ value: 0, unit: 'bytes' })
  expect(measureSize(Number.NaN)).toEqual({ value: 0, unit: 'bytes' })
  expect(measureSize(Number.POSITIVE_INFINITY)).toEqual({ value: 0, unit: 'bytes' })
})

test('formatted sizes use Brazilian decimals', () => {
  expect(formatSize(1536)).toBe('1,5 kB')
  expect(formatSize(12)).toBe('12 bytes')
})

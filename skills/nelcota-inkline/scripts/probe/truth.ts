// The source of truth of an axis: the value most members share, never an average.

import type { Severity } from './types.ts'

type Valued = { value: number }

// Members that nearly share a line: sorted, cut wherever the span would exceed the window.
// Lines further apart than the window are deliberate (an indent, another column) and never compared.
export const nearGroups = <T extends Valued>(samples: T[], window: number): T[][] => {
  const sorted = [...samples].sort((a, b) => a.value - b.value)
  const groups: T[][] = []
  let current: T[] = []

  for (const sample of sorted) {
    const start = current[0]

    if (start !== undefined && sample.value - start.value > window) {
      groups.push(current)
      current = []
    }

    current.push(sample)
  }

  if (current.length > 0) groups.push(current)


  return groups
}

const binsOf = (values: number[], tolerance: number) => {
  const bins: number[][] = []

  for (const value of [...values].sort((a, b) => a - b)) {
    const bin = bins.at(-1)
    const start = bin?.[0]

    if (bin === undefined || start === undefined || value - start > tolerance) {
      bins.push([value])

      continue
    }

    bin.push(value)
  }

  return bins
}

const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b)

  return sorted[Math.floor((sorted.length - 1) / 2)] ?? 0
}

// The largest bin wins. A tie, or a bin of one, means there is no majority to trust: null.
export const pickTruth = (values: number[], tolerance: number): number | null => {
  const bins = binsOf(values, tolerance).sort((a, b) => b.length - a.length)
  const [best, second] = bins

  if (best === undefined || best.length < 2) return null

  if (second !== undefined && second.length === best.length) return null


  return median(best)
}

export const classify = (delta: number, subpixel: number, miss: number): Severity | null => {
  const size = Math.abs(delta)

  if (size <= subpixel) return null

  if (size >= miss) return 'miss'


  return 'warn'
}

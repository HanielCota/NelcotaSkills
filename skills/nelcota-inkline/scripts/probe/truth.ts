// The source of truth of an axis: the value most members share, never an average.

import { round2 } from './geometry.ts'
import type { Severity } from './types.ts'

type Valued = { value: number }

// Samples within the tolerance of the first one share a bin: they sit on the same line.
const binsOf = <T extends Valued>(samples: T[], tolerance: number): T[][] => {
  const bins: T[][] = []

  for (const sample of [...samples].sort((a, b) => a.value - b.value)) {
    const bin = bins.at(-1)
    const start = bin?.[0]

    if (bin === undefined || start === undefined || sample.value - start.value > tolerance) {
      bins.push([sample])

      continue
    }

    bin.push(sample)
  }

  return bins
}

const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b)

  return sorted[Math.floor((sorted.length - 1) / 2)] ?? 0
}

const centerOf = <T extends Valued>(bin: T[]) => median(bin.map((sample) => sample.value))

type Line<T> = { center: number; members: T[] }

// Lines start at the most shared values. A smaller bin closer than the window to a line is a deviation from it;
// one at the window or further is a line of its own: a deliberate indent or another column, never compared.
// Grouping around the shared values, not from the lowest one, keeps a stray value from splitting a column.
export const lineGroups = <T extends Valued>(samples: T[], window: number, tolerance: number): T[][] => {
  const lines: Line<T>[] = []
  const bins = binsOf(samples, tolerance).sort((a, b) => (b.length === a.length ? centerOf(a) - centerOf(b) : b.length - a.length))

  for (const bin of bins) {
    const center = centerOf(bin)
    const nearest = lines.filter((line) => Math.abs(line.center - center) < window).sort((a, b) => Math.abs(a.center - center) - Math.abs(b.center - center))[0]

    if (nearest === undefined) lines.push({ center, members: [...bin] })

    if (nearest !== undefined) nearest.members.push(...bin)
  }

  return lines.map((line) => line.members)
}

// The largest bin wins. A tie, or a bin of one, means there is no majority to trust: null.
export const pickTruth = (values: number[], tolerance: number): number | null => {
  const bins = binsOf(values.map((value) => ({ value })), tolerance)
    .map((bin) => bin.map((sample) => sample.value))
    .sort((a, b) => b.length - a.length)
  const [best, second] = bins

  if (best === undefined || best.length < 2) return null

  if (second !== undefined && second.length === best.length) return null


  return median(best)
}

// Within the tolerance, judged on the delta as the report prints it (to the hundredth): a 1.996px offset reads 2px,
// so it is a miss, and 0.754px reads 0.75px, so it is on the line.
export const isWithin = (delta: number, tolerance: number) => Math.abs(round2(delta)) <= tolerance

// A delta that is not a finite number was not measured: no verdict, rather than a warn.
export const classify = (delta: number, subpixel: number, miss: number): Severity | null => {
  if (!Number.isFinite(delta)) return null


  const size = Math.abs(round2(delta))

  if (size <= subpixel) return null

  if (size >= miss) return 'miss'


  return 'warn'
}

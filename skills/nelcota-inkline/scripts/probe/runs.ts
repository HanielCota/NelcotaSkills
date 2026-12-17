// Where a line of the page ends: the stretch of a column the eye reads as one line.

import type { Box } from './geometry.ts'
import type { Sample } from './types.ts'

// The eye follows a line down through what is stacked on it. It loses the line where something is drawn across
// it over a long stretch, such as the heading, cards or video of the next section of a page: what sits above and
// below are not peers. Indented content, which never reaches the line, and empty space do not end it, so the
// lines of a code block or a footer pinned to the bottom of a sidebar still line up with what is above them.
export const MAX_LINE_GAP = 96

// Drawn across the whole span of the line: it starts before the line and ends past it.
const crossesLine = (box: Box, low: number, high: number) => box.l < low && box.r > high

const isCrossedBetween = (top: number, bottom: number, crossing: Box[]) => crossing.some((box) => box.t >= top && box.b <= bottom)

// A line group split where content crosses it in a gap of more than MAX_LINE_GAP, read top to bottom.
// content: the boxes of everything drawn in the group's region, text, icons, cards and media alike.
export const linkedRuns = (group: Sample[], content: Box[]): Sample[][] => {
  const values = group.map((sample) => sample.value)
  const low = Math.min(...values)
  const high = Math.max(...values)
  const members = new Set(group.map((sample) => sample.box))
  const crossing = content.filter((box) => !members.has(box) && crossesLine(box, low, high))
  const runs: Sample[][] = []
  let bottom = Number.NEGATIVE_INFINITY

  for (const sample of [...group].sort((a, b) => a.box.t - b.box.t)) {
    const current = runs.at(-1)
    const isBroken = sample.box.t - bottom > MAX_LINE_GAP && isCrossedBetween(bottom, sample.box.t, crossing)

    if (current === undefined || isBroken) runs.push([sample])

    if (current !== undefined && !isBroken) current.push(sample)

    bottom = Math.max(bottom, sample.box.b)
  }

  return runs
}

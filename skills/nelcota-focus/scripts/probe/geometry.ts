// Box math shared by the page and the CLI: no DOM here, so Node imports this file as it is.

import type { Box } from './types.ts'

// Two boxes are on one line when they overlap vertically by more than half the shorter one.
export const isSameLine = (a: Box, b: Box) => Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > Math.min(a.h, b.h) / 2

// b is read before a: on the same line and wholly to its left, or wholly above it.
export const isReadBefore = (a: Box, b: Box) => {
  if (isSameLine(a, b)) return b.x + b.w <= a.x + 1


  return b.y + b.h <= a.y + 1
}

export const boxOf = (rect: { left: number; top: number; width: number; height: number }, dx: number, dy: number): Box => ({
  x: Math.round(rect.left + dx),
  y: Math.round(rect.top + dy),
  w: Math.round(rect.width),
  h: Math.round(rect.height),
})

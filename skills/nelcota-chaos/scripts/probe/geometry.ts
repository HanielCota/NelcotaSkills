// Boxes, text rectangles and line counts. Text is measured with Range rectangles, which cover the glyphs
// themselves, not the box around them: a span can fit its box while its letters run past it.

import type { Box } from './types.ts'

// Rounding in scrollWidth and clientWidth reaches 1px; anything at or under it is not a real overflow.
export const TOLERANCE = 1

export const boxOf = (rect: DOMRect): Box => ({ l: rect.left, t: rect.top, r: rect.right, b: rect.bottom })

export const elementBox = (el: Element) => boxOf(el.getBoundingClientRect())

// A viewport box in page coordinates: it stays right however far the page scrolls before the overlay is drawn.
export const toPage = (box: Box): Box => ({ l: box.l + window.scrollX, t: box.t + window.scrollY, r: box.r + window.scrollX, b: box.b + window.scrollY })

export const widthOf = (box: Box) => box.r - box.l

export const heightOf = (box: Box) => box.b - box.t

export const unionOf = (boxes: readonly Box[]): Box | null => {
  if (boxes.length === 0) return null


  return {
    l: Math.min(...boxes.map((box) => box.l)),
    t: Math.min(...boxes.map((box) => box.t)),
    r: Math.max(...boxes.map((box) => box.r)),
    b: Math.max(...boxes.map((box) => box.b)),
  }
}

export const intersectionOf = (a: Box, b: Box): Box | null => {
  const box = { l: Math.max(a.l, b.l), t: Math.max(a.t, b.t), r: Math.min(a.r, b.r), b: Math.min(a.b, b.b) }

  return box.r > box.l && box.b > box.t ? box : null
}

// The area inside the borders and outside the scrollbars: what an overflow clip actually shows.
export const paddingBox = (el: Element): Box => {
  const rect = el.getBoundingClientRect()
  const l = rect.left + el.clientLeft
  const t = rect.top + el.clientTop

  return { l, t, r: l + el.clientWidth, b: t + el.clientHeight }
}

export const textRects = (node: Text): Box[] => {
  const range = document.createRange()

  range.selectNodeContents(node)

  return [...range.getClientRects()].filter((rect) => rect.width > 0 && rect.height > 0).map(boxOf)
}

export const textBox = (node: Text) => unionOf(textRects(node))

// Lines of text: rectangles whose tops differ by more than half a line start a new line.
export const countLines = (rects: readonly Box[]) => {
  const tops = rects.map((rect) => ({ top: rect.t, height: heightOf(rect) })).sort((a, b) => a.top - b.top)
  let lines = 0
  let lineTop = Number.NEGATIVE_INFINITY

  for (const rect of tops) {
    if (rect.top <= lineTop + rect.height / 2) continue

    lines += 1
    lineTop = rect.top
  }

  return lines
}

export const centerOf = (box: Box) => ({ x: (box.l + box.r) / 2, y: (box.t + box.b) / 2 })

// Distance from a point to the nearest edge of a box; 0 inside it.
export const distanceTo = (point: { x: number; y: number }, box: Box) => {
  const dx = Math.max(box.l - point.x, 0, point.x - box.r)
  const dy = Math.max(box.t - point.y, 0, point.y - box.b)

  return Math.hypot(dx, dy)
}

export const round = (value: number) => Math.round(value * 10) / 10

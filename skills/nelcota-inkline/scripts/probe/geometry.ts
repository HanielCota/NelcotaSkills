// Boxes in viewport pixels, shared by every probe file.
// Probe files run inside the page: they import values only from other probe files.

export type Box = { l: number; t: number; r: number; b: number }

export const toBox = (rect: DOMRectReadOnly): Box => ({ l: rect.left, t: rect.top, r: rect.right, b: rect.bottom })

export const unionBox = (boxes: Box[]): Box | null => {
  const first = boxes[0]

  if (first === undefined) return null


  return boxes.reduce(
    (all, box) => ({ l: Math.min(all.l, box.l), t: Math.min(all.t, box.t), r: Math.max(all.r, box.r), b: Math.max(all.b, box.b) }),
    first,
  )
}

// The part of a box inside a frame; null when they do not overlap, so a reversed box never stands for ink.
export const clipBox = (box: Box, frame: Box): Box | null => {
  const clipped = { l: Math.max(box.l, frame.l), t: Math.max(box.t, frame.t), r: Math.min(box.r, frame.r), b: Math.min(box.b, frame.b) }

  if (clipped.r <= clipped.l || clipped.b <= clipped.t) return null


  return clipped
}

export const midX = (box: Box) => (box.l + box.r) / 2

export const midY = (box: Box) => (box.t + box.b) / 2

export const isEmptyBox = (box: Box) => box.r - box.l < 0.5 && box.b - box.t < 0.5

export const round2 = (value: number) => Math.round(value * 100) / 100

type Band = { t: number; b: number }

// Lines of text from the rects of its glyph runs: a rect whose middle falls inside the band of a line is on that
// line, so a bigger or smaller word set on the same line (a bold number, a code span) never counts as another one.
export const lineCount = (rects: Band[]): number => {
  const bands: Band[] = []

  for (const rect of [...rects].sort((a, b) => a.t - b.t)) {
    const middle = (rect.t + rect.b) / 2
    const band = bands.at(-1)

    if (band !== undefined && middle >= band.t && middle <= band.b) {
      band.b = Math.max(band.b, rect.b)

      continue
    }

    bands.push({ t: rect.t, b: rect.b })
  }

  return bands.length
}

// A length in px from a computed value such as "12px"; anything else (auto, normal) is null.
export const readPx = (value: string): number | null => {
  if (!value.endsWith('px')) return null


  const number = Number.parseFloat(value)

  return Number.isFinite(number) ? number : null
}

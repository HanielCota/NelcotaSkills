// Draws the result on the page: green for aligned, amber for warn and optical, red for miss, with a legend.
// The layer lives in the top layer (a manual popover) inside its own shadow root, so page styles never touch it.

import type { Box } from './geometry.ts'
import type { CheckOutput, Mark, Summary } from './types.ts'
import { OVERLAY_ID } from './walk.ts'

// A tag sits above its box, never above the top of the page.
const TAG_HEIGHT = 16

const TONES: Record<Mark['tone'], string> = { ok: '#22c55e', warn: '#f59e0b', optical: '#f59e0b', miss: '#ef4444' }

const OVERLAY_CSS = `
  :host { all: initial; }
  .mark { position: absolute; box-sizing: border-box; border: 1.5px solid; }
  .mark.ok { border-width: 1px; opacity: .4; }
  .tag { position: absolute; transform: translateY(-100%); font: 600 11px/16px system-ui, sans-serif; padding: 0 4px; border-radius: 3px; white-space: nowrap; color: #0e0e10; }
  .tag.miss { color: #fff; }
  .guide { position: absolute; width: 0; border-left: 1px dashed #22c55e; opacity: .8; }
  .legend { position: absolute; transform: translate(-100%, -100%); display: flex; gap: 12px; align-items: center; white-space: nowrap; padding: 8px 12px; border-radius: 8px; background: rgba(14,14,16,.92); color: #ededf2; font: 500 12px/16px system-ui, sans-serif; box-shadow: 0 4px 16px rgba(0,0,0,.35); }
  .legend span { display: inline-flex; align-items: center; }
  .dot { display: inline-block; width: 8px; height: 8px; border-radius: 2px; margin-right: 6px; }
`

export const removeOverlay = () => {
  document.getElementById(OVERLAY_ID)?.remove()
}

const place = (el: HTMLElement, box: Box) => {
  el.style.left = `${String(box.l + window.scrollX)}px`
  el.style.top = `${String(box.t + window.scrollY)}px`
  el.style.width = `${String(Math.max(box.r - box.l, 1))}px`
  el.style.height = `${String(Math.max(box.b - box.t, 1))}px`
}

// The tag's top in page coordinates: clamped against the top of the page, not of the viewport,
// so on a scrolled page each tag stays by its own box.
export const tagTop = (boxTop: number, scrollY: number) => Math.max(boxTop + scrollY - 2, TAG_HEIGHT)

export type TagRect = { label: string; l: number; t: number; r: number; b: number }

const overlaps = (a: TagRect, b: TagRect) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b

const tagWidth = (label: string) => label.length * 7 + 10

// Avoids stacking tags on top of each other: drops duplicate labels at the same spot, nudges others right.
export const placeTag = (box: Box, label: string, scroll: { x: number; y: number }, placed: TagRect[]): { left: number; top: number } | null => {
  const width = tagWidth(label)
  const top = tagTop(box.t, scroll.y)
  let left = box.l + scroll.x

  for (let step = 0; step < 8; step += 1) {
    const rect: TagRect = { label, l: left, t: top - TAG_HEIGHT, r: left + width, b: top }
    const hit = placed.find((other) => overlaps(rect, other))

    if (hit === undefined) {
      placed.push(rect)

      return { left, top }
    }

    if (hit.label === label) return null

    left = hit.r + 2
  }

  return { left, top }
}

const markEl = (mark: Mark, label: string | null, placed: TagRect[]) => {
  const fragment = document.createDocumentFragment()
  const outline = document.createElement('div')

  outline.className = `mark ${mark.tone}`
  outline.style.borderColor = TONES[mark.tone]
  place(outline, mark.box)
  fragment.append(outline)

  if (label === null) return fragment


  const position = placeTag(mark.box, label, { x: window.scrollX, y: window.scrollY }, placed)

  if (position === null) return fragment


  const tag = document.createElement('div')

  tag.className = `tag ${mark.tone}`
  tag.textContent = label
  tag.style.background = TONES[mark.tone]
  tag.style.left = `${String(position.left)}px`
  tag.style.top = `${String(position.top)}px`
  fragment.append(tag)

  return fragment
}

const legendEl = (summary: Summary) => {
  const legend = document.createElement('div')
  const entries: [Mark['tone'], string][] = [
    ['ok', 'aligned'],
    ['warn', `warn / optical ${String(summary.warn + summary.optical)}`],
    ['miss', `miss ${String(summary.miss)}`],
  ]

  legend.className = 'legend'
  legend.style.left = `${String(window.scrollX + window.innerWidth - 16)}px`
  legend.style.top = `${String(window.scrollY + window.innerHeight - 16)}px`
  legend.append('inkline')

  for (const [tone, text] of entries) {
    const entry = document.createElement('span')
    const dot = document.createElement('span')

    dot.className = 'dot'
    dot.style.background = TONES[tone]
    entry.append(dot, text)
    legend.append(entry)
  }

  return legend
}

const hostEl = () => {
  const host = document.createElement('div')
  const root = document.documentElement

  host.id = OVERLAY_ID
  host.setAttribute('popover', 'manual')
  host.style.cssText = `position:absolute;inset:0 auto auto 0;margin:0;padding:0;border:0;background:transparent;overflow:visible;pointer-events:none;z-index:2147483647;width:${String(root.scrollWidth)}px;height:${String(root.scrollHeight)}px`

  return host
}

export const drawOverlay = (output: CheckOutput, labels: Map<number, string>, summary: Summary) => {
  removeOverlay()

  const host = hostEl()
  const shadow = host.attachShadow({ mode: 'open' })
  const style = document.createElement('style')

  style.textContent = OVERLAY_CSS
  shadow.append(style)

  for (const guide of output.guides) {
    const line = document.createElement('div')

    line.className = 'guide'
    place(line, { l: guide.x1, t: guide.y1, r: guide.x1, b: guide.y2 })
    shadow.append(line)
  }

  const placed: TagRect[] = []

  for (const mark of output.marks) {
    const id = mark.key === null ? null : (labels.get(mark.key) ?? null)

    shadow.append(markEl(mark, id, placed))
  }

  shadow.append(legendEl(summary))
  document.body.append(host)

  if (typeof host.showPopover === 'function') host.showPopover()
}

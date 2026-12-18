// The tab order drawn over the page for the screenshot: a numbered badge on every stop, a line between them,
// in pink where a stop has a finding.

import type { Box } from './types.ts'

type Mark = { n: number; box: Box; bad: boolean }

const OVERLAY_ID = 'nelcota-focus-overlay'
const GOOD = '#7CF5C8'
const BAD = '#FF9BB5'
const INK = '#0E0E10'
const BADGE = 22

const SVG_NS = 'http://www.w3.org/2000/svg'

const svgNode = (name: string, attributes: Record<string, string>) => {
  const node = document.createElementNS(SVG_NS, name)

  for (const [attribute, value] of Object.entries(attributes)) node.setAttribute(attribute, value)

  return node
}

const centerOf = (box: Box) => `${String(box.x + box.w / 2)},${String(box.y + box.h / 2)}`

const outlineOf = (mark: Mark) =>
  svgNode('rect', { x: String(mark.box.x - 3), y: String(mark.box.y - 3), width: String(mark.box.w + 6), height: String(mark.box.h + 6), rx: '5', fill: 'none', stroke: mark.bad ? BAD : GOOD, 'stroke-width': '2' })

const badgeOf = (mark: Mark) => {
  const group = svgNode('g', {})
  const x = Math.max(mark.box.x - BADGE / 2, 0)
  const y = Math.max(mark.box.y - BADGE / 2, 0)
  const label = svgNode('text', { x: String(x + BADGE / 2), y: String(y + BADGE / 2 + 4), 'text-anchor': 'middle', 'font-family': 'system-ui, sans-serif', 'font-size': '11', 'font-weight': '700', fill: INK })

  label.textContent = String(mark.n)
  group.append(svgNode('rect', { x: String(x), y: String(y), width: String(BADGE), height: String(BADGE), rx: String(BADGE / 2), fill: mark.bad ? BAD : GOOD }), label)

  return group
}

export const clearOverlay = () => document.getElementById(OVERLAY_ID)?.remove()

// What Tab never reaches gets no number: a dashed pink outline shows the gap in the order.
const missOf = (box: Box) =>
  svgNode('rect', { x: String(box.x - 3), y: String(box.y - 3), width: String(box.w + 6), height: String(box.h + 6), rx: '5', fill: 'none', stroke: BAD, 'stroke-width': '2', 'stroke-dasharray': '5 4' })

export const drawOverlay = (marks: Mark[], misses: Box[]) => {
  clearOverlay()

  const root = document.documentElement
  const svg = svgNode('svg', { id: OVERLAY_ID, width: String(root.scrollWidth), height: String(root.scrollHeight) })

  svg.setAttribute('style', 'position:absolute;left:0;top:0;pointer-events:none;z-index:2147483647;overflow:visible')
  svg.append(...misses.map(missOf))
  svg.append(svgNode('polyline', { points: marks.map((mark) => centerOf(mark.box)).join(' '), fill: 'none', stroke: GOOD, 'stroke-width': '1.5', 'stroke-dasharray': '4 4', opacity: '0.8' }))
  svg.append(...marks.map(outlineOf), ...marks.map(badgeOf))
  document.body.append(svg)
}

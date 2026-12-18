// The fields drawn over the page for the screenshot: a numbered outline on every field, pink where it has an issue,
// amber where it has only a warning, mint where nothing was found.

import { elementOf } from './registry.ts'

type Mark = { n: number; key: number; sev: 'issue' | 'warn' | null }

const FORMS_OVERLAY_ID = 'nelcota-forms-overlay'
const MARK_GOOD = '#7CF5C8'
const MARK_BAD = '#FF9BB5'
const MARK_WARN = '#FFC457'
const MARK_INK = '#0E0E10'
const MARK_BADGE = 20

const SVG_URI = 'http://www.w3.org/2000/svg'

const svgElement = (name: string, attributes: Record<string, string>) => {
  const node = document.createElementNS(SVG_URI, name)

  for (const [attribute, value] of Object.entries(attributes)) node.setAttribute(attribute, value)

  return node
}

const markColor = (mark: Mark) => {
  if (mark.sev === 'issue') return MARK_BAD


  return mark.sev === 'warn' ? MARK_WARN : MARK_GOOD
}

const markNodes = (mark: Mark) => {
  const el = elementOf(mark.key)

  if (el === null) return []


  const rect = el.getBoundingClientRect()
  const x = Math.round(rect.left + scrollX)
  const y = Math.round(rect.top + scrollY)
  const color = markColor(mark)
  const outline = svgElement('rect', { x: String(x - 3), y: String(y - 3), width: String(rect.width + 6), height: String(rect.height + 6), rx: '6', fill: 'none', stroke: color, 'stroke-width': '2' })
  const badgeX = Math.max(x + rect.width - MARK_BADGE / 2, 0)
  const badgeY = Math.max(y - MARK_BADGE / 2, 0)
  const badge = svgElement('rect', { x: String(badgeX), y: String(badgeY), width: String(MARK_BADGE), height: String(MARK_BADGE), rx: String(MARK_BADGE / 2), fill: color })
  const label = svgElement('text', { x: String(badgeX + MARK_BADGE / 2), y: String(badgeY + MARK_BADGE / 2 + 4), 'text-anchor': 'middle', 'font-family': 'system-ui, sans-serif', 'font-size': '11', 'font-weight': '700', fill: MARK_INK })

  label.textContent = String(mark.n)

  return [outline, badge, label]
}

export const clearMarks = () => document.getElementById(FORMS_OVERLAY_ID)?.remove()

export const drawMarks = (marks: Mark[]) => {
  clearMarks()

  const root = document.documentElement
  const svg = svgElement('svg', { id: FORMS_OVERLAY_ID, width: String(root.scrollWidth), height: String(root.scrollHeight) })

  svg.setAttribute('style', 'position:absolute;left:0;top:0;pointer-events:none;z-index:2147483647;overflow:visible')
  svg.append(...marks.flatMap(markNodes))
  document.body.append(svg)
}

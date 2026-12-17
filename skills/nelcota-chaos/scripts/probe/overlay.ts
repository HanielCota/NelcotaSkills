// Draws the findings on the page for the screenshot: a box per broken element, colored by severity, tagged with
// its group id, and a legend. The layer is a manual popover in its own shadow root, so page styles never touch it.

import type { Mark } from './group.ts'
import type { Box, Severity } from './types.ts'
import { OVERLAY_ID } from './walk.ts'

const TAG_HEIGHT = 16
const MAX_MARKS = 200

const TONES: Record<Severity, string> = { critical: '#e5484d', major: '#f76b15', warning: '#ffc53d' }

const OVERLAY_CSS = `
  :host { all: initial; }
  .mark { position: absolute; box-sizing: border-box; border: 2px solid; border-radius: 2px; }
  .mark.warning { border-style: dashed; }
  .tag { position: absolute; transform: translateY(-100%); font: 700 11px/16px system-ui, sans-serif; padding: 0 5px; border-radius: 3px; white-space: nowrap; color: #0e0e10; }
  .legend { position: absolute; transform: translate(-100%, -100%); display: flex; gap: 12px; align-items: center; white-space: nowrap; padding: 8px 12px; border-radius: 8px; background: rgba(14,14,16,.92); color: #ededf2; font: 500 12px/16px system-ui, sans-serif; }
  .dot { display: inline-block; width: 8px; height: 8px; border-radius: 2px; margin-right: 6px; }
`

export const removeOverlay = () => {
  document.getElementById(OVERLAY_ID)?.remove()
}

const place = (el: HTMLElement, box: Box) => {
  el.style.left = `${String(box.l)}px`
  el.style.top = `${String(box.t)}px`
  el.style.width = `${String(Math.max(box.r - box.l, 2))}px`
  el.style.height = `${String(Math.max(box.b - box.t, 2))}px`
}

const markEl = (mark: Mark, label: string | null) => {
  const fragment = document.createDocumentFragment()
  const outline = document.createElement('div')

  outline.className = `mark ${mark.sev}`
  outline.style.borderColor = TONES[mark.sev]
  place(outline, mark.box)
  fragment.append(outline)

  if (label === null) return fragment


  const tag = document.createElement('div')

  tag.className = 'tag'
  tag.textContent = label
  tag.style.background = TONES[mark.sev]
  tag.style.left = `${String(mark.box.l)}px`
  tag.style.top = `${String(Math.max(mark.box.t - 2, TAG_HEIGHT))}px`
  fragment.append(tag)

  return fragment
}

const legendEl = (title: string, marks: readonly Mark[], counts?: Readonly<Record<Severity, number>>) => {
  const legend = document.createElement('div')

  legend.className = 'legend'
  legend.style.left = `${String(window.scrollX + window.innerWidth - 16)}px`
  legend.style.top = `${String(window.scrollY + window.innerHeight - 16)}px`
  legend.append(title)

  for (const sev of ['critical', 'major', 'warning'] as const) {
    const entry = document.createElement('span')
    const dot = document.createElement('span')
    const count = counts === undefined ? new Set(marks.filter((mark) => mark.sev === sev).map((mark) => mark.key)).size : counts[sev]

    dot.className = 'dot'
    dot.style.background = TONES[sev]
    entry.append(dot, `${sev} ${String(count)}`)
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

// One tag per group and place: the first mark of a group carries its id, the rest only their outline.
export const drawOverlay = (marks: readonly Mark[], labels: Readonly<Record<string, string>>, title: string, counts?: Readonly<Record<Severity, number>>) => {
  removeOverlay()

  const host = hostEl()
  const shadow = host.attachShadow({ mode: 'open' })
  const style = document.createElement('style')
  const tagged = new Set<string>()

  style.textContent = OVERLAY_CSS
  shadow.append(style)

  for (const mark of marks.slice(0, MAX_MARKS)) {
    const label = tagged.has(mark.key) ? null : (labels[mark.key] ?? null)

    tagged.add(mark.key)
    shadow.append(markEl(mark, label))
  }

  shadow.append(legendEl(title, marks, counts))

  const mount = document.querySelector('body') ?? document.documentElement

  mount.append(host)
  host.showPopover()
}

// Layer stress: open each menu, popover and disclosure (the configured ones, then buttons that declare a popup),
// check that no overflow container cuts it, scroll its container and check again. The CLI clicks with real input
// events between openTrigger() and checkPopup(); findings wait here until the next measure.

import { popupClip } from '../probe/clip.ts'
import { elementBox, toPage } from '../probe/geometry.ts'
import { keyOf, type Finding } from '../probe/group.ts'
import type { Point } from '../probe/types.ts'
import { closestSafe, composedParent, ignoreSelector } from '../probe/walk.ts'

const AUTO_TRIGGERS = 'button[aria-haspopup]:not([aria-haspopup="false"]), [role="button"][aria-haspopup]:not([aria-haspopup="false"]), button[popovertarget], details > summary, button[aria-expanded="false"][aria-controls]'
const OPEN_LAYERS = '[role="menu"], [role="listbox"], [role="dialog"], [role="tooltip"], :popover-open'
const MAX_TRIGGERS = 6
const SCROLL_STEP = 120

const popupState: { triggers: Element[]; findings: Finding[] } = { triggers: [], findings: [] }

const safeAll = (selector: string) => {
  try {
    return [...document.querySelectorAll(selector)]
  } catch {
    return []
  }
}

const isShown = (el: Element) => el.checkVisibility({ opacityProperty: true, visibilityProperty: true })

export const listTriggers = (selectors: readonly string[], ignore: readonly string[]) => {
  const skip = ignoreSelector(ignore)
  const found = [...selectors.flatMap(safeAll), ...safeAll(AUTO_TRIGGERS)].filter((el) => isShown(el) && closestSafe(el, skip) === null)

  popupState.triggers = [...new Set(found)].slice(0, MAX_TRIGGERS)
  popupState.findings = []

  return popupState.triggers.length
}

export const openTrigger = (index: number): Point | null => {
  const trigger = popupState.triggers[index]

  if (trigger === undefined || !trigger.isConnected) return null


  trigger.scrollIntoView({ block: 'center', inline: 'nearest' })

  const box = elementBox(trigger)

  return { x: (box.l + box.r) / 2, y: (box.t + box.b) / 2 }
}

const byId = (id: string | null) => (id === null || id === '' ? null : document.getElementById(id))

const popupOf = (trigger: Element) => {
  const controlled = byId(trigger.getAttribute('aria-controls')) ?? byId(trigger.getAttribute('popovertarget'))

  if (controlled !== null) return controlled

  if (trigger.localName === 'summary') return trigger.parentElement


  return safeAll(OPEN_LAYERS).filter((el) => isShown(el) && !el.contains(trigger)).at(-1) ?? null
}

const offscreenFinding = (popup: Element): Finding | null => {
  const box = elementBox(popup)
  const width = document.documentElement.clientWidth

  if (box.r <= width + 1 && box.l >= -1) return null


  return { kind: 'clipped-overlay', sev: 'major', el: popup, box, cause: { kind: 'offscreen-position', el: popup, prop: 'inset', is: `${String(Math.round(box.l))}px → ${String(Math.round(box.r))}px of ${String(width)}px` } }
}

const scrollerOf = (el: Element) => {
  let current = composedParent(el)

  while (current !== null && current !== document.body) {
    const style = getComputedStyle(current)

    if (/auto|scroll/.test(style.overflowY) && current.scrollHeight > current.clientHeight) return current

    current = composedParent(current)
  }

  return null
}

// Scrolling the container a popup lives in is where cut menus show up.
const afterScroll = (trigger: Element, popup: Element) => {
  const scroller = scrollerOf(trigger)
  const target = scroller ?? document.scrollingElement ?? document.documentElement
  const before = target.scrollTop

  target.scrollTop = before + SCROLL_STEP

  const found = popupClip(popup)
  const kept = found === null ? null : { ...found, page: toPage(found.box) }

  target.scrollTop = before

  return kept
}

const addFinding = (finding: Finding | null) => {
  if (finding === null || popupState.findings.some((known) => keyOf(known.cause) === keyOf(finding.cause))) return 0


  // Measured now, drawn after the CLI has scrolled to other triggers: the box is kept in page coordinates.
  popupState.findings.push({ ...finding, page: finding.page ?? toPage(finding.box) })

  return 1
}

export const checkPopup = (index: number) => {
  const trigger = popupState.triggers[index]
  const popup = trigger === undefined ? null : popupOf(trigger)

  if (trigger === undefined || popup === null || !isShown(popup)) return 0


  return [popupClip(popup), offscreenFinding(popup), afterScroll(trigger, popup)].reduce((total, finding) => total + addFinding(finding), 0)
}

export const isTriggerOpen = (index: number) => {
  const trigger = popupState.triggers[index]

  return trigger !== undefined && (trigger.getAttribute('aria-expanded') === 'true' || trigger.parentElement?.hasAttribute('open') === true)
}

export const takePopupFindings = () => {
  const findings = popupState.findings

  popupState.findings = []

  return findings
}

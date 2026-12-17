// Silent clipping: text cut by an overflow: hidden or clip box, with no ellipsis or line clamp to say so.
// Text belongs to its nearest clipping ancestor only, so a .truncate span inside a card is judged once, by itself.
// Ellipsis on non-critical text is a choice and passes; on money, alerts and errors it hides what matters.

import { heightCause } from './cause.ts'
import { elementBox, paddingBox, TOLERANCE, unionOf } from './geometry.ts'
import type { Finding } from './group.ts'
import { foldDown, pushTo } from './memo.ts'
import type { Box } from './types.ts'
import { boxOfText, composedParent, isVisuallyHidden, styleOf, type PageModel } from './walk.ts'

const MONEY = /(?:R\$|US\$|\$|€|£|¥)\s?-?\d|\d[\d.,\s]*\s?(?:€|USD|BRL|EUR|GBP)\b/
const CRITICAL = '[role="alert"], [role="status"], [aria-live]:not([aria-live="off"]), [aria-invalid="true"], [class*="error"], [class*="alert"], [class*="price"], [class*="amount"], [class*="balance"], [class*="total"]'

const isClipping = (value: string) => value === 'hidden' || value === 'clip'

// Overflow does not apply to inline boxes, whatever the computed value says, and display: contents has no box:
// their client size is 0, so measuring them as clips would cut every letter.
const hasOwnBox = (style: CSSStyleDeclaration) => style.display !== 'inline' && style.display !== 'contents'

export const clips = (style: CSSStyleDeclaration) => hasOwnBox(style) && (style.overflowX !== 'visible' || style.overflowY !== 'visible')

const isCritical = (el: Element) => MONEY.test(el.textContent) || el.closest(CRITICAL) !== null

const hasDescribedBy = (el: Element) => {
  const ids = (el.getAttribute('aria-describedby') ?? '').trim().split(/\s+/).filter((id) => id !== '')

  return ids.some((id) => (document.getElementById(id)?.textContent.trim() ?? '') !== '')
}

const hasOwnTooltip = (el: Element) => (el.getAttribute('title')?.trim() ?? '') !== '' || hasDescribedBy(el)

// An accessible tooltip (title or aria-describedby) on the element or its parent exposes the full value.
const hasTooltip = (el: Element) => hasOwnTooltip(el) || (el.parentElement !== null && hasOwnTooltip(el.parentElement))

// The nearest box, from an element up to body, that clips or scrolls: the element's own answer or its parent's.
const clipperStep = (model: PageModel) => (el: Element, above: Element | null) => {
  if (el === document.body) return null


  return clips(styleOf(model, el)) ? el : above
}

// Text belongs to the nearest box that clips or scrolls it. Each element is asked once, however many texts share it.
const inkByClipper = (model: PageModel) => {
  const ink = new Map<Element, Box[]>()
  const clippers = new Map<Element, Element | null>()
  const fold = { root: null, step: clipperStep(model) }

  for (const node of model.texts) {
    const clipper = foldDown(node.parentElement, composedParent, clippers, fold)
    const box = clipper === null ? null : boxOfText(model, node)

    if (clipper === null || box === null) continue

    pushTo(ink, clipper, box)
  }

  return ink
}

const overflowOf = (ink: Box, box: Box) => ({
  x: Math.max(ink.r - box.r, box.l - ink.l, 0),
  y: Math.max(ink.b - box.b, box.t - ink.t, 0),
})

const truncatedFinding = (el: Element, cause: { prop: string; is: string }, metric: number): Finding => ({
  kind: 'truncated-critical',
  sev: 'major',
  el,
  box: elementBox(el),
  cause: { kind: 'critical-truncated', el, ...cause },
  metric,
})

const inlineFinding = (el: Element, style: CSSStyleDeclaration, metric: number): Finding | null => {
  if (style.textOverflow === 'ellipsis') return isCritical(el) && !hasTooltip(el) ? truncatedFinding(el, { prop: 'text-overflow', is: style.textOverflow }, metric) : null


  return { kind: 'clipped-text', sev: 'major', el, box: elementBox(el), cause: { kind: 'clip-without-ellipsis', el, prop: 'overflow-x', is: style.overflowX }, metric }
}

const blockFinding = (model: PageModel, el: Element, style: CSSStyleDeclaration, metric: number): Finding | null => {
  const isClamped = style.webkitLineClamp !== 'none' && style.webkitLineClamp !== ''

  if (isClamped) return isCritical(el) && !hasTooltip(el) ? truncatedFinding(el, { prop: '-webkit-line-clamp', is: style.webkitLineClamp }, metric) : null


  const cause = heightCause(model, el) ?? { kind: 'fixed-height' as const, el, prop: 'height', is: style.height }

  return { kind: 'clipped-text', sev: 'major', el, box: elementBox(el), cause, metric }
}

export const isRoot = (el: Element) => el === document.body || el === document.documentElement

const isAudited = (model: PageModel, el: Element) => !isRoot(el) && model.visible.has(el) && !isVisuallyHidden(model, el)

const clipFindings = (model: PageModel, el: Element, style: CSSStyleDeclaration, overflow: { x: number; y: number }) => {
  const inline = isClipping(style.overflowX) && overflow.x > TOLERANCE ? inlineFinding(el, style, overflow.x) : null
  const block = isClipping(style.overflowY) && overflow.y > TOLERANCE ? blockFinding(model, el, style, overflow.y) : null

  return [inline, block].filter((finding) => finding !== null)
}

export const findClipping = (model: PageModel): Finding[] => {
  const findings: Finding[] = []

  for (const [el, boxes] of inkByClipper(model)) {
    const style = styleOf(model, el)
    const ink = isAudited(model, el) ? unionOf(boxes) : null

    if (ink !== null) findings.push(...clipFindings(model, el, style, overflowOf(ink, paddingBox(el))))
  }

  return findings
}

// The box that establishes an absolute or fixed element's position: only it and its ancestors can clip it.
const containingBlock = (el: Element, style: CSSStyleDeclaration) => {
  let current = composedParent(el)

  while (current !== null && current !== document.body) {
    const parentStyle = getComputedStyle(current)
    const isContaining = parentStyle.transform !== 'none' || parentStyle.contain.includes('paint') || parentStyle.filter !== 'none'

    if (isContaining || (style.position === 'absolute' && parentStyle.position !== 'static')) return current

    current = composedParent(current)
  }

  return null
}

const firstClipAncestor = (popup: Element, style: CSSStyleDeclaration) => {
  const start = style.position === 'absolute' || style.position === 'fixed' ? containingBlock(popup, style) : composedParent(popup)

  if (start === null) return null


  let current: Element | null = start

  while (current !== null && current !== document.body) {
    if (clips(getComputedStyle(current))) return current

    current = composedParent(current)
  }

  return null
}

const isTopLayer = (el: Element) => el.closest(':popover-open, :modal') !== null

// A popup cut by an overflow container it lives in: the menu opens, but its options are out of reach.
export const popupClip = (popup: Element): Finding | null => {
  const style = getComputedStyle(popup)

  if (isTopLayer(popup)) return null


  const ancestor = firstClipAncestor(popup, style)

  if (ancestor === null) return null


  const box = elementBox(popup)
  const overflow = overflowOf(box, paddingBox(ancestor))
  const metric = Math.max(overflow.x, overflow.y)

  if (metric <= 2) return null


  const ancestorStyle = getComputedStyle(ancestor)

  return { kind: 'clipped-overlay', sev: 'major', el: popup, box, cause: { kind: 'ancestor-clip', el: ancestor, prop: 'overflow', is: `${ancestorStyle.overflowX} ${ancestorStyle.overflowY}` }, metric }
}

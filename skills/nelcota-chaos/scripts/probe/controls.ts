// Controls under stress: a button, tab, nav link or badge whose label breaks onto a second line, and touch
// targets too small to hit. WCAG 2.5.8 (AA) asks 24×24px or 24px of spacing.

import { centerOf, countLines, distanceTo, elementBox, heightOf, textRects, widthOf } from './geometry.ts'
import type { Finding } from './group.ts'
import type { Box } from './types.ts'
import { composedChildren, composedParent, containsComposed, styleOf, type PageModel } from './walk.ts'

const CONTROLS = 'button, [role="button"], [role="tab"], [role="menuitem"], nav a, [role="navigation"] a, [role="tablist"] a, [class*="badge"], [class*="chip"], [class*="pill"], [data-badge]'
const TARGETS = 'a[href], button, input:not([type="hidden"]), select, textarea, summary, [role="button"], [role="link"], [role="tab"], [role="menuitem"], [role="checkbox"], [role="switch"], [role="radio"], [tabindex]:not([tabindex="-1"])'

export const MIN_TARGET = 24

// A control laid out as a block (a card-like button with a title and a description) wraps on purpose.
const isMultiBlock = (el: Element, model: PageModel) =>
  [...el.querySelectorAll('*')].some((child) => {
    const style = styleOf(model, child)

    return style.display === 'block' || style.display === 'grid' || style.display === 'list-item' || style.flexDirection.startsWith('column')
  })

// The row a control lives in: the nearest flex or grid container with more than one item.
const rowOf = (el: Element, model: PageModel) => {
  let current = composedParent(el)

  for (let level = 0; level < 3 && current !== null && current !== document.body; level += 1) {
    const style = styleOf(model, current)

    if ((style.display.includes('flex') || style.display.includes('grid')) && composedChildren(current).length > 1) return current

    current = composedParent(current)
  }

  return composedParent(el) ?? el
}

const wrapFinding = (el: Element, model: PageModel): Finding | null => {
  const rects = model.texts.filter((node) => containsComposed(el, node)).flatMap(textRects)
  const lines = countLines(rects)

  if (lines < 2 || isMultiBlock(el, model)) return null


  const row = rowOf(el, model)

  return { kind: 'wrapped-control', sev: 'major', el, box: elementBox(el), cause: { kind: 'wrapping-control', el: row, prop: 'flex-wrap', is: styleOf(model, row).flexWrap }, metric: lines, note: `${String(lines)} lines` }
}

export const findWrappedControls = (model: PageModel): Finding[] =>
  [...model.visible].filter((el) => el.matches(CONTROLS)).flatMap((el) => wrapFinding(el, model) ?? [])

// A link inside a sentence is exempt: its size comes from the line of text around it.
const isInlineLink = (el: Element, model: PageModel) =>
  el.localName === 'a' &&
  styleOf(model, el).display === 'inline' &&
  [...(el.parentElement?.childNodes ?? [])].some((node) => node instanceof Text && node.data.trim() !== '')

const isLabelled = (el: Element) => el.matches('input[type="checkbox"], input[type="radio"]') && (el.closest('label') !== null || (el.id !== '' && document.querySelector(`label[for="${CSS.escape(el.id)}"]`) !== null))

const isDisabled = (el: Element) => el.matches(':disabled') || el.closest('[aria-disabled="true"], [inert]') !== null

type Target = { el: Element; box: Box }

const targetsOf = (model: PageModel): Target[] => {
  const candidates = [...model.visible].filter((el) => el.matches(TARGETS) && !isDisabled(el) && !isInlineLink(el, model) && !isLabelled(el))
  // The outermost target counts: a button inside a link is one thing to hit.
  const outer = candidates.filter((el) => !candidates.some((other) => other !== el && other.contains(el)))

  return outer.map((el) => ({ el, box: elementBox(el) })).filter((target) => widthOf(target.box) > 0 && heightOf(target.box) > 0)
}

const isUndersized = (box: Box, size: number) => widthOf(box) < size || heightOf(box) < size

// The spacing exception: a 24px circle centred on the target touches no other target and no other small target's circle.
const hasSpacing = (target: Target, targets: readonly Target[]) =>
  targets.every((other) => {
    if (other === target) return true


    const center = centerOf(target.box)

    if (distanceTo(center, other.box) < MIN_TARGET / 2) return false


    const otherCenter = centerOf(other.box)

    return !isUndersized(other.box, MIN_TARGET) || Math.hypot(center.x - otherCenter.x, center.y - otherCenter.y) >= MIN_TARGET
  })

// Only WCAG 2.5.8 (AA) fails: a 40px button is fine, and flagging everything under 44px buries the real misses.
const targetFinding = (target: Target, targets: readonly Target[]): Finding | null => {
  if (!isUndersized(target.box, MIN_TARGET) || hasSpacing(target, targets)) return null


  const [width, height] = [widthOf(target.box), heightOf(target.box)]
  const size = `${String(Math.round(width))}×${String(Math.round(height))}`

  return { kind: 'small-target', sev: 'major', el: target.el, box: target.box, cause: { kind: 'small-target', el: target.el, prop: width < MIN_TARGET ? 'width' : 'height', is: size }, metric: Math.min(width, height) }
}

export const findSmallTargets = (model: PageModel): Finding[] => {
  const targets = targetsOf(model)

  return targets.flatMap((target) => targetFinding(target, targets) ?? [])
}

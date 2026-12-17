// Collisions: the ink of one element runs into another's (text over an icon, a label under a badge).
// Overlap on purpose is skipped: absolutely positioned or transformed layers, negative margins (avatar stacks),
// sticky and fixed bars, decorative layers and anything in the top layer.

import { escapeCause, layoutCause, spillCause, type CauseRef } from './cause.ts'
import { clips, isRoot } from './clip.ts'
import { elementBox, heightOf, intersectionOf, paddingBox, textBox, TOLERANCE, unionOf, widthOf } from './geometry.ts'
import type { Finding } from './group.ts'
import type { Box } from './types.ts'
import { ancestorsOf, commonAncestor, composedParent, isPositioned, styleOf, type PageModel } from './walk.ts'

type Ink = { el: Element; box: Box }

const MEDIA = 'img, svg, video, canvas, input:not([type="hidden"]), select, textarea'
const LAYER = '[role="dialog"], [role="menu"], [role="listbox"], [role="tooltip"], dialog, [popover]'
const MIN_OVERLAP = 2
// Tight line-height lets glyph boxes of stacked lines touch: a real collision covers much more of the smaller box.
const MIN_SHARE = 0.4
const MAX_FINDINGS = 40

const UNCLIPPED: Box = { l: -Infinity, t: -Infinity, r: Infinity, b: Infinity }

// What the overflow clips of the element and its ancestors leave visible; null when they hide it all.
// The walk stops at body, like the clipping check: overflow there clips the viewport, and html's client box is
// only the first screen, so it would drop everything below the fold.
const visibleArea = (model: PageModel, el: Element): Box | null => {
  let area: Box | null = UNCLIPPED

  for (let current: Element | null = el; current !== null && area !== null && !isRoot(current); current = composedParent(current)) {
    if (clips(styleOf(model, current))) area = intersectionOf(area, paddingBox(current))
  }

  return area
}

// Text cut off by an overflow clip is a clipping finding, not a collision: only the ink that shows counts.
const visibleInk = (model: PageModel, el: Element, boxes: readonly Box[]): Ink[] => {
  const box = unionOf(boxes)
  const area = box === null ? null : visibleArea(model, el)
  const shown = box === null || area === null ? null : intersectionOf(box, area)

  return shown === null ? [] : [{ el, box: shown }]
}

const inkOf = (model: PageModel): Ink[] => {
  const byParent = new Map<Element, Box[]>()

  for (const node of model.texts) {
    const box = textBox(node)

    if (box !== null && node.parentElement !== null) byParent.set(node.parentElement, [...(byParent.get(node.parentElement) ?? []), box])
  }

  const texts = [...byParent].flatMap(([el, boxes]) => visibleInk(model, el, boxes))
  const media = [...model.visible].filter((el) => el.matches(MEDIA) && (el.parentElement?.closest('svg') ?? null) === null).map((el) => ({ el, box: elementBox(el) }))

  return [...texts, ...media].filter((ink) => widthOf(ink.box) > 1 && heightOf(ink.box) > 1)
}

const isDeliberateLayer = (el: Element, style: CSSStyleDeclaration) =>
  isPositioned(style) ||
  style.transform !== 'none' ||
  style.marginLeft.startsWith('-') ||
  style.marginTop.startsWith('-') ||
  style.marginRight.startsWith('-') ||
  style.pointerEvents === 'none' ||
  el.getAttribute('aria-hidden') === 'true' ||
  el.matches(LAYER)

const isDeliberate = (model: PageModel, a: Element, b: Element) => {
  const common = commonAncestor(a, b)

  if (common === null) return true


  const chain = [...ancestorsOf(a, common), ...ancestorsOf(b, common)]

  return chain.some((el) => isDeliberateLayer(el, styleOf(model, el)))
}

const isNested = (a: Element, b: Element) => a.contains(b) || b.contains(a)

const overlapOf = (a: Box, b: Box) => {
  const box = intersectionOf(a, b)

  if (box === null || widthOf(box) <= MIN_OVERLAP || heightOf(box) <= MIN_OVERLAP) return null


  return heightOf(box) >= Math.min(heightOf(a), heightOf(b)) * MIN_SHARE ? box : null
}

// How far an element's ink runs past its own box, and on which axis.
const spillOf = (ink: Ink) => {
  const own = elementBox(ink.el)
  const x = Math.max(ink.box.r - own.r, own.l - ink.box.l, 0)
  const y = Math.max(ink.box.b - own.b, own.t - ink.box.t, 0)

  return { x, y, size: Math.max(x, y) }
}

const escapes = (el: Element, parent: Element) => {
  const [own, outer] = [elementBox(el), elementBox(parent)]

  return own.r > outer.r + TOLERANCE || own.l < outer.l - TOLERANCE
}

// The innermost box, between the element and the common ancestor, that is wider than its parent lets it be.
const escaperOf = (el: Element, common: Element) => {
  for (let current: Element | null = el; current !== null && current !== common; current = composedParent(current)) {
    const parent = composedParent(current)

    if (parent !== null && escapes(current, parent)) return current
  }

  return null
}

type Blame = { invader: Element; cause: CauseRef }

const spillBlame = (a: Ink, b: Ink): Blame | null => {
  const [spillA, spillB] = [spillOf(a), spillOf(b)]
  const invader = spillA.size >= spillB.size ? { ink: a, spill: spillA } : { ink: b, spill: spillB }

  if (invader.spill.size <= 1) return null


  return { invader: invader.ink.el, cause: spillCause(invader.ink.el, invader.spill.x >= invader.spill.y ? 'x' : 'y') }
}

// The element whose ink left its own box invades; then a box that left its parent; else the layout overlaps them.
const causeOf = (a: Ink, b: Ink): Blame => {
  const spilled = spillBlame(a, b)

  if (spilled !== null) return spilled


  const common = commonAncestor(a.el, b.el) ?? a.el
  const escaper = escaperOf(a.el, common) ?? escaperOf(b.el, common)

  if (escaper !== null) return { invader: escaper, cause: escapeCause(escaper) }


  return { invader: a.el, cause: layoutCause(common) ?? { kind: 'overlap', el: composedParent(a.el) ?? common } }
}

const candidatesAfter = (inks: readonly Ink[], index: number) => {
  const a = inks[index]
  const found: Ink[] = []

  for (let next = index + 1; a !== undefined && next < inks.length; next += 1) {
    const b = inks[next]

    if (b === undefined || b.box.t >= a.box.b) break

    found.push(b)
  }

  return found
}

const collide = (model: PageModel, a: Ink, b: Ink): Finding | null => {
  const box = overlapOf(a.box, b.box)

  if (box === null || isNested(a.el, b.el) || isDeliberate(model, a.el, b.el)) return null


  const { invader, cause } = causeOf(a, b)

  return { kind: 'collision', sev: 'major', el: invader, box, cause, metric: widthOf(box) }
}

export const findCollisions = (model: PageModel): Finding[] => {
  const inks = inkOf(model).sort((x, y) => x.box.t - y.box.t)
  const findings: Finding[] = []

  for (const [index, a] of inks.entries()) {
    if (findings.length >= MAX_FINDINGS) break

    const hits = candidatesAfter(inks, index).map((b) => collide(model, a, b))

    findings.push(...hits.filter((hit) => hit !== null))
  }

  return findings
}

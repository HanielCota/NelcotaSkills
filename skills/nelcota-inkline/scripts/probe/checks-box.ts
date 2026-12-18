// Box axis: an icon inside its own square button, avatar or tile, by its frame and then by its ink.

import { culpritOf, type Culprit } from './cause.ts'
import { makeFinding } from './finding.ts'
import { midX, midY, round2, toBox } from './geometry.ts'
import { iconFrame, paintedShapes, svgCentroid, svgInk } from './ink.ts'
import { visibleIconsIn } from './items.ts'
import { describe, signature } from './selector.ts'
import { classify } from './truth.ts'
import type { CheckContext, CheckOutput, Severity } from './types.ts'

const axisOffset = (point: { x: number; y: number }, center: { x: number; y: number }, isX: boolean) => (isX ? point.x - center.x : point.y - center.y)

// The larger of the two offsets, and whether it is horizontal: each axis has its own causes.
const larger = (dx: number, dy: number) => (Math.abs(dx) >= Math.abs(dy) ? { delta: dx, isX: true } : { delta: dy, isX: false })

// Two opposite sides of one element that differ: the larger one pushes the icon away from it.
const unevenSides = (el: Element, sides: [string, string], delta: number, base: number | null) => {
  const style = getComputedStyle(el)
  const first = style.getPropertyValue(sides[0])
  const second = style.getPropertyValue(sides[1])
  const diff = Number.parseFloat(first) - Number.parseFloat(second)

  if (diff > 0 && delta > 0) return culpritOf(el, sides[0], second, base)

  if (diff < 0 && delta < 0) return culpritOf(el, sides[1], first, base)


  return null
}

const isCenter = (value: string) => value === 'center' || value.endsWith(' center')

type Alignment = { isCentered: boolean; prop: string }

// What centers the icon on one axis. In a flex row the main axis is horizontal (justify-content) and the cross
// axis vertical (align-items or the icon's align-self); a column swaps them. A grid centers by its tracks
// (justify-content, align-content), its items (justify-items, align-items) or the icon itself (justify-self, align-self).
const flexAlignment = (box: CSSStyleDeclaration, icon: CSSStyleDeclaration, isX: boolean): Alignment => {
  const isMain = isX === box.flexDirection.startsWith('row')

  if (isMain) return { isCentered: isCenter(box.justifyContent), prop: 'justify-content' }


  return { isCentered: isCenter(box.alignItems) || isCenter(icon.alignSelf), prop: 'align-items' }
}

const gridAlignment = (box: CSSStyleDeclaration, icon: CSSStyleDeclaration, isX: boolean): Alignment => {
  const values = isX ? [box.justifyContent, box.justifyItems, icon.justifySelf] : [box.alignContent, box.alignItems, icon.alignSelf]

  return { isCentered: values.some(isCenter), prop: isX ? 'justify-items' : 'align-items' }
}

const alignmentOf = (box: Element, icon: Element, isX: boolean): Alignment | null => {
  const style = getComputedStyle(box)
  const iconStyle = getComputedStyle(icon)

  if (style.display.endsWith('flex')) return flexAlignment(style, iconStyle, isX)

  if (style.display.endsWith('grid')) return gridAlignment(style, iconStyle, isX)


  return null
}

// The box's own padding, then the icon's own margins, then the alignment that should center it, then, for an
// inline icon on the vertical axis, its vertical-align. A box that centers the icon is never blamed for it.
const sidesOf = (prop: 'padding' | 'margin', isX: boolean): [string, string] => (isX ? [`${prop}-left`, `${prop}-right`] : [`${prop}-top`, `${prop}-bottom`])

const alignmentCause = (box: Element, icon: Element, isX: boolean, base: number | null) => {
  const alignment = alignmentOf(box, icon, isX)

  if (alignment === null || alignment.isCentered) return null


  return culpritOf(box, alignment.prop, 'center', base)
}

const boxCause = (box: Element, icon: Element, offset: { delta: number; isX: boolean }, base: number | null): Culprit | null => {
  const { delta, isX } = offset
  const uneven = unevenSides(box, sidesOf('padding', isX), delta, base) ?? unevenSides(icon, sidesOf('margin', isX), delta, base)

  if (uneven !== null) return uneven

  const alignment = alignmentCause(box, icon, isX, base)

  if (alignment !== null) return alignment

  if (isX || getComputedStyle(icon).display !== 'inline') return null


  return culpritOf(icon, 'vertical-align', 'middle', base)
}

// Optical when the glyph's mass sits centered while its ink does not. With no centroid (a <use> sprite, an image)
// the optical test cannot run: the ink verdict stands and no centroid is quoted.
export const inkVerdict = (sev: Severity, delta: number, offset: number | null, subpixel: number): { sev: Severity; is: string } => {
  const ink = `ink ${String(round2(delta))}px`

  if (offset === null) return { sev, is: ink }


  const isOptical = Math.abs(offset) <= subpixel + 0.5 && Math.abs(offset) < Math.abs(delta) / 2

  return { sev: isOptical ? 'optical' : sev, is: `${ink}, centroid ${String(round2(offset))}px` }
}

// Ink off-center while the frame is centered: legitimate when the glyph's mass (centroid) is the part centered.
const inkFinding = (icon: SVGSVGElement, center: { x: number; y: number }, context: CheckContext): { sev: Severity; delta: number; is: string } | null => {
  const shapes = paintedShapes(icon)
  const ink = svgInk(icon, shapes)

  if (ink === null) return null


  const { delta, isX } = larger(midX(ink) - center.x, midY(ink) - center.y)
  const sev = classify(delta, context.options.subpixel, context.options.miss)

  if (sev === null) return null


  // The glyph's mass is compared on the same axis the ink is off on.
  const centroid = svgCentroid(icon, shapes)

  return { ...inkVerdict(sev, delta, centroid === null ? null : axisOffset(centroid, center, isX), context.options.subpixel), delta }
}

const checkBox = (box: Element, context: CheckContext, output: CheckOutput) => {
  const [icon] = visibleIconsIn(box)

  if (icon === undefined) return


  const rect = toBox(box.getBoundingClientRect())
  const center = { x: midX(rect), y: midY(rect) }
  const frame = iconFrame(icon)
  const { delta, isX } = larger(midX(frame) - center.x, midY(frame) - center.y)
  const sev = classify(delta, context.options.subpixel, context.options.miss)

  if (sev !== null) {
    const culprit = boxCause(box, icon, { delta, isX }, context.scale.base)

    output.findings.push(makeFinding({ axis: 'box-center', sev, delta, el: icon, size: 1, culprit, hint: null }, context))
    output.marks.push({ box: frame, tone: sev, key: context.keyOf(icon) })

    return
  }

  const ink = icon instanceof SVGSVGElement ? inkFinding(icon, center, context) : null

  if (ink === null) {
    output.ok += 1

    return
  }

  const culprit: Culprit = { cause: { el: describe(icon), sig: signature(icon), prop: 'artwork', is: ink.is, peers: 'centered' }, el: icon }

  output.findings.push(makeFinding({ axis: 'box-center', sev: ink.sev, delta: ink.delta, el: icon, size: 1, culprit, hint: null }, context))
  output.marks.push({ box: frame, tone: ink.sev, key: context.keyOf(icon) })
}

export const runBoxChecks = (boxes: Element[], context: CheckContext, output: CheckOutput) => {
  for (const box of boxes) checkBox(box, context, output)
}

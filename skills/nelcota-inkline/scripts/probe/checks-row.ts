// Row axis: an icon against the cap-height center of its label.

import { culpritOf, findCause, type Culprit } from './cause.ts'
import { makeFinding } from './finding.ts'
import { lineCount, midY, toBox } from './geometry.ts'
import { iconFrame } from './ink.ts'
import { signature } from './selector.ts'
import { ownTextNodes, textInk, type TextInk } from './text.ts'
import { classify, isWithin } from './truth.ts'
import type { CheckContext, CheckOutput, Item } from './types.ts'
import { composedChildren, hasArea } from './walk.ts'

type RowPair = { row: Element; icon: Element; text: Element[]; iconUnit: Element; textUnit: Element; delta: number }

const MAX_UNIT_GAP = 24
// Stretch (the default, read as normal) leaves an icon of fixed height at the top of the row, like start.
const TOP_ALIGNED = /^(?:flex-)?start$|baseline|^normal$|^stretch$/

export const isTopAligned = (alignItems: string) => TOP_ALIGNED.test(alignItems)

const TEXT_HINT = 'label and icon centers differ by font metrics: trim the label with text-box: trim-both cap alphabetic'

// The lines of a label made of several texts: a title over a description is two, but a bold count inside a
// sentence (its own text, nested in the sentence's) shares the sentence's line, so it is still one.
export const linesOf = (inks: TextInk[]) => Math.max(...inks.map((ink) => ink.lines), lineCount(inks.map((ink) => ({ t: ink.capTop, b: ink.baseline }))))

const textCenter = (texts: Element[]) => {
  const inks = texts.map(textInk).filter((ink) => ink !== null)

  if (inks.length === 0) return null


  // A wrapped label centers on its whole block: the first line's cap top to the last line's baseline.
  return { center: (Math.min(...inks.map((ink) => ink.capTop)) + Math.max(...inks.map((ink) => ink.lastBaseline))) / 2, lines: linesOf(inks) }
}

type UnitItems = { icons: Element[]; texts: Element[] }
type Unit = UnitItems & { unit: Element }

// Built once per measurement, not once per row: the icons and texts inside each row child,
// and the first icon straight inside each element.
type RowIndex = { units: Map<Element, UnitItems>; iconByParent: Map<Element, Element> }

const rowUnits = (row: Element) => composedChildren(row).filter(hasArea)

// An item belongs to every row child above it, found in one walk up from the item. The walk follows
// parentElement, as Element.contains does: it stays within one tree.
const addToUnits = (units: Map<Element, UnitItems>, item: Item) => {
  for (let el: Element | null = item.el; el !== null; el = el.parentElement) {
    const unit = units.get(el)

    if (unit === undefined) continue

    if (item.kind === 'icon') unit.icons.push(item.el)

    if (item.kind === 'text') unit.texts.push(item.el)
  }
}

export const indexRows = (unitsByRow: Element[][], items: Item[]): RowIndex => {
  const units = new Map<Element, UnitItems>()
  const iconByParent = new Map<Element, Element>()

  for (const unit of unitsByRow.flat()) units.set(unit, { icons: [], texts: [] })

  for (const item of items) {
    const parent = item.el.parentElement

    addToUnits(units, item)

    if (item.kind === 'icon' && parent !== null && !iconByParent.has(parent)) iconByParent.set(parent, item.el)
  }

  return { units, iconByParent }
}

const unitsOf = (units: Element[], index: RowIndex): Unit[] => units.map((unit) => ({ unit, ...(index.units.get(unit) ?? { icons: [], texts: [] }) }))

const isIconOnly = (unit: Unit) => unit.icons.length === 1 && unit.texts.length === 0

const isTextOnly = (unit: Unit) => unit.texts.length > 0 && unit.icons.length === 0

// Horizontal gap in either reading order (LTR, RTL, or flex-direction: row-reverse).
const unitGap = (a: Element, b: Element) => {
  const ar = a.getBoundingClientRect()
  const br = b.getBoundingClientRect()

  return Math.max(br.left - ar.right, ar.left - br.right)
}

// An icon-only unit followed, close by, by a text-only unit: scans past leading icons like disclosure chevrons.
const iconThenText = (units: Unit[]) => {
  for (let index = 0; index < units.length - 1; index += 1) {
    const iconUnit = units[index]
    const textUnit = units[index + 1]

    if (iconUnit === undefined || textUnit === undefined) continue

    if (!isIconOnly(iconUnit) || !isTextOnly(textUnit)) continue

    if (unitGap(iconUnit.unit, textUnit.unit) <= MAX_UNIT_GAP) return { iconUnit, textUnit }
  }

  return null
}

// A button or link with the icon and the words straight inside it: <button><svg>Salvar</button>.
const ownIconAndText = (row: Element, index: RowIndex): RowPair | null => {
  const icon = index.iconByParent.get(row)
  const text = textCenter([row])

  if (icon === undefined || text === null || text.lines > 1 || ownTextNodes(row).length === 0) return null


  return { row, icon, text: [row], iconUnit: icon, textUnit: row, delta: midY(iconFrame(icon)) - text.center }
}

const pairOf = (row: Element, children: Element[], index: RowIndex): RowPair | null => {
  const units = iconThenText(unitsOf(children, index))
  const icon = units?.iconUnit.icons[0]

  if (units === null || icon === undefined) return ownIconAndText(row, index)


  const { iconUnit, textUnit } = units
  const text = textCenter(textUnit.texts)

  if (text === null || (text.lines > 1 && isTopAligned(getComputedStyle(row).alignItems))) return null


  return { row, icon, text: textUnit.texts, iconUnit: iconUnit.unit, textUnit: textUnit.unit, delta: midY(iconFrame(icon)) - text.center }
}

// With no aligned row to compare against, the row itself must explain the offset.
const rowCause = (pair: RowPair, base: number | null): Culprit | null => {
  const alignItems = getComputedStyle(pair.row).alignItems

  if (alignItems !== 'center') return culpritOf(pair.row, 'align-items', 'center', base)


  const unit = [pair.iconUnit, pair.textUnit].find((el) => !['auto', 'center'].includes(getComputedStyle(el).alignSelf))

  if (unit !== undefined) return culpritOf(unit, 'align-self', 'center', base)


  const style = getComputedStyle(pair.icon)

  if (pair.icon !== pair.iconUnit && style.display === 'inline' && style.verticalAlign === 'baseline') return culpritOf(pair.icon, 'vertical-align', 'middle', base)

  if (style.marginTop !== style.marginBottom) return culpritOf(pair.icon, 'margin-top', style.marginBottom, base)


  return null
}

const rowCulprit = (pair: RowPair, reference: RowPair | undefined, base: number | null) => {
  if (reference === undefined) return rowCause(pair, base)


  const fromIcon = findCause(pair.icon, reference.icon, { axis: 'center-y', delta: pair.delta }, base)

  if (fromIcon !== null && fromIcon.cause.partial !== true) return fromIcon


  const [text] = pair.text
  const [referenceText] = reference.text
  // delta is icon minus label: the label moving down by x reads as -x, so its causes are matched against -delta.
  const fromText = text === undefined || referenceText === undefined ? null : findCause(text, referenceText, { axis: 'center-y', delta: -pair.delta }, base)

  return fromText ?? fromIcon ?? rowCause(pair, base)
}

// The first aligned row of each component: the reference a crooked row of the same component is compared with.
const firstBySignature = (aligned: RowPair[]) => {
  const bySignature = new Map<string, RowPair>()

  for (const pair of aligned) {
    const sig = signature(pair.row)

    if (!bySignature.has(sig)) bySignature.set(sig, pair)
  }

  return { count: aligned.length, bySignature }
}

export const runRowChecks = (rows: Element[], items: Item[], context: CheckContext, output: CheckOutput) => {
  const { subpixel, miss } = context.options
  const unitsByRow = rows.map(rowUnits)
  const index = indexRows(unitsByRow, items)
  const pairs = rows.map((row, at) => pairOf(row, unitsByRow[at] ?? [], index)).filter((pair) => pair !== null)
  const aligned = firstBySignature(pairs.filter((pair) => isWithin(pair.delta, subpixel)))

  output.ok += aligned.count

  for (const pair of pairs) {
    const sev = classify(pair.delta, subpixel, miss)

    if (sev === null) continue


    const reference = aligned.bySignature.get(signature(pair.row))
    const culprit = rowCulprit(pair, reference, context.scale.base)
    const hint = culprit === null && sev === 'warn' ? TEXT_HINT : null

    output.findings.push(makeFinding({ axis: 'center-y', sev, delta: pair.delta, el: pair.row, size: pairs.length, culprit, hint }, context))
    output.marks.push({ box: toBox(pair.row.getBoundingClientRect()), tone: sev, key: context.keyOf(pair.row) })
  }
}

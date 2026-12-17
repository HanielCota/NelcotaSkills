// Column axes: icon centers, label starts and ends, and trailing edges that nearly share a line.

import { findCause } from './cause.ts'
import { toBox, midX, type Box } from './geometry.ts'
import { iconFrame } from './ink.ts'
import { hasVisibleBox } from './items.ts'
import { makeFinding } from './finding.ts'
import { signature } from './selector.ts'
import { hasOwnText, textInk } from './text.ts'
import { linkedRuns } from './runs.ts'
import { classify, lineGroups, pickTruth } from './truth.ts'
import type { CheckContext, CheckOutput, Item, Sample } from './types.ts'
import { composedChildren, hasArea, nearestAncestors, regionOf } from './walk.ts'

// A trailing item sits apart from the rest of its row: pushed by a wide gap, auto margin or growing label.
const TRAILING_GAP = 16
const MIN_GROUP = 3

const isRtl = (el: Element) => getComputedStyle(el).direction === 'rtl'

// In right-to-left layouts the trailing side is the left one.
const gapBefore = (last: Element, previous: Element, rtl: boolean) => {
  const lastRect = last.getBoundingClientRect()
  const previousRect = previous.getBoundingClientRect()

  return rtl ? previousRect.left - lastRect.right : lastRect.left - previousRect.right
}

const isTrailing = (last: Element, previous: Element, row: Element) => {
  const justify = getComputedStyle(row).justifyContent

  if (/space-between|flex-end|^end$/.test(justify)) return true

  if (Number.parseFloat(getComputedStyle(previous).flexGrow) > 0) return true


  return gapBefore(last, previous, isRtl(row)) >= TRAILING_GAP
}

// Start-aligned text that wraps ends where its words do: a ragged edge, not a trailing edge the eye lines up.
const isWrappedText = (el: Element) => {
  const style = getComputedStyle(el)

  if (hasVisibleBox(style) || isEndAligned(style.textAlign, isRtl(el)) || el.textContent.trim() === '') return false


  const range = document.createRange()

  range.selectNodeContents(el)

  return new Set([...range.getClientRects()].filter((rect) => rect.width > 0).map((rect) => Math.round(rect.top))).size > 1
}

export const trailingOf = (rows: Element[]): Element[] =>
  rows.flatMap((row) => {
    const children = composedChildren(row).filter(hasArea)
    const last = children.at(-1)
    const previous = children.at(-2)

    if (last === undefined || previous === undefined || !isTrailing(last, previous, row)) return []

    if (isWrappedText(last)) return []


    return [last]
  })

const iconSample = (item: Item): Sample => {
  const frame = iconFrame(item.el)

  return { axis: 'icon-x', el: item.el, value: midX(frame), region: item.region, box: frame }
}

const trailingSample = (el: Element): Sample => {
  const rect = el.getBoundingClientRect()

  return { axis: 'trail-x', el, value: isRtl(el) ? rect.left : rect.right, region: regionOf(el), box: toBox(rect) }
}

// A pill or chip with a visible background or border lines up by the box, not by its glyphs: an inline box, or a
// chip in a flex or grid row, which is blockified yet still hugs its text (narrower than the row, one line tall).
// Block boxes such as table cells keep the text edge: their border is a divider, not a frame around the text.
const MAX_CHIP_HEIGHT = 48

const isChipItem = (el: Element) => {
  const parent = el.parentElement

  if (parent === null || !/flex|grid/.test(getComputedStyle(parent).display)) return false


  const style = getComputedStyle(parent)
  const room = parent.clientWidth - Number.parseFloat(style.paddingLeft) - Number.parseFloat(style.paddingRight)
  const rect = el.getBoundingClientRect()

  return rect.width < room - 1 && rect.height <= MAX_CHIP_HEIGHT
}

const isPill = (el: Element) => {
  const style = getComputedStyle(el)

  if (!hasVisibleBox(style)) return false


  return style.display.startsWith('inline') || isChipItem(el)
}

// Text centered by flex or grid (a button, a tab) reads text-align: start, but its edges move with its length.
// It is centered when its ink sits in the middle of a content box wider than the ink.
const CENTER_TOLERANCE = 1

const isCenteredInBox = (el: Element, ink: { l: number; r: number }) => {
  const style = getComputedStyle(el)
  const rect = el.getBoundingClientRect()
  const left = rect.left + Number.parseFloat(style.paddingLeft) + Number.parseFloat(style.borderLeftWidth)
  const right = rect.right - Number.parseFloat(style.paddingRight) - Number.parseFloat(style.borderRightWidth)
  const isNarrower = ink.r - ink.l < right - left - 2 * CENTER_TOLERANCE

  return isNarrower && Math.abs((ink.l + ink.r) / 2 - (left + right) / 2) <= CENTER_TOLERANCE
}

// Which edge the text hangs from: start and end follow the writing direction.
const isEndAligned = (align: string, rtl: boolean) => {
  if (align === 'right' || align === '-webkit-right') return true

  if (align === 'left' || align === '-webkit-left') return false


  return align === 'end' ? !rtl : rtl
}

// A link or a bold word inside a sentence starts wherever the words before it end: it is not a label.
const isRunInText = (el: Element) => {
  const parent = el.parentElement

  return getComputedStyle(el).display === 'inline' && parent !== null && hasOwnText(parent)
}

// Text after other text in a flex row (a breadcrumb, a run of tabs) starts where its neighbor ends: not a column.
const isAfterText = (el: Element) => {
  const parent = el.parentElement
  const previous = el.previousElementSibling

  if (parent === null || previous === null || previous.textContent.trim() === '') return false


  const style = getComputedStyle(parent)
  const before = previous.getBoundingClientRect()
  const rect = el.getBoundingClientRect()
  const isSameLine = before.top < rect.bottom && rect.top < before.bottom

  return style.display.endsWith('flex') && style.flexDirection.startsWith('row') && isSameLine
}

const textBoxOf = (el: Element, ink: { l: number; r: number; capTop: number; baseline: number }) =>
  isPill(el) ? toBox(el.getBoundingClientRect()) : { l: ink.l, t: ink.capTop, r: ink.r, b: ink.baseline }

const textSample = (item: Item): Sample | null => {
  if (isRunInText(item.el) || isAfterText(item.el)) return null


  const ink = textInk(item.el)

  if (ink === null || ink.align === 'center' || ink.align === '-webkit-center' || isCenteredInBox(item.el, ink)) return null


  const box = textBoxOf(item.el, ink)

  if (isEndAligned(ink.align, isRtl(item.el))) return { axis: 'label-end', el: item.el, value: box.r, region: item.region, box }


  return { axis: 'label-x', el: item.el, value: box.l, region: item.region, box }
}

const isInsideAny = (el: Element, set: Set<Element>) => nearestAncestors(el, 4).some((ancestor) => set.has(ancestor))

export const columnSamples = (items: Item[], trailing: Element[]): Sample[] => {
  const trailingSet = new Set(trailing)
  const fromItems = items.flatMap((item) => {
    if (isInsideAny(item.el, trailingSet)) return []

    if (item.kind === 'icon') return [iconSample(item)]


    const sample = textSample(item)

    return sample === null ? [] : [sample]
  })

  for (const el of trailing) fromItems.push(trailingSample(el))


  return fromItems
}

// Signatures of an element and its first ancestors, nearest first.
const REFERENCE_DEPTH = 4

// Lineages are remembered for one measurement: every deviant of a group compares against the same members.
type Lineages = Map<Element, string[]>
type ColumnRun = { context: CheckContext; output: CheckOutput; lineages: Lineages }

const lineage = (el: Element, lineages: Lineages) => {
  const known = lineages.get(el)

  if (known !== undefined) return known


  const line = nearestAncestors(el, REFERENCE_DEPTH).map(signature)

  lineages.set(el, line)

  return line
}

// The first value with the highest score, each score computed once: what a stable sort, best first, puts first.
export const firstBest = <T>(values: T[], score: (value: T) => number): T | undefined => {
  const best = { index: -1, score: Number.NEGATIVE_INFINITY }

  values.forEach((value, index) => {
    const current = score(value)

    if (best.index !== -1 && current <= best.score) return

    best.index = index
    best.score = current
  })

  return values[best.index]
}

// The aligned member most like the deviant: the most matching signatures, level by level, from the element up.
const chooseReference = (deviant: Sample, members: Sample[], lineages: Lineages) => {
  const target = lineage(deviant.el, lineages)

  return firstBest(members, (member) => {
    const line = lineage(member.el, lineages)
    const firstMismatch = target.findIndex((sig, index) => line[index] !== sig)

    return firstMismatch === -1 ? target.length : firstMismatch
  })
}

const addGuide = (group: Sample[], truth: number, output: CheckOutput) => {
  const boxes = group.map((sample) => sample.box)

  output.guides.push({ x1: truth, y1: Math.min(...boxes.map((box) => box.t)), x2: truth, y2: Math.max(...boxes.map((box) => box.b)) })
}

const checkGroup = (group: Sample[], run: ColumnRun) => {
  const { context, output } = run
  const { subpixel, miss } = context.options
  const truth = pickTruth(group.map((sample) => sample.value), subpixel)

  if (truth === null) {
    output.ambiguous += 1

    return
  }

  const members = group.filter((sample) => Math.abs(sample.value - truth) <= subpixel)
  const memberSet = new Set(members)

  output.ok += members.length
  members.forEach((sample) => output.marks.push({ box: sample.box, tone: 'ok', key: null }))
  addGuide(group, truth, output)

  for (const deviant of group.filter((sample) => !memberSet.has(sample))) {
    const delta = deviant.value - truth
    const sev = classify(delta, subpixel, miss)
    const reference = chooseReference(deviant, members, run.lineages)

    if (sev === null || reference === undefined) continue


    const culprit = findCause(deviant.el, reference.el, { axis: deviant.axis, delta }, context.scale.base)

    output.findings.push(makeFinding({ axis: deviant.axis, sev, delta, el: deviant.el, size: group.length, culprit, hint: null }, context))
    output.marks.push({ box: deviant.box, tone: sev, key: context.keyOf(deviant.el) })
  }
}

// Cells of one table column are meant to share their edges: a header padded apart from its cells is a miss,
// not another column. The wider window still leaves out deliberate indents, such as nested rows.
const TABLE_WINDOW = 12

const columnIndex = (cell: HTMLTableCellElement) => {
  const row = cell.parentElement

  if (!(row instanceof HTMLTableRowElement)) return cell.cellIndex


  return [...row.cells].slice(0, cell.cellIndex).reduce((sum, previous) => sum + previous.colSpan, 0)
}

// The table column a sample sits in, as a bucket key, or null outside a table.
const tableColumnOf = (sample: Sample, context: CheckContext) => {
  const cell = sample.el.closest('td, th')
  const table = cell?.closest('table')

  if (!(cell instanceof HTMLTableCellElement) || table === null || table === undefined) return null


  return `${sample.axis}|table ${String(context.keyOf(table))}|${String(columnIndex(cell))}`
}

const addTo = <T>(buckets: Map<string, T[]>, key: string, value: T) => {
  const bucket = buckets.get(key)

  if (bucket === undefined) {
    buckets.set(key, [value])

    return
  }

  bucket.push(value)
}

const regionKey = (region: Element | null, context: CheckContext) => String(region === null ? 0 : context.keyOf(region))

// Every sample of a region, whatever its axis, is the content a line may cross.
const withContent = (buckets: Map<string, Sample[]>, content: Map<string, Box[]> | null): Map<string, Bucket> =>
  new Map(
    [...buckets].map(([key, samples]) => {
      const region = key.slice(key.indexOf('|') + 1)

      return [key, { samples, content: content === null ? null : (content.get(region) ?? []) }]
    }),
  )

type Bucket = { samples: Sample[]; content: Box[] | null }

const checkBuckets = (buckets: Map<string, Bucket>, window: number, run: ColumnRun) => {
  for (const { samples, content } of buckets.values()) {
    for (const group of lineGroups(samples, window, run.context.options.subpixel)) {
      const runs = content === null ? [group] : linkedRuns(group, content)

      runs.filter((members) => members.length >= MIN_GROUP).forEach((members) => checkGroup(members, run))
    }
  }
}

// surfaces: cards, panels and media, which a line can cross though they hold no sample of their own.
export const runColumnChecks = (samples: Sample[], context: CheckContext, output: CheckOutput, surfaces: Element[] = []) => {
  const buckets = new Map<string, Sample[]>()
  const tableBuckets = new Map<string, Sample[]>()
  const content = new Map<string, Box[]>()

  for (const surface of surfaces) addTo(content, regionKey(regionOf(surface), context), toBox(surface.getBoundingClientRect()))

  for (const sample of samples) {
    const column = sample.axis === 'trail-x' ? null : tableColumnOf(sample, context)

    addTo(content, regionKey(sample.region, context), sample.box)

    if (column !== null) {
      addTo(tableBuckets, column, sample)

      continue
    }

    addTo(buckets, `${sample.axis}|${regionKey(sample.region, context)}`, sample)
  }

  const run: ColumnRun = { context, output, lineages: new Map() }

  // Table columns are one block each: a line never leaves its table, so it is never split.
  checkBuckets(withContent(buckets, content), context.options.window, run)
  checkBuckets(withContent(tableBuckets, null), Math.max(context.options.window, TABLE_WINDOW), run)
}

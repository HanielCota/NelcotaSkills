// --map: reads a sidebar that has no tokens yet (mapSidebar in measure.md) and prints what
// every value is now, how many rows have it, and the five knobs that keep its current look.

import { withPage, type Session } from './measure-browser.ts'
import { isRecord } from './kit/result.ts'
import { pageName } from './measure-untrusted.ts'

export type MapRow = {
  height: number
  start: number
  radius: number
  iconSize: number | null
  iconCenter: number | null
  labelStart: number | null
  countCenter: number | null
  top: number
  bottom: number
  group: number
}
export type MapColumn = { name: string; width: number; rtl: boolean; header: number | null; rows: MapRow[] }
export type MapResult = { rootFont: number; topbar: number | null; columns: MapColumn[] }

// Defined in the page by the snippets of measure.md; they exist only there.
declare global {
  var mapSidebar: (column: string | null) => MapResult
}
export type Knobs = { row: number; pad: number; icon: number; gap: number; radius: number }

const RAIL = 100

const short = (value: number) => String(Math.round(value * 10) / 10)

const nullableNum = (value: unknown) => (typeof value === 'number' ? value : null)

const isMapRow = (value: unknown): value is MapRow =>
  isRecord(value) &&
  typeof value['height'] === 'number' &&
  typeof value['start'] === 'number' &&
  typeof value['radius'] === 'number' &&
  typeof value['top'] === 'number' &&
  typeof value['bottom'] === 'number' &&
  typeof value['group'] === 'number'

const toMapColumn = (value: unknown): MapColumn | null => {
  if (!isRecord(value) || typeof value['name'] !== 'string' || typeof value['width'] !== 'number') return null

  const rows = Array.isArray(value['rows']) ? value['rows'].filter(isMapRow) : []

  return { name: pageName(value['name']), width: value['width'], rtl: value['rtl'] === true, header: nullableNum(value['header']), rows }
}

const toMapResult = (raw: unknown): MapResult => {
  if (!isRecord(raw)) return { rootFont: 16, topbar: null, columns: [] }

  const list = Array.isArray(raw['columns']) ? raw['columns'] : []
  const columns = list.map(toMapColumn).filter((col): col is MapColumn => col !== null)

  return { rootFont: typeof raw['rootFont'] === 'number' ? raw['rootFont'] : 16, topbar: nullableNum(raw['topbar']), columns }
}

// Each value with how often it appears, most common first, then smallest first.
export const tally = (values: number[]) => {
  const counts = new Map<number, number>()

  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1)

  return [...counts.entries()].toSorted((a, b) => {
    const byCount = b[1] - a[1]

    return byCount === 0 ? a[0] - b[0] : byCount
  })
}

export const mostCommon = (values: number[]) => tally(values)[0]?.[0] ?? null

// Exact to four places: 36px is 2.25rem, and rounding it to 2.3rem would make it 36.8px.
export const toRem = (px: number, rootFont: number) => `${Number((px / rootFont).toFixed(4))}rem`

const present = (values: (number | null)[]) => values.filter((value): value is number => value !== null)

// The space between rows that share a parent, top to bottom.
export const gapsInGroups = (rows: MapRow[]) => {
  const sorted = rows.toSorted((a, b) => a.top - b.top)

  return sorted.flatMap((row, index) => {
    const next = sorted[index + 1]

    if (next === undefined || next.group !== row.group) return []

    return [Math.round((next.top - row.bottom) * 2) / 2]
  })
}

// Knobs land on whole pixels, row and icon on even ones, so the inset and the spine are whole too.
export const snap = (value: number, step: number) => Math.max(step, Math.round(value / step) * step)

// The knobs a column was aiming at: the most common value of each, read on the rows with an icon.
export const readKnobs = (column: MapColumn): Knobs | null => {
  const withIcon = column.rows.filter((row) => row.iconSize !== null && row.iconCenter !== null)
  const gaps = withIcon.flatMap((row) => (row.labelStart === null ? [] : [row.labelStart - (row.iconCenter ?? 0) - (row.iconSize ?? 0) / 2]))
  const row = mostCommon(withIcon.map((item) => item.height))
  const pad = mostCommon(column.rows.map((item) => item.start))
  const icon = mostCommon(present(withIcon.map((item) => item.iconSize)))

  if (row === null || pad === null || icon === null) return null

  const radius = mostCommon(column.rows.map((item) => item.radius)) ?? 0

  return { row: snap(row, 2), pad: Math.max(0, Math.round(pad)), icon: snap(icon, 2), gap: snap(mostCommon(gaps) ?? 8, 1), radius: Math.round(radius) }
}

const formatTally = (values: number[]) => {
  if (values.length === 0) return 'none found'

  return tally(values)
    .map(([value, count]) => `${short(value)} ×${count}`)
    .join(', ')
}

const line = (label: string, values: number[], note: string) => `  ${label.padEnd(15)} ${formatTally(values).padEnd(24)} ${note}`.trimEnd()

const optionalLine = (label: string, values: number[], note: string) => (values.length === 0 ? [] : [line(label, values, note)])

const singleLine = (label: string, value: number | null, note: string) => (value === null ? [] : [`  ${label.padEnd(15)} ${short(value).padEnd(24)} ${note}`])

const knobLines = (column: MapColumn, knobs: Knobs, rootFont: number) => {
  const rows = column.rows
  const icons = present(rows.map((row) => row.iconSize))
  const gaps = rows.flatMap((row) => (row.labelStart === null || row.iconCenter === null || row.iconSize === null ? [] : [row.labelStart - row.iconCenter - row.iconSize / 2]))

  return [
    line('row height', rows.map((row) => row.height), `→ --sb-row: ${toRem(knobs.row, rootFont)}`),
    line('row inset', rows.map((row) => row.start), `→ --sb-pad: ${toRem(knobs.pad, rootFont)}`),
    line('icon size', icons, `→ --sb-icon: ${toRem(knobs.icon, rootFont)}`),
    line('icon to label', gaps, `→ --sb-gap: ${toRem(knobs.gap, rootFont)}`),
    line('radius', rows.map((row) => row.radius), `→ --sb-radius: ${toRem(knobs.radius, rootFont)}`),
  ]
}

// What the tokens will fix: every value that is not on one shared line.
const fixLines = (column: MapColumn, knobs: Knobs, topbar: number | null) => {
  const spine = knobs.pad + knobs.row / 2
  const band = knobs.row + 2 * knobs.pad
  const rows = column.rows

  return [
    line('icon center', present(rows.map((row) => row.iconCenter)), `one spine would be ${short(spine)}`),
    line('label start', present(rows.map((row) => row.labelStart)), `one label edge would be ${short(spine + knobs.icon / 2 + knobs.gap)}`),
    ...optionalLine('count center', present(rows.map((row) => row.countCenter)), `from the end edge; one column would be ${short(spine)}`),
    line('gap in a group', gapsInGroups(rows), 'rows should touch (0)'),
    ...singleLine('header', column.header, `the band would be ${short(band)}`),
    ...singleLine('main top bar', topbar, `the band would be ${short(band)}`),
  ]
}

const describe = (column: MapColumn, rootFont: number, topbar: number | null) => {
  const title = `${column.name} (${short(column.width)}px, ${column.rows.length} rows${column.rtl ? ', right-to-left' : ''})`
  const knobs = readKnobs(column)

  if (knobs === null) return [title, '  no rows with an icon found: pass --column, or check that the rows are links or buttons']

  return [title, ...knobLines(column, knobs, rootFont), ...fixLines(column, knobs, topbar)]
}

// The knobs come from the widest column: a rail has no labels to read the gap from.
export const formatMap = (result: MapResult) => {
  if (result.columns.length === 0) return { lines: ['No sidebar found. Pass --column <selector> for each column.'], found: false }

  const main = result.columns.toSorted((a, b) => b.width - a.width)[0]
  const knobs = main === undefined || main.width < RAIL ? null : readKnobs(main)
  const lines = result.columns.flatMap((column) => [...describe(column, result.rootFont, result.topbar), ''])

  if (main === undefined || knobs === null) return { lines, found: true }

  const rem = (px: number) => toRem(px, result.rootFont)

  const block = [`--sb-pad: ${rem(knobs.pad)};`, `--sb-icon: ${rem(knobs.icon)};`, `--sb-gap: ${rem(knobs.gap)};`, `--sb-row: ${rem(knobs.row)};`, `--sb-radius: ${rem(knobs.radius)};`]

  return { lines: [...lines, `Knobs that keep the current look (from ${main.name}, on whole pixels), for the shell:`, ...block.map((entry) => `  ${entry}`)], found: true }
}

export const runMap = async (session: Session) => {
  const { columns, hasOwnColumns } = session.options
  const raw = await withPage(session, { row: null, settings: {} }, (page) =>
    page.evaluate((selector) => globalThis.mapSidebar(selector), hasOwnColumns ? columns.join(', ') : null),
  )
  const { lines, found } = formatMap(toMapResult(raw))

  return { lines, problems: [], code: found ? 0 : 2 }
}

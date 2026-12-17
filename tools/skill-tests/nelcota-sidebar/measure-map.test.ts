import { expect, test } from 'bun:test'

import {
  formatMap,
  gapsInGroups,
  mostCommon,
  readKnobs,
  tally,
  toRem,
  type MapColumn,
  type MapRow,
} from '../../../skills/nelcota-sidebar/scripts/measure-map.ts'

const row = (top: number, overrides: Partial<MapRow> = {}): MapRow => ({
  height: 36,
  start: 12,
  radius: 8,
  iconSize: 18,
  iconCenter: 30,
  labelStart: 49,
  countCenter: null,
  top,
  bottom: top + 36,
  group: 1,
  ...overrides,
})

const sidebar: MapColumn = {
  name: '.sidebar',
  width: 240,
  rtl: false,
  header: 56,
  rows: [
    row(100),
    row(140, { iconCenter: 28, labelStart: 51 }),
    row(180),
    row(220, { height: 32, bottom: 252 }),
  ],
}

test('tally orders by count, then by value', () => {
  expect(tally([4, 0, 4, 8, 0, 4])).toEqual([
    [4, 3],
    [0, 2],
    [8, 1],
  ])
  expect(mostCommon([])).toBeNull()
})

test('rem values follow the root font size', () => {
  expect(toRem(36, 16)).toBe('2.25rem')
  expect(toRem(20, 20)).toBe('1rem')
})

test('the knobs are the most common value of each measure', () => {
  expect(readKnobs(sidebar)).toEqual({ row: 36, pad: 12, icon: 18, gap: 10, radius: 8 })
})

test('a column without icons gives no knobs', () => {
  expect(
    readKnobs({ ...sidebar, rows: [row(0, { iconSize: null, iconCenter: null })] }),
  ).toBeNull()
})

test('the map lists every value found and the knobs that keep the look', () => {
  const { lines, found } = formatMap({ rootFont: 16, topbar: 48, columns: [sidebar] })
  const text = lines.join('\n')

  expect(found).toBe(true)
  expect(text).toContain('.sidebar (240px, 4 rows)')
  expect(text).toMatch(/row height\s+36 ×3, 32 ×1\s+→ --sb-row: 2.25rem/)
  expect(text).toMatch(/icon center\s+30 ×3, 28 ×1\s+one spine would be 30/)
  expect(text).toMatch(/gap in a group\s+4 ×3\s+rows should touch/)
  expect(text).toMatch(/header\s+56\s+the band would be 60/)
  expect(text).toContain('  --sb-row: 2.25rem;')
})

test('a page without a sidebar says how to name the columns', () => {
  const { lines, found } = formatMap({ rootFont: 16, topbar: null, columns: [] })

  expect(found).toBe(false)
  expect(lines[0]).toContain('--column')
})

test('the knobs come from the widest column, never the rail', () => {
  const rail: MapColumn = {
    name: '.rail',
    width: 48,
    rtl: false,
    header: 48,
    rows: [row(60, { height: 32, start: 8, labelStart: null })],
  }
  const { lines } = formatMap({ rootFont: 16, topbar: null, columns: [rail, sidebar] })

  expect(lines.join('\n')).toContain('(from .sidebar,')
})

test('knobs snap to whole pixels, row and icon to even ones, and allow zero pad', () => {
  const column = {
    ...sidebar,
    rows: [
      row(0, { height: 35.5, iconSize: 17, start: 9.5 }),
      row(40, { height: 31.5, iconSize: null, iconCenter: null }),
    ],
  }
  const flush = { ...sidebar, rows: [row(0, { start: 0 }), row(36, { start: 0 })] }

  expect(readKnobs(column)).toMatchObject({ row: 36, icon: 18, pad: 10 })
  expect(readKnobs(flush)?.pad).toBe(0)
})

test('gapsInGroups measures only consecutive rows in the same group', () => {
  const rows = [
    row(0, { bottom: 32, group: 1 }),
    row(36, { bottom: 68, group: 1 }),
    row(100, { bottom: 132, group: 2 }),
    row(132, { bottom: 164, group: 2 }),
  ]

  expect(gapsInGroups(rows)).toEqual([4, 0])
})

test('RTL columns are labeled right-to-left in the map output', () => {
  const { lines } = formatMap({
    rootFont: 16,
    topbar: null,
    columns: [{ ...sidebar, rtl: true }],
  })

  expect(lines[0]).toBe('.sidebar (240px, 4 rows, right-to-left)')
})

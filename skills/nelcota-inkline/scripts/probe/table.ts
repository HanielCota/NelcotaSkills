// Table columns: the column each cell starts in, rowspan and colspan included, as the bucket of its samples.

import type { CheckContext, Sample } from './types.ts'

type ColumnMap = Map<HTMLTableCellElement, number>

// Marks the slots a cell covers, rows below included when it spans them.
const occupy = (taken: Set<number>[], at: { row: number; column: number }, cell: HTMLTableCellElement, rows: number) => {
  const span = cell.rowSpan === 0 ? rows - at.row : Math.max(cell.rowSpan, 1)

  for (let row = at.row; row < Math.min(at.row + span, rows); row += 1) {
    const slots = taken[row] ?? new Set<number>()

    for (let column = at.column; column < at.column + cell.colSpan; column += 1) slots.add(column)

    taken[row] = slots
  }
}

// The column each cell of one table section starts in: a cell spanning rows from above (rowspan) takes its slot
// in the rows below, so the cells after it sit one column further right than their index says.
const mapSection = (rows: HTMLTableRowElement[], map: ColumnMap) => {
  const taken: Set<number>[] = []

  rows.forEach((row, index) => {
    let column = 0

    for (const cell of row.cells) {
      while (taken[index]?.has(column) === true) column += 1

      map.set(cell, column)
      occupy(taken, { row: index, column }, cell, rows.length)
      column += cell.colSpan
    }
  })
}

// Rows span only within their own section (thead, each tbody, tfoot).
export const columnMapOf = (table: HTMLTableElement): ColumnMap => {
  const map: ColumnMap = new Map()
  const sections = new Map<Element | null, HTMLTableRowElement[]>()

  for (const row of table.rows) sections.set(row.parentElement, [...(sections.get(row.parentElement) ?? []), row])

  for (const rows of sections.values()) mapSection(rows, map)


  return map
}

export type Tables = Map<HTMLTableElement, ColumnMap>

const columnIndex = (cell: HTMLTableCellElement, table: HTMLTableElement, tables: Tables) => {
  const map = tables.get(table) ?? columnMapOf(table)

  tables.set(table, map)

  return map.get(cell) ?? cell.cellIndex
}

// The table column a sample sits in, as a bucket key, or null outside a table.
export const tableColumnOf = (sample: Sample, context: CheckContext, tables: Tables) => {
  const cell = sample.el.closest('td, th')
  const table = cell?.closest('table')

  if (!(cell instanceof HTMLTableCellElement) || !(table instanceof HTMLTableElement)) return null


  return `${sample.axis}|table ${String(context.keyOf(table))}|${String(columnIndex(cell, table, tables))}`
}

// The widths of every column a toggle may move, read together, and which one it moved.
// Reading them all keeps the result apart from the order the columns were named in.

import type { Page } from './measure-page.ts'

const SAME = 0.5

const isStringList = (value: unknown): value is string[] => Array.isArray(value) && value.every((item) => typeof item === 'string')

const isNumberList = (value: unknown): value is number[] => Array.isArray(value) && value.every((item) => typeof item === 'number')

// The columns that exist on the page outside closed dialogs, in the order given.
export const findPresent = async (page: Page, columns: string[]): Promise<string[]> => {
  const raw = await page.evaluate(
    (wanted) => wanted.filter((column) => [...document.querySelectorAll(column)].some((el) => el.closest('dialog:not([open])') === null)),
    columns,
  )

  return isStringList(raw) ? raw : []
}

// The width of each column, after two frames if asked. A column removed from the page on close
// is 0 wide: falling back to another element would compare two different things.
export const readWidths = async (page: Page, columns: string[], afterTwoFrames = false): Promise<number[]> => {
  const raw = await page.evaluate(
    async ({ wanted, wait }) => {
      if (wait) {
        await new Promise(requestAnimationFrame)
        await new Promise(requestAnimationFrame)
      }

      return wanted.map((column) => {
        const matches = [...document.querySelectorAll(column)].filter((el) => el.closest('dialog:not([open])') === null)
        const picked = matches.find((el) => el.checkVisibility()) ?? matches[0] ?? null

        return picked?.getBoundingClientRect().width ?? 0
      })
    },
    { wanted: columns, wait: afterTwoFrames },
  )

  return isNumberList(raw) ? raw : columns.map(() => 0)
}

// The column whose width changed the most, or null when none changed: a rail that keeps its
// width beside a closing panel is never picked, wherever it was named.
export const pickChanged = (before: number[], after: number[]): number | null => {
  const moves = before.map((width, index) => Math.abs((after[index] ?? width) - width))
  const most = Math.max(0, ...moves)

  if (most <= SAME) return null

  return moves.indexOf(most)
}

export const describeWidths = (columns: string[], widths: number[]) => columns.map((column, index) => `${column} ${String(widths[index] ?? 0)}px`).join(', ')

// From an offset in a file to what a person reads: file:line:column and the line of code.

import { relative } from 'node:path'

import { toPosix } from '../engine/shared.ts'

const MAX_CODE = 120

export type Located = { file: string; line: number; column: number; code: string }

const lineStarts = (text: string) => {
  const starts = [0]

  for (let index = text.indexOf('\n'); index !== -1; index = text.indexOf('\n', index + 1)) starts.push(index + 1)

  return starts
}

// The last line that starts at or before the offset.
const lineIndexOf = (starts: number[], offset: number) => {
  let low = 0
  let high = starts.length - 1

  while (low < high) {
    const middle = Math.ceil((low + high) / 2)

    if ((starts[middle] ?? 0) <= offset) {
      low = middle

      continue
    }

    high = middle - 1
  }

  return low
}

export const makeLocator = (cwd: string) => {
  const cache = new Map<string, number[]>()

  return (path: string, text: string, offset: number): Located => {
    const starts = cache.get(path) ?? lineStarts(text)

    cache.set(path, starts)

    const index = lineIndexOf(starts, offset)
    const start = starts[index] ?? 0
    const end = starts[index + 1] ?? text.length
    const code = text.slice(start, end).trim()

    return {
      file: toPosix(relative(cwd, path)),
      line: index + 1,
      column: offset - start + 1,
      code: code.length > MAX_CODE ? `${code.slice(0, MAX_CODE - 1)}…` : code,
    }
  }
}

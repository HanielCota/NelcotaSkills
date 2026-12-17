import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import type { TailwindDiagnostic, TailwindDocument } from './tailwind-server'

export const canonicalRule = 'suggestCanonicalClasses'

export type CanonicalSuggestion = TailwindDiagnostic & { code: typeof canonicalRule }

export const isCanonicalSuggestion = (
  item: TailwindDiagnostic,
): item is CanonicalSuggestion => {
  return item.code === canonicalRule
}

const replacement = (diagnostic: CanonicalSuggestion) => {
  const { suggestions } = diagnostic
  const value = suggestions?.[0]

  if (suggestions?.length !== 1 || value === undefined || !/^\S+$/u.test(value)) {
    throw new Error('Expected exactly one Tailwind class replacement')
  }

  return value
}

const fixLine = (line: string, diagnostics: CanonicalSuggestion[]) => {
  const edits = diagnostics.toSorted(
    (a, b) => b.range.start.character - a.range.start.character,
  )
  let limit = line.length

  for (const diagnostic of edits) {
    const { start, end } = diagnostic.range
    const original = line.slice(start.character, end.character)

    if (start.line !== end.line || end.character > limit || !/^\S+$/u.test(original)) {
      throw new Error('Invalid or overlapping Tailwind class range')
    }

    line = line.slice(0, start.character) + replacement(diagnostic) + line.slice(end.character)
    limit = start.character
  }

  return line
}

export const fixClasses = (text: string, diagnostics: CanonicalSuggestion[]) => {
  const segments = text.split(/(\r\n?|\n)/u)
  const byLine = Map.groupBy(diagnostics, (item) => item.range.start.line)

  for (const [lineNumber, edits] of byLine) {
    const index = lineNumber * 2
    const line = segments[index]

    if (line === undefined) {
      throw new Error('Invalid Tailwind class line')
    }

    segments[index] = fixLine(line, edits)
  }

  return segments.join('')
}

export const saveClasses = (document: TailwindDocument, text: string) => {
  const file = fileURLToPath(document.uri)

  if (file === resolve('src/routeTree.gen.ts')) {
    throw new Error('Regenerate the route tree with bun run build')
  }

  if (readFileSync(file, 'utf8') !== document.text) {
    throw new Error(`File changed during Tailwind analysis: ${file}`)
  }

  writeFileSync(file, text)
}

import { expect, test } from 'bun:test'
import { mkdtempDisposable, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

import {
  canonicalRule,
  fixClasses,
  isCanonicalSuggestion,
  saveClasses,
  type CanonicalSuggestion,
} from './tailwind-fixes'

const suggestion = (
  line: number,
  start: number,
  end: number,
  value: string,
): CanonicalSuggestion => {
  return {
    code: canonicalRule,
    message: 'Use the canonical class.',
    range: { start: { line, character: start }, end: { line, character: end } },
    suggestions: [value],
  }
}

test('only canonical class diagnostics can trigger edits', () => {
  const edit = suggestion(0, 0, 8, 'h-4')
  const conflict = { ...edit, code: 'cssConflict' }
  const unknown = { ...edit, code: 'unknown' }
  const source = 'h-[16px]'

  expect(fixClasses(source, [conflict, unknown].filter(isCanonicalSuggestion))).toBe(source)
  expect(fixClasses(source, [edit, conflict].filter(isCanonicalSuggestion))).toBe('h-4')
})

test('edits preserve UTF-16 offsets, repeated text, spacing and mixed line endings', () => {
  const prefix = '/* 🌱 */ <p className="'
  const color = 'text-[var(--muted)]'
  const source = `${color}\r\n${prefix}${color}  h-[16px]" />\n.demo { @apply w-[24px]; }\r\n`
  const first = prefix.length
  const second = first + color.length + 2
  const edits = [
    suggestion(1, first, first + color.length, 'text-(--muted)'),
    suggestion(2, 15, 23, 'w-6'),
    suggestion(1, second, second + 8, 'h-4'),
  ]
  const expected = `${color}\r\n${prefix}text-(--muted)  h-4" />\n.demo { @apply w-6; }\r\n`

  expect(fixClasses(source, edits)).toBe(expected)
  expect(fixClasses(source, edits.toReversed())).toBe(expected)
  expect(fixClasses(expected, [])).toBe(expected)
})

test('missing, empty and ambiguous replacements are rejected', () => {
  const { code, message, range } = suggestion(0, 0, 8, 'h-4')
  const edit = { code, message, range }

  expect(() => fixClasses('h-[16px]', [edit])).toThrow()

  for (const suggestions of [[], [''], ['h-4 w-6'], ['h-4', 'h-5']]) {
    expect(() => fixClasses('h-[16px]', [{ ...edit, suggestions }])).toThrow()
  }
})

test('invalid or overlapping ranges cannot change neighboring classes', () => {
  const source = 'h-[16px] w-[24px]'
  const edit = suggestion(0, 0, 8, 'h-4')
  const multiline = { ...edit, range: { ...edit.range, end: { line: 1, character: 1 } } }

  expect(() => fixClasses(source, [edit, edit])).toThrow()
  expect(() => fixClasses(source, [multiline])).toThrow()
  expect(() => fixClasses(source, [suggestion(1, 0, 8, 'h-4')])).toThrow()
  expect(() => fixClasses(source, [suggestion(0, 0, 0, 'h-4')])).toThrow()
  expect(() => fixClasses(source, [suggestion(0, 0, 9, 'h-4')])).toThrow()
  expect(() => fixClasses(source, [suggestion(0, 9, 18, 'w-6')])).toThrow()
})

test('saving refuses stale edits and succeeds after refreshing the document', async () => {
  await using directory = await mkdtempDisposable(join(tmpdir(), 'tailwind-'))
  const file = join(directory.path, 'example.css')
  const document = { uri: pathToFileURL(file).href, text: 'h-[16px]', languageId: 'css' }
  const changed = 'w-[24px]'

  await writeFile(file, changed)
  expect(() => saveClasses(document, 'h-4')).toThrow('File changed')
  expect(await readFile(file, 'utf8')).toBe(changed)

  saveClasses({ ...document, text: changed }, 'w-6')
  expect(await readFile(file, 'utf8')).toBe('w-6')
})

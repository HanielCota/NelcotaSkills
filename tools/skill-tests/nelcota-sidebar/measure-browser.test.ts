import { expect, test } from 'bun:test'
import { Script } from 'node:vm'

import {
  firstLine,
  loadSnippets,
  readSelectorKeys,
} from '#skills/nelcota-sidebar/scripts/measure-browser.ts'

// The script runs the snippets of measure.md: an edit to that file must not lose them.
test('every snippet of measure.md is found and made global', () => {
  const source = loadSnippets()

  for (const name of [
    'SELECTORS',
    'measureSidebar',
    'readProgress',
    'armCollapseTracker',
    'trackCollapse',
    'mapSidebar',
  ]) {
    expect(source).toContain(`globalThis.${name} = ${name}`)
  }

  expect(source).toContain('const SELECTORS = Object.assign({')
  expect(source).not.toMatch(/measureSidebar\(\)\s*\nconst armCollapseTracker/)
})

// Compiled, never run: a syntax error in measure.md would only show up in the user's browser.
test('the snippets parse as JavaScript', () => {
  expect(() => new Script(loadSnippets())).not.toThrow()
})

test('the selector keys come from the SELECTORS object of measure.md', () => {
  expect(readSelectorKeys()).toEqual([
    'shell',
    'columns',
    'icons',
    'labels',
    'trailing',
    'bands',
    'rows',
    'groups',
    'scroll',
    'headers',
    'footers',
    'targets',
  ])
})

test('an error is cut to its first line', () => {
  expect(firstLine(new Error('net::ERR_CONNECTION_REFUSED\n  at goto'))).toBe(
    'net::ERR_CONNECTION_REFUSED',
  )
  expect(firstLine('plain')).toBe('plain')
})

import { expect, test } from 'bun:test'
import { readdirSync } from 'node:fs'
import { Script } from 'node:vm'

import {
  buildSnippet,
  PROBE_FILES,
} from '../../../../skills/nelcota-inkline/scripts/cli/snippet.ts'

// Compiled, never run: a syntax error or a duplicate name across probe files would only show up in the page.
test('the probe snippet parses as one script', () => {
  expect(() => new Script(buildSnippet())).not.toThrow()
})

test('the snippet carries no module syntax and exposes the page API', () => {
  const snippet = buildSnippet()

  expect(snippet).not.toMatch(/^\s*(?:import|export)\s/m)
  expect(snippet).toContain(
    'globalThis.__inkline = { version: 1, run: runProbe, clear: removeOverlay, culprit: culpritById }',
  )
})

test('every probe file is part of the snippet', () => {
  const files = readdirSync(
    new URL('../../../../skills/nelcota-inkline/scripts/probe/', import.meta.url),
  )
    .filter((file) => file.endsWith('.ts') && !file.endsWith('.test.ts') && file !== 'types.ts')
    .map((file) => file.replace(/\.ts$/, ''))

  expect([...PROBE_FILES].sort()).toEqual(files.sort())
})

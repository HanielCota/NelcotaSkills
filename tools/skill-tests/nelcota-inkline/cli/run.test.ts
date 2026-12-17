import { expect, test } from 'bun:test'

import {
  scenarioUrl,
  unresolvedScenario,
} from '../../../../skills/nelcota-inkline/scripts/cli/run.ts'

const scenario = (url: string | null) => ({
  name: 'settings',
  steps: [],
  colorScheme: null,
  url,
})

test('a relative scenario URL resolves against the audited page or the open tab', () => {
  expect(scenarioUrl('/settings', 'http://localhost:5173/inbox')).toBe(
    'http://localhost:5173/settings',
  )
  expect(scenarioUrl('http://localhost:5173/a', null)).toBe('http://localhost:5173/a')
})

test('a relative scenario URL with no page to resolve against is found before the run', () => {
  expect(scenarioUrl('/settings', 'about:blank')).toBeNull()
  expect(unresolvedScenario([scenario(null), scenario('/settings')], 'about:blank')?.url).toBe(
    '/settings',
  )
  expect(unresolvedScenario([scenario('/settings')], 'http://localhost:5173/')).toBeNull()
})

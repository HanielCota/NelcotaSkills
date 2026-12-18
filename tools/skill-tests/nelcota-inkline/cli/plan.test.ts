import { expect, test } from 'bun:test'
import { fileURLToPath } from 'node:url'

import { parseArgs } from '#skills/nelcota-inkline/scripts/cli/args.ts'
import { resolvePlan } from '#skills/nelcota-inkline/scripts/cli/plan.ts'
import { selectorsOf } from '#skills/nelcota-inkline/scripts/cli/run.ts'

const EXAMPLE = fileURLToPath(
  new URL('../../../../skills/nelcota-inkline/examples/saas.html', import.meta.url),
)

const planFor = (...args: string[]) => {
  const parsed = parseArgs(['audit', ...args])

  if (!parsed.ok) throw new Error(parsed.error)

  return resolvePlan(parsed.value.positional, parsed.value.flags, null, process.cwd())
}

test('--tab without --cdp is a usage error, not a browser with no such tab', () => {
  const plan = planFor(EXAMPLE, '--tab', 'dashboard')

  expect(plan.ok ? null : plan.error).toContain('--tab picks a tab of a running Chrome')
  expect(planFor('--cdp', 'http://127.0.0.1:9222', '--tab', 'dashboard').ok).toBe(true)
})

test('--viewport with --breakpoint is a usage error, not a breakpoint silently dropped', () => {
  const plan = planFor(EXAMPLE, '--viewport', '390x844', '--breakpoint', 'nope')

  expect(plan.ok ? null : plan.error).toContain('--viewport replaces the breakpoints')
  expect(planFor(EXAMPLE, '--viewport', '390x844').ok).toBe(true)
})

test('every selector of the plan is checked: scope, ignore and the scenario steps', () => {
  const plan = {
    probe: { scope: 'main', ignore: ['.chart'], subpixel: 0.75, miss: 2, window: 6 },
    scenarios: [
      {
        name: 'menu',
        steps: [
          { click: '#a' },
          { wait: 200 },
          { press: 'Escape' },
          { waitFor: '[role=menu]' },
        ],
        colorScheme: null,
        url: null,
      },
    ],
  }

  expect(selectorsOf(plan)).toEqual(['main', '.chart', '#a', '[role=menu]'])
})

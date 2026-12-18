import { expect, test } from 'bun:test'

import { parseArgs } from '#skills/nelcota-inkline/scripts/cli/args.ts'
import { validateConfig } from '#skills/nelcota-inkline/scripts/cli/config.ts'
import { resolvePlan } from '#skills/nelcota-inkline/scripts/cli/plan.ts'

const config = {
  url: 'http://localhost:5173/dashboard',
  breakpoints: { desktop: 1440, laptop: '1024x768', mobile: 390 },
  scenarios: [
    {
      name: 'menu',
      colorScheme: 'dark',
      steps: [{ click: '[data-testid=user-menu]' }, { wait: 200 }],
    },
  ],
  thresholds: { miss: 3 },
  ignore: ['.chart'],
  failOn: 'miss',
}

test('a full config is read with phone heights for narrow widths', () => {
  const read = validateConfig(config)

  expect(read.ok).toBe(true)

  if (!read.ok) return

  expect(read.value.breakpoints).toEqual([
    { name: 'desktop', width: 1440, height: 900 },
    { name: 'laptop', width: 1024, height: 768 },
    { name: 'mobile', width: 390, height: 844 },
  ])
  expect(read.value.scenarios[0]).toEqual({
    name: 'menu',
    colorScheme: 'dark',
    url: null,
    steps: [{ click: '[data-testid=user-menu]' }, { wait: 200 }],
  })
})

const errorOf = (raw: unknown) => {
  const read = validateConfig(raw)

  return read.ok ? null : read.error
}

test('a malformed config says which field is wrong', () => {
  expect(errorOf({ breakpoints: 5 })).toContain('breakpoints must be an object')
  expect(errorOf({ scenarios: [{ name: 'x', steps: [{ tap: 'a' }] }] })).toContain(
    'scenarios[0].steps[0]',
  )
  expect(errorOf({ scenarios: [{ name: 'x', colorScheme: 'sepia' }] })).toContain('colorScheme')
  expect(errorOf({ thresholds: { miss: -1 } })).toContain('thresholds.miss')
  expect(errorOf({ failOn: 'always' })).toContain('failOn')
})

const planFor = (args: string[]) => {
  const parsed = parseArgs(['audit', ...args])
  const read = validateConfig(config)

  if (!parsed.ok || !read.ok) throw new Error('fixture is invalid')

  return resolvePlan(parsed.value.positional, parsed.value.flags, read.value, process.cwd())
}

test('flags win over the config, and the default state always runs first', () => {
  const plan = planFor(['--breakpoint', 'mobile', '--miss', '2'])

  expect(plan.ok).toBe(true)

  if (!plan.ok) return

  expect(plan.value.target).toBe('http://localhost:5173/dashboard')
  expect(plan.value.breakpoints.map((breakpoint) => breakpoint.name)).toEqual(['mobile'])
  expect(plan.value.scenarios.map((scenario) => scenario.name)).toEqual(['default', 'menu'])
  expect(plan.value.probe).toMatchObject({ miss: 2, ignore: ['.chart'] })
  expect(plan.value.failOn).toBe('miss')
})

test('unknown breakpoint or scenario names are errors', () => {
  expect(planFor(['--breakpoint', 'tablet'])).toEqual({
    ok: false,
    error: 'unknown breakpoint "tablet"',
  })
  expect(planFor(['--scenario', 'nope'])).toEqual({
    ok: false,
    error: 'unknown scenario "nope"',
  })
})

test('a size the browser cannot take is refused', () => {
  expect(errorOf({ breakpoints: { phone: '0x0' } })).toContain('breakpoints.phone')
  expect(errorOf({ breakpoints: { phone: 390.5 } })).toContain('breakpoints.phone')
  expect(errorOf({ breakpoints: { phone: { width: -390, height: 844 } } })).toContain(
    'breakpoints.phone',
  )

  const viewport = planFor(['--viewport', '0x900'])

  expect(viewport.ok ? null : viewport.error).toContain('--viewport')
})

test('thresholds must be finite and keep their order', () => {
  expect(errorOf({ thresholds: { window: Number.POSITIVE_INFINITY } })).toContain(
    'thresholds.window',
  )
  expect(planFor(['--window', '0'])).toEqual({
    ok: false,
    error: 'window (0px) must be larger than subpixel (0.75px)',
  })
  expect(planFor(['--miss', '0.5'])).toEqual({
    ok: false,
    error: 'miss (0.5px) must be at least subpixel (0.75px)',
  })
})

test('unknown keys, invalid string fields, and a custom "default" scenario are refused', () => {
  expect(errorOf({ bogus: true })).toContain('unknown config key "bogus"')
  expect(errorOf({ url: 123 })).toContain('url must be a non-empty string')
  expect(errorOf({ scope: '' })).toContain('scope must be a non-empty string')
  expect(errorOf({ scenarios: [{ name: 'x', url: 42 }] })).toContain('scenarios[0].url')
  expect(errorOf({ scenarios: [{ name: 'default' }] })).toContain('cannot be "default"')
})

test('two scenarios or breakpoints with the same name, or names that read the same in a file name, are rejected', () => {
  const twice = validateConfig({
    scenarios: [
      { name: 'menu', steps: [{ click: '#a' }] },
      { name: 'menu', colorScheme: 'dark' },
    ],
  })
  const sameFile = validateConfig({ breakpoints: { 'wide desk': 1440, 'wide-desk': 1280 } })

  expect(twice.ok ? null : twice.error).toContain('scenario "menu" is named twice')
  expect(sameFile.ok ? null : sameFile.error).toContain('breakpoint "wide-desk" is named twice')
  expect(validateConfig({ scenarios: [{ name: 'menu' }, { name: 'dark' }] }).ok).toBe(true)
})

import { expect, test } from 'bun:test'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { parseArgs } from '#skills/nelcota-focus/scripts/cli/args.ts'
import {
  DEFAULT_VIEWPORTS,
  parseViewport,
  resolvePlan,
  targetOf,
} from '#skills/nelcota-focus/scripts/cli/plan.ts'

test('audit reads its target and flags, in either flag form', () => {
  const parsed = parseArgs([
    'audit',
    'http://localhost:5173',
    '--viewport=1024x768',
    '--opener',
    '#open',
    '--max-stops',
    '40',
    '--fail-on',
    'issue',
    '--no-shots',
  ])

  expect(parsed.ok).toBe(true)

  if (!parsed.ok) return

  expect(parsed.value.positional).toEqual(['http://localhost:5173'])
  expect(parsed.value.flags).toMatchObject({
    viewports: ['1024x768'],
    opener: ['#open'],
    maxStops: 40,
    failOn: 'issue',
    shots: false,
  })
})

test('a typo or a bad value stops the run instead of skipping a check', () => {
  expect(parseArgs(['audit', '--fail-on-miss']).ok).toBe(false)
  expect(parseArgs(['audit', '--fail-on', 'miss']).ok).toBe(false)
  expect(parseArgs(['audit', '--max-stops', '0']).ok).toBe(false)
  expect(parseArgs(['audit', '--max-stops', '']).ok).toBe(false)
  expect(parseArgs(['audit', '--opener']).ok).toBe(false)
  expect(parseArgs(['lint']).ok).toBe(false)
})

test('no command or --help is help', () => {
  expect(parseArgs([])).toMatchObject({ ok: true, value: { command: 'help' } })
  expect(parseArgs(['--help'])).toMatchObject({ ok: true, value: { command: 'help' } })
})

test('a viewport is WxH within sane bounds', () => {
  expect(parseViewport('390x844')).toEqual({
    ok: true,
    value: { name: '390x844', width: 390, height: 844 },
  })
  expect(parseViewport('390').ok).toBe(false)
  expect(parseViewport('50x50').ok).toBe(false)
})

test('a file on disk becomes a file URL, a URL stays one, anything else is refused', () => {
  const dir = mkdtempSync(join(tmpdir(), 'focus-plan-'))

  expect(targetOf('.', dir)).toMatchObject({ ok: true })
  expect(targetOf('https://example.test/page', dir)).toEqual({
    ok: true,
    value: 'https://example.test/page',
  })
  expect(targetOf('not a page', dir).ok).toBe(false)
})

test('the plan defaults to a desktop and a narrow viewport, and needs a page unless it attaches', () => {
  const flags = parseArgs(['audit'])

  if (!flags.ok) throw new Error(flags.error)

  expect(resolvePlan([], flags.value.flags, process.cwd()).ok).toBe(false)

  const attached = resolvePlan(
    [],
    { ...flags.value.flags, cdp: 'http://127.0.0.1:9222' },
    process.cwd(),
  )

  expect(attached).toMatchObject({
    ok: true,
    value: { target: null, viewports: DEFAULT_VIEWPORTS },
  })
})

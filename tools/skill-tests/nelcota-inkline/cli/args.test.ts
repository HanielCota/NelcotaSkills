import { expect, test } from 'bun:test'

import { parseArgs } from '../../../../skills/nelcota-inkline/scripts/cli/args.ts'

test('audit reads its target and flags, in either flag form', () => {
  const parsed = parseArgs([
    'audit',
    'http://localhost:5173',
    '--viewport=1024x768',
    '--breakpoint',
    'desktop,mobile',
    '--ignore',
    '.chart',
    '--miss',
    '3',
  ])

  expect(parsed.ok).toBe(true)

  if (!parsed.ok) return

  expect(parsed.value.command).toBe('audit')
  expect(parsed.value.positional).toEqual(['http://localhost:5173'])
  expect(parsed.value.flags).toMatchObject({
    viewport: '1024x768',
    breakpoints: ['desktop', 'mobile'],
    ignore: ['.chart'],
    miss: 3,
  })
})

test('CI switches set the failure level', () => {
  const miss = parseArgs(['audit', 'a.html', '--fail-on-miss'])
  const strict = parseArgs(['audit', 'a.html', '--strict'])

  expect(miss.ok && miss.value.flags.failOn).toBe('miss')
  expect(strict.ok && strict.value.flags.failOn).toBe('warn')
})

test('a typo stops the run instead of skipping a check', () => {
  expect(parseArgs(['audit', '--fail-on-misses'])).toEqual({
    ok: false,
    error: 'unknown flag --fail-on-misses',
  })
  expect(parseArgs(['audit', '--miss', 'two'])).toEqual({
    ok: false,
    error: '--miss needs a number of pixels, got "two"',
  })
  expect(parseArgs(['audit', '--cdp'])).toEqual({ ok: false, error: '--cdp needs a value' })
  expect(parseArgs(['inspect'])).toEqual({ ok: false, error: 'unknown command "inspect"' })
})

test('no arguments, or --help, asks for help', () => {
  expect(parseArgs([]).ok && parseArgs([])).toMatchObject({ value: { command: 'help' } })
  expect(parseArgs(['--help'])).toMatchObject({ value: { command: 'help' } })
})

test('a blank value is refused instead of read as zero', () => {
  expect(parseArgs(['audit', '--window='])).toEqual({
    ok: false,
    error: '--window needs a value',
  })
  expect(parseArgs(['audit', '--miss', ' '])).toEqual({
    ok: false,
    error: '--miss needs a number of pixels, got " "',
  })
  expect(parseArgs(['audit', '--subpixel', 'Infinity'])).toEqual({
    ok: false,
    error: '--subpixel needs a number of pixels, got "Infinity"',
  })
})

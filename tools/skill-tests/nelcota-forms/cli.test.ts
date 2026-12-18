import { expect, test } from 'bun:test'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

import { parseArgs } from '#skills/nelcota-forms/scripts/cli/args.ts'
import { filledFieldsOf } from '#skills/nelcota-forms/scripts/cli/autofill.ts'
import { groupFindings } from '#skills/nelcota-forms/scripts/cli/findings.ts'
import {
  DEFAULT_VIEWPORTS,
  parseViewport,
  resolvePlan,
  targetOf,
} from '#skills/nelcota-forms/scripts/cli/plan.ts'
import { typedValue } from '#skills/nelcota-forms/scripts/cli/profile.ts'

test('audit reads its target and flags, in either flag form', () => {
  const parsed = parseArgs([
    'audit',
    'http://localhost:5173/cadastro',
    '--viewport=1024x768',
    '--fail-on',
    'issue',
    '--no-submit',
    '--no-shots',
    '--scope',
    '#checkout',
  ])

  expect(parsed.ok).toBe(true)

  if (!parsed.ok) return

  expect(parsed.value.positional).toEqual(['http://localhost:5173/cadastro'])
  expect(parsed.value.flags).toMatchObject({
    viewports: ['1024x768'],
    failOn: 'issue',
    submit: false,
    shots: false,
    scope: '#checkout',
  })
})

test('a typo or a bad value stops the run instead of skipping a check', () => {
  expect(parseArgs(['audit', '--no-submits']).ok).toBe(false)
  expect(parseArgs(['audit', '--fail-on', 'miss']).ok).toBe(false)
  expect(parseArgs(['audit', '--format', 'yaml']).ok).toBe(false)
  expect(parseArgs(['audit', '--scope']).ok).toBe(false)
  expect(parseArgs(['lint']).ok).toBe(false)
  expect(parseArgs([])).toMatchObject({ ok: true, value: { command: 'help' } })
})

test('a narrow viewport is audited as a phone', () => {
  expect(parseViewport('375x667')).toEqual({
    ok: true,
    value: { name: '375x667', width: 375, height: 667, mobile: true },
  })
  expect(parseViewport('1440x900')).toMatchObject({ ok: true, value: { mobile: false } })
  expect(parseViewport('50x50').ok).toBe(false)
})

test('a file, or a file:// URL, is served locally: autofill does not work on file://', () => {
  const dir = mkdtempSync(join(tmpdir(), 'forms-plan-'))
  const page = join(dir, 'form.html')

  writeFileSync(page, '<form></form>')

  expect(targetOf('form.html', dir)).toEqual({ ok: true, value: { url: null, local: page } })
  expect(targetOf(pathToFileURL(page).href, dir)).toEqual({
    ok: true,
    value: { url: null, local: page },
  })
  expect(targetOf('https://example.test/cadastro', dir)).toEqual({
    ok: true,
    value: { url: 'https://example.test/cadastro', local: null },
  })
  expect(targetOf('ftp://example.test', dir).ok).toBe(false)
  expect(targetOf('no such page', dir).ok).toBe(false)
})

test('the plan audits a desktop and a phone, and needs a page unless it attaches', () => {
  const parsed = parseArgs(['audit'])

  if (!parsed.ok) throw new Error(parsed.error)

  expect(resolvePlan([], parsed.value.flags, process.cwd()).ok).toBe(false)
  expect(
    resolvePlan([], { ...parsed.value.flags, cdp: 'http://127.0.0.1:9222' }, process.cwd()),
  ).toMatchObject({
    ok: true,
    value: { target: { url: null, local: null }, viewports: DEFAULT_VIEWPORTS },
  })
})

test("autofill's event keeps one entry per field, and skips what it cannot read", () => {
  const params = {
    filledFields: [
      {
        fieldId: 7,
        autofillType: 'ZIP code',
        fillingStrategy: 'autofillInferred',
        value: '01310-100',
      },
      { fieldId: 'x' },
      null,
    ],
  }

  expect(filledFieldsOf(params)).toEqual([
    [7, { type: 'ZIP code', strategy: 'autofillInferred', value: '01310-100' }],
  ])
  expect(filledFieldsOf({})).toEqual([])
})

test('guessed fields are one finding that lists each token; other findings keep their own cause', () => {
  const findings = groupFindings([
    {
      rule: 'autofill-guess',
      sel: '#cep (autocomplete="postal-code")',
      cause: 'no autocomplete token: Chrome guessed these from their labels',
    },
    {
      rule: 'autofill-guess',
      sel: '#cidade (autocomplete="address-level2")',
      cause: 'no autocomplete token: Chrome guessed these from their labels',
    },
    {
      rule: 'lost-on-error',
      sel: '#cep',
      cause: 'the server answered 500 and the page emptied what was typed',
    },
  ])

  expect(
    findings.map((finding) => `${finding.id} ${finding.rule} ${String(finding.n)}`),
  ).toEqual(['F1 lost-on-error 1', 'F2 autofill-guess 2'])
})

test('fields autofill left empty get a value in their own format', () => {
  expect(typedValue('cpf', 'text')).toBe('529.982.247-25')
  expect(typedValue(null, 'date')).toBe('1990-03-15')
  expect(typedValue(null, 'password')).toBe('Teste-de-senha-2026')
  expect(typedValue(null, 'text')).toBe('Teste')
})

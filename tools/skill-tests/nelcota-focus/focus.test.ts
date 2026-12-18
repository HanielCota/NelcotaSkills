// End to end: the CLI in a real Chromium against examples/. Skipped on machines without one.

import { afterAll, describe, expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { isReport } from '#skills/nelcota-focus/scripts/cli/report.ts'
import { findBrowser } from '#skills/nelcota-focus/scripts/kit/browser.ts'

const CLI = fileURLToPath(
  new URL('../../../skills/nelcota-focus/scripts/focus.ts', import.meta.url),
)
const EXAMPLES = fileURLToPath(
  new URL('../../../skills/nelcota-focus/examples/', import.meta.url),
)
const BROWSER_TIMEOUT = 120_000

const work = mkdtempSync(join(tmpdir(), 'focus-test-'))

const cli = (...args: string[]) => {
  const result = spawnSync(process.execPath, [CLI, ...args], {
    cwd: work,
    encoding: 'utf8',
    timeout: BROWSER_TIMEOUT,
  })

  return { code: result.status, stdout: result.stdout }
}

const audit = (example: string, out: string, ...flags: string[]) => {
  const result = cli(
    'audit',
    join(EXAMPLES, example),
    '--out',
    out,
    '--viewport',
    '1280x800',
    ...flags,
  )
  const report: unknown = JSON.parse(readFileSync(join(work, out, 'report.json'), 'utf8'))

  if (!isReport(report)) throw new Error(`${out}/report.json is not a nelcota-focus report`)

  return { ...result, report, findings: report.runs[0]?.findings ?? [] }
}

const findsEveryPlantedFailure = () => {
  const { code, findings } = audit('broken.html', 'before', '--fail-on', 'issue')
  const seen = findings.map((finding) => `${finding.sev} ${finding.rule}`)

  expect(code).toBe(1)
  expect(seen).toEqual([
    'issue no-ring',
    'issue hidden-focus',
    'issue hidden-focus',
    'issue obscured',
    'issue obscured',
    'issue unreachable',
    'issue no-name',
    'issue no-focus-in',
    'issue no-focus-in',
    'issue trap-leak',
    'issue no-escape',
    'warn order',
    'warn no-arrows',
    'warn handmade-modal',
  ])
  expect(findings.find((finding) => finding.rule === 'no-ring')?.cause).toBe(
    ':focus { outline: none } in inline <style>',
  )
  expect(findings.find((finding) => finding.rule === 'hidden-focus')?.cause).toContain(
    'nav.drawer',
  )
  expect(findings.findLast((finding) => finding.rule === 'hidden-focus')?.cause).toContain(
    'div.answer (overflow: hidden, 0px tall)',
  )
  expect(findings.find((finding) => finding.rule === 'obscured')?.cause).toContain(
    'div.cookies',
  )
  expect(findings.find((finding) => finding.rule === 'order')?.cause).toContain(
    'flex-direction: row-reverse',
  )
  expect(findings.find((finding) => finding.rule === 'unreachable')?.n).toBe(3)
  expect(existsSync(join(work, 'before', '1280x800.png'))).toBe(true)
}

const fixedPagePasses = () => {
  const fixed = audit('fixed.html', 'after', '--fail-on', 'warn', '--no-shots')

  expect(fixed.code).toBe(0)
  expect(fixed.report.total).toMatchObject({ issue: 0, warn: 0, errors: 0 })

  const compared = cli('compare', 'before', 'after')

  expect(compared.code).toBe(0)
  expect(compared.stdout).toContain('1280x800: issue 11 → 0 · warn 3 → 0')
}

describe.skipIf(findBrowser(null) === null)('nelcota-focus in a real browser', () => {
  test(
    'finds every planted keyboard failure, each with its cause, and exits 1 with --fail-on issue',
    findsEveryPlantedFailure,
    BROWSER_TIMEOUT,
  )

  test(
    'passes the same page fixed with native features, and compare shows the drop',
    fixedPagePasses,
    BROWSER_TIMEOUT,
  )
})

test('a page that does not exist is a usage error, not a pass', () => {
  expect(cli('audit', 'no-such-page.html').code).toBe(2)
})

afterAll(() => rmSync(work, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }))

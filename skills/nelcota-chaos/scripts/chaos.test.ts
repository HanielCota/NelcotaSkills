// End to end: the CLI in a real Chromium against examples/saas. Skipped on machines without one.

import { describe, expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { findBrowser } from './cli/browser.ts'
import { isReport } from './cli/report.ts'

const CLI = fileURLToPath(new URL('./chaos.ts', import.meta.url))
const EXAMPLE = fileURLToPath(new URL('../examples/saas/', import.meta.url))
const BROWSER_TIMEOUT = 240_000

const work = mkdtempSync(join(tmpdir(), 'chaos-test-'))

// The example's config has no leading dot so it ships in the .zip; a project would name it .chaosrc.json.
const cli = (...args: string[]) => {
  const result = spawnSync(process.execPath, [CLI, ...args, '--config', 'chaosrc.json'], { cwd: EXAMPLE, encoding: 'utf8', timeout: BROWSER_TIMEOUT })

  return { code: result.status, stdout: result.stdout, stderr: result.stderr }
}

const readOut = (out: string) => {
  const report: unknown = JSON.parse(readFileSync(join(work, out, 'report.json'), 'utf8'))

  if (!isReport(report)) throw new Error(`${out}/report.json is not a nelcota-chaos report`)


  return report
}

const causesOf = (out: string) => readOut(out).groups.map((group) => `${group.cause.kind} ${group.cause.sig}`)

// Every planted bug of index.html, by its root cause: what an agent would fix.
const PLANTED = [
  'nowrap-text header.topbar > nav.tabs',
  'flex-min-width section.card > div.account > div',
  'clip-without-ellipsis ul.activity > li > span.activity-title',
  'fixed-height main > section.card > p.plan-desc',
  'low-contrast main > section.card > p.hint',
  'small-target header.topbar > div.actions > button.icon-btn',
  'no-image-fallback section.card > div.account > img.avatar',
  'no-empty-state div.table-wrap > table > tbody',
  'no-error-state main',
  'endless-loading main > section.card.wide.invoices > p.spinner',
  'ancestor-clip main > section.card.wide.invoices',
  'no-submit-lock #pay-now',
  'raw-value tbody > tr > td',
  'unreserved-space main > section.card',
]

const findsEveryPlantedBug = () => {
  const { code } = cli('audit', '--viewports', '1280,375', '--out', join(work, 'before'), '--strict', '--no-shots')
  const causes = causesOf('before')

  expect(code).toBe(1)

  for (const planted of PLANTED) expect(causes).toContain(planted)
}

const leavesTheControlsAlone = () => {
  // The names print "null" when the API blanks them (a real bug); their layout is what the control checks.
  const causes = causesOf('before')
    .filter((cause) => !cause.startsWith('raw-value'))
    .join('\n')

  // Ellipsis with min-width: 0, a positioned badge, a table that scrolls in its own box, sr-only text, initials.
  expect(causes).not.toContain('span.member-name')
  expect(causes).not.toContain('span.badge')
  expect(causes).not.toMatch(/div\.table-wrap$/m)
  expect(causes).not.toContain('wide-content')
  expect(causes).not.toContain('sr-only')
  expect(causes).not.toContain('ul.team > li.member > img')
}

const fixedPagePassesWithoutRegressions = () => {
  const { code, stdout } = cli('audit', 'fixed.html', '--against', join(work, 'before'), '--out', join(work, 'after'), '--strict', '--no-shots', '--format', 'text')

  expect(readOut('after').groups).toEqual([])
  expect(stdout).toContain('groups fixed')
  expect(stdout).not.toContain('REGRESSION')
  expect(code).toBe(0)
}

const writesNeverReachTheServer = () => {
  const report = readOut('before')
  const doubleSubmit = report.groups.find((group) => group.cause.kind === 'no-submit-lock')

  // The stubbed POSTs were counted, so the guard saw both clicks and answered them itself.
  expect(doubleSubmit?.metric).toBe(2)
}

// The shortcuts the skill forbids: hiding page overflow on body, and an ellipsis on money or an error.
const CHEATS = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Cheats</title>
<style>
body { margin: 0; overflow-x: hidden; font: 16px system-ui; }
.row { display: flex; gap: 12px; padding: 16px; }
.code { white-space: nowrap; }
.price { width: 90px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.error { width: 120px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
</style></head>
<body>
<div class="row"><span>Reference</span><span class="code">ORDER-2026-12-17-ABCDEFGHIJKLMNOPQRSTUVWXYZ-0001</span></div>
<p class="price">Total: $1,234,567.89</p>
<p class="error" role="alert">Payment failed: card declined by the issuing bank</p>
</body></html>`

const catchesTheForbiddenShortcuts = () => {
  const page = join(work, 'cheats.html')

  writeFileSync(page, CHEATS)

  const { code } = cli('audit', page, '--scenarios', 'viewport', '--viewports', '375', '--out', join(work, 'cheats'), '--fail-on', 'critical', '--no-shots')
  const groups = readOut('cheats').groups.map((group) => [group.sev, group.cause.kind, group.cause.sig, group.cause.css ?? ''])

  expect(code).toBe(1)
  expect(groups).toContainEqual(['critical', 'masked-overflow', 'html > body', 'overflow-x: hidden'])
  expect(groups).toContainEqual(['major', 'critical-truncated', 'p.price', 'text-overflow: ellipsis'])
  expect(groups).toContainEqual(['major', 'critical-truncated', 'p.error', 'text-overflow: ellipsis'])
}

const badConfigExitsTwo = () => {
  expect(cli('audit', '--fail-on', 'loud').code).toBe(2)
  expect(cli('audit', 'missing-page.html').code).toBe(2)
}

describe.skipIf(findBrowser(null) === null)('with a real Chromium', () => {
  test('finds every planted bug of examples/saas by its cause', findsEveryPlantedBug, BROWSER_TIMEOUT)

  test('passes the well-built controls in the same page', leavesTheControlsAlone)

  test('the fixed page passes with no regressions', fixedPagePassesWithoutRegressions, BROWSER_TIMEOUT)

  test('double submit is measured with the write guard on', writesNeverReachTheServer)

  test('catches overflow hidden on body and truncated money and errors', catchesTheForbiddenShortcuts, BROWSER_TIMEOUT)
})

test('usage and config errors exit with 2', badConfigExitsTwo)

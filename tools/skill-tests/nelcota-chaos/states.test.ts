// End to end, in a real Chromium: what an error screen must show, read against everything the baseline had, and the
// side-by-side image of a run that only fails after the change. Skipped on machines without one.

import { afterAll, describe, expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { isReport } from '#skills/nelcota-chaos/scripts/cli/report.ts'
import { findBrowser } from '#skills/nelcota-chaos/scripts/kit/browser.ts'

const CLI = fileURLToPath(
  new URL('../../../skills/nelcota-chaos/scripts/chaos.ts', import.meta.url),
)
const BROWSER_TIMEOUT = 240_000

const work = mkdtempSync(join(tmpdir(), 'chaos-states-'))

afterAll(() => {
  rmSync(work, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 })
})

const LOAD_TEAM = (onError: string) => `<script>
fetch('api/team.json').then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() })
  .then((team) => { document.getElementById('list').innerHTML = team.items.map((item) => '<li>' + item.name + '</li>').join('') })
  .catch(() => { ${onError} })
</script>`

const page = (body: string, onError: string) =>
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Team</title><style>body{font:16px/1.5 sans-serif;color:#111;background:#fff;margin:24px}</style></head><body><main><h1>Team</h1><ul id="list"></ul>${body}</main>${LOAD_TEAM(onError)}</body></html>`

// A failed load that shows nothing, beside a footer longer than any snapshot cap.
const SILENT = page(
  `<footer><p>By using this service you agree to the terms of use and the privacy policy. We process your data to provide the service, improve it and keep it secure, as described in our policy, which you can read at any time from the settings page of your account.</p></footer>`,
  '',
)

// A failed load that says so, beside a progress bar that shows how far a profile got: not a loader.
const ANSWERED = page(
  `<p>Profile 40% complete</p><div role="progressbar" aria-label="Profile" aria-valuenow="40" aria-valuemin="0" aria-valuemax="100" style="width:200px;height:8px;background:#333"><div style="width:40%;height:100%;background:#0a0"></div></div>`,
  `document.getElementById('list').outerHTML = '<p role="alert">Could not load the team. Try again.</p>'`,
)

const audit = (...args: string[]) => {
  const result = spawnSync(
    process.execPath,
    [CLI, 'audit', ...args, '--scenarios', 'error', '--viewports', '1280'],
    { cwd: work, encoding: 'utf8', timeout: BROWSER_TIMEOUT },
  )

  return { code: result.status, stdout: result.stdout, stderr: result.stderr }
}

const kindsOf = (out: string) => {
  const report: unknown = JSON.parse(readFileSync(join(work, out, 'report.json'), 'utf8'))

  if (!isReport(report)) throw new Error(`${out}/report.json is not a nelcota-chaos report`)

  return report.groups.flatMap((group) => group.kinds)
}

const writePages = () => {
  mkdirSync(join(work, 'api'), { recursive: true })
  writeFileSync(
    join(work, 'api', 'team.json'),
    JSON.stringify({ items: [{ name: 'Ana' }, { name: 'Bruno' }] }),
  )
  writeFileSync(join(work, 'silent.html'), SILENT)
  writeFileSync(join(work, 'answered.html'), ANSWERED)
}

const longTextIsNotFeedback = () => {
  writePages()
  audit('silent.html', '--out', 'silent', '--no-shots')

  expect(kindsOf('silent')).toContain('silent-error')
}

const determinateProgressIsNotALoader = () => {
  writePages()
  audit('answered.html', '--out', 'answered', '--no-shots')

  expect(kindsOf('answered')).not.toContain('stuck-loading')
  expect(kindsOf('answered')).not.toContain('silent-error')
}

// The earlier run found nothing, so it has no screenshot: the regression still gets its side-by-side image.
const newFailureGetsACompareImage = () => {
  writePages()
  audit('answered.html', '--out', 'clean')

  const after = audit('silent.html', '--against', 'clean', '--out', 'broken')

  expect(after.code).toBe(1)
  expect(existsSync(join(work, 'broken', 'compare-error@1280.png'))).toBe(true)
}

describe.skipIf(findBrowser(null) === null)('error screens in a real Chromium', () => {
  test(
    'a long text the page already had does not pass for the error message',
    longTextIsNotFeedback,
    BROWSER_TIMEOUT,
  )

  test(
    'a progress bar with a value is not a stuck loader',
    determinateProgressIsNotALoader,
    BROWSER_TIMEOUT,
  )

  test(
    'a run that fails only after the change gets a compare image',
    newFailureGetsACompareImage,
    BROWSER_TIMEOUT,
  )
})

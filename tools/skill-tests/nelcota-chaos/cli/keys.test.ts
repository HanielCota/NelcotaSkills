// A "press" step in a real Chromium: Escape closes a popover and a modal dialog, a letter types, Enter submits.
// Without the virtual key code Chrome receives the key but runs none of its default actions.

import { expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

import { findBrowser } from '#skills/nelcota-chaos/scripts/cli/browser.ts'

const RUNNER = fileURLToPath(new URL('keys-runner.ts', import.meta.url))
const BROWSER_TIMEOUT = 60_000

const keysActInTheBrowser = () => {
  const result = spawnSync(process.execPath, [RUNNER], {
    encoding: 'utf8',
    timeout: BROWSER_TIMEOUT,
  })

  expect(result.stderr).toBe('')
  expect(JSON.parse(result.stdout)).toEqual({
    popoverOpen: false,
    dialogOpen: false,
    typed: 'a',
    sent: 'yes',
  })
}

test.skipIf(findBrowser(null) === null)(
  'pressed keys run their default action in Chromium',
  keysActInTheBrowser,
  BROWSER_TIMEOUT,
)

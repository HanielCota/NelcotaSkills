// End to end on the pages real apps produce: buttons centered by flex, right-to-left text, Tailwind v4 tokens,
// error pages, empty pages and hash URLs. A local server answers each one. Skipped without a Chromium.

import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync } from 'node:fs'
import { rm } from 'node:fs/promises'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { findBrowser } from './cli/browser.ts'
import type { Report } from './cli/report.ts'

const CLI = fileURLToPath(new URL('./inkline.ts', import.meta.url))
const TIMEOUT = 90_000

const page = (body: string, head = '') => `<!doctype html><html><head><style>body{margin:0;font:14px/20px sans-serif}${head}</style></head><body>${body}</body></html>`

const icon = '<svg width="16" height="16" viewBox="0 0 16 16"><rect x="2" y="2" width="12" height="12" fill="currentColor"/></svg>'

const PAGES: Record<string, { body: string; status?: number }> = {
  '/buttons': {
    body: page(
      ['Sign in', 'Create an account', 'Sign out', 'Help'].map((label) => `<a class="button">${label}</a>`).join(''),
      '.button{display:flex;justify-content:center;width:240px;padding:8px 0;margin:8px;border:1px solid #ccc}',
    ),
  },
  '/rtl': {
    body: page(
      `<nav dir="rtl">${['البريد', 'المشاريع الجديدة', 'المهام', 'التقارير الشهرية'].map((label, index) => `<a class="row">${icon}<span>${label}</span><span class="count">${String(index + 3)}</span></a>`).join('')}</nav>`,
      'nav{width:260px}.row{display:flex;align-items:center;gap:8px;padding:8px 12px}.count{margin-inline-start:auto}',
    ),
  },
  '/tailwind': {
    body: page(
      ['Inbox', 'Projects', 'Tasks'].map((label) => `<a class="row">${icon}<span>${label}</span></a>`).join(''),
      ':root,:host{--spacing:.25rem}.row{display:flex;align-items:center;gap:calc(var(--spacing) * 2);padding:calc(var(--spacing) * 3)}',
    ),
  },
  '/wrap': {
    body: page(
      ['Inbox', 'Projects shared with the whole design team', 'Tasks', 'Reports and monthly summaries'].map((label) => `<a class="row">${icon}<span>${label}</span></a>`).join(''),
      '.row{display:flex;align-items:center;gap:8px;width:160px;padding:8px 12px}.row svg{flex:none}',
    ),
  },
  '/error': { body: page('<p>Internal error</p><p>Try again</p><p>Later</p>'), status: 500 },
  '/empty': { body: page('') },
}

// node:http rather than Bun.serve: the test DOM replaces the global Response.
const server = createServer((request, response) => {
  const found = PAGES[new URL(request.url ?? '/', 'http://x').pathname]

  response.writeHead(found?.status ?? (found === undefined ? 404 : 200), { 'content-type': 'text/html; charset=utf-8' })
  response.end(found?.body ?? 'not found')
})

const site = { origin: '' }
const work = mkdtempSync(join(tmpdir(), 'inkline-edge-'))

beforeAll(async () => {
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))

  site.origin = `http://127.0.0.1:${String((server.address() as AddressInfo).port)}`
})

// Windows can hold the folder for a moment after the last browser exits; a leftover temp folder is harmless.
afterAll(async () => {
  server.close()
  await rm(work, { recursive: true, force: true, maxRetries: 10 }).catch(() => undefined)
})

// Asynchronous on purpose: a blocking spawn would also block the server above from answering the browser.
const audit = (out: string, ...args: string[]) =>
  new Promise<{ code: number | null; report: Report | null }>((resolve) => {
    const child = spawn(process.execPath, [CLI, 'audit', ...args, '--out', out, '--no-shots'], { cwd: work, stdio: 'ignore' })

    child.once('exit', (code) => {
      const file = join(work, out, 'report.json')

      resolve({ code, report: existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as Report) : null })
    })
  })

describe.skipIf(findBrowser(null) === null)('inkline on edge pages', () => {
  test(
    'text centered by flex in buttons of different lengths is not a miss',
    async () => {
      const { code, report } = await audit('buttons', `${site.origin}/buttons`, '--strict')

      expect(report?.total).toMatchObject({ miss: 0, warn: 0 })
      expect(code).toBe(0)
    },
    TIMEOUT,
  )

  test(
    'right-to-left rows line up on their right edge and their counts on the left',
    async () => {
      const { code, report } = await audit('rtl', `${site.origin}/rtl`, '--strict')

      expect(report?.total).toMatchObject({ miss: 0, warn: 0 })
      expect(report?.runs[0]?.sum.ok).toBeGreaterThan(0)
      expect(code).toBe(0)
    },
    TIMEOUT,
  )

  test(
    'a label that wraps to two lines in a centered row is centered on its whole block',
    async () => {
      const { report } = await audit('wrap', `${site.origin}/wrap`)

      expect(report?.total).toMatchObject({ miss: 0, warn: 0 })
    },
    TIMEOUT,
  )

  test(
    'the spacing scale comes from Tailwind v4 --spacing in a ":root, :host" rule',
    async () => {
      const { report } = await audit('tailwind', `${site.origin}/tailwind`)

      expect(report?.runs[0]?.scale).toEqual({ base: 4, src: '--spacing' })
    },
    TIMEOUT,
  )

})

describe.skipIf(findBrowser(null) === null)('inkline on pages it cannot audit', () => {
  test(
    'an error page and an empty page fail the run with exit 3, even with nothing over the limit',
    async () => {
      const failed = await audit('error', `${site.origin}/error`, '--fail-on-miss')
      const empty = await audit('empty', `${site.origin}/empty`)

      expect(failed.code).toBe(3)
      expect(failed.report?.runs[0]?.error).toContain('HTTP 500')
      expect(empty.code).toBe(3)
      expect(empty.report?.runs[0]?.error).toContain('nothing to measure')
    },
    TIMEOUT,
  )

  test(
    'a URL with a #fragment loads again at every breakpoint',
    async () => {
      const { code, report } = await audit('hash', `${site.origin}/tailwind#top`, '--breakpoint', 'desktop')
      const twice = await audit('hash2', `${site.origin}/tailwind#top`, '--viewport', '800x600')

      expect(code).toBe(0)
      expect(report?.total.errors).toBe(0)
      expect(twice.report?.total.errors).toBe(0)
    },
    TIMEOUT,
  )
})

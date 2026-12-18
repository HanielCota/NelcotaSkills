// End to end: a write from a cross-site frame never reaches its server. Only a Chromium with site isolation runs
// such a frame in its own process, out of the page's request interception; the headless shell does not, so this
// test looks for Playwright's full Chromium and is skipped without one.

import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const CLI = fileURLToPath(
  new URL('../../../skills/nelcota-chaos/scripts/chaos.ts', import.meta.url),
)
const BROWSER_TIMEOUT = 240_000
const EXECUTABLES = [
  join('chrome-win64', 'chrome.exe'),
  join('chrome-linux', 'chrome'),
  join('chrome-linux64', 'chrome'),
  join('chrome-mac', 'Chromium.app', 'Contents', 'MacOS', 'Chromium'),
]

const playwrightRoots = () =>
  [
    process.env['PLAYWRIGHT_BROWSERS_PATH'],
    join(process.env['LOCALAPPDATA'] ?? homedir(), 'ms-playwright'),
    join(homedir(), '.cache', 'ms-playwright'),
    join(homedir(), 'Library', 'Caches', 'ms-playwright'),
  ].filter((root): root is string => root !== undefined && existsSync(root))

// Full Chromium, not the headless shell: its folders are chromium-<build>.
const fullChromium = () => {
  const folders = playwrightRoots().flatMap((root) =>
    readdirSync(root)
      .filter((name) => /^chromium-\d+$/.test(name))
      .map((name) => join(root, name)),
  )

  return (
    folders
      .flatMap((folder) => EXECUTABLES.map((file) => join(folder, file)))
      .find((file) => existsSync(file)) ?? null
  )
}

const BROWSER = fullChromium()
const requests: string[] = []
const servers: Server[] = []
const work = mkdtempSync(join(tmpdir(), 'chaos-frames-'))

const PAGE = (
  framePort: number,
) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Guard</title></head><body><main><h1>Guard</h1>
<iframe title="Payment" src="http://localhost:${String(framePort)}/frame.html" width="300" height="100"></iframe>
<script>fetch('/page-write', { method: 'POST', body: 'x' })</script></main></body></html>`

const FRAME = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Frame</title></head><body><p>frame</p>
<script>fetch('/frame-alive').then(() => fetch('/frame-write', { method: 'POST', body: 'x' }))</script></body></html>`

const answer =
  (framePort: () => number) => (request: IncomingMessage, response: ServerResponse) => {
    const path = new URL(request.url ?? '/', 'http://x').pathname

    requests.push(`${request.method ?? ''} ${path}`)
    response.setHeader('cache-control', 'no-store')

    if (path === '/page.html' || path === '/frame.html') {
      response.setHeader('content-type', 'text/html')
      response.end(path === '/page.html' ? PAGE(framePort()) : FRAME)

      return
    }

    response.end('{}')
  }

const listen = (server: Server) =>
  new Promise<number>((resolve) =>
    server.listen(0, () => resolve(Number(Reflect.get(Object(server.address()), 'port')))),
  )

const ports = { page: 0, frame: 0 }

beforeAll(async () => {
  const handler = answer(() => ports.frame)

  servers.push(createServer(handler), createServer(handler))
  ports.page = await listen(servers[0] ?? createServer())
  ports.frame = await listen(servers[1] ?? createServer())
})

afterAll(() => {
  for (const server of servers) server.close()

  rmSync(work, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 })
})

const audit = (browser: string) =>
  new Promise<number | null>((resolve) => {
    const args = [
      CLI,
      'audit',
      `http://127.0.0.1:${String(ports.page)}/page.html`,
      '--browser',
      browser,
      '--scenarios',
      'zoom',
      '--viewports',
      '1280',
      '--no-shots',
      '--out',
      join(work, 'out'),
    ]
    const child = spawn(process.execPath, args, { cwd: work, stdio: 'ignore' })

    child.on('exit', (code) => resolve(code))
  })

const framesWritesAreStubbed = async () => {
  if (BROWSER === null) return

  await audit(BROWSER)

  // The frame ran (its GET reached the server), and none of the writes did.
  expect(requests).toContain('GET /frame-alive')
  expect(requests.filter((line) => line.startsWith('POST'))).toEqual([])
}

describe.skipIf(BROWSER === null)('with full Chromium and site isolation', () => {
  test(
    'a cross-site frame runs and its writes are stubbed like the page',
    framesWritesAreStubbed,
    BROWSER_TIMEOUT,
  )
})

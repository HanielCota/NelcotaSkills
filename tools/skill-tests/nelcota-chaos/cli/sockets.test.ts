// The WebSocket half of the write guard: what the page sends over an open socket never reaches the server, unless
// --allow-writes. The pure part runs in a node:vm context with a fake WebSocket; the real part runs the CLI in Chromium against a Bun
// server that counts the messages it receives.

import { describe, expect, test } from 'bun:test'
import { mkdtempSync, rmSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createContext, runInContext } from 'node:vm'

import { SOCKET_GUARD } from '#skills/nelcota-chaos/scripts/cli/sockets.ts'
import { findBrowser } from '#skills/nelcota-chaos/scripts/kit/browser.ts'

const CLI = fileURLToPath(
  new URL('../../../../skills/nelcota-chaos/scripts/chaos.ts', import.meta.url),
)
const BROWSER_TIMEOUT = 120_000

// A stand-in for the browser's WebSocket that records what would go out.
const fakeGlobal = () => {
  const sent: string[] = []

  class WebSocket {
    send(data: string) {
      sent.push(data)
    }
  }

  return { context: createContext({ WebSocket }), sent, socket: () => new WebSocket() }
}

const sendIsMuted = () => {
  const fake = fakeGlobal()

  runInContext(SOCKET_GUARD, fake.context)
  fake.socket().send('{"event":"save"}')

  expect(fake.sent).toEqual([])
}

const guardRunsTwice = () => {
  const fake = fakeGlobal()

  runInContext(SOCKET_GUARD, fake.context)

  // A second document of the same frame runs it again: it must not throw on the locked property.
  expect(() => void runInContext(SOCKET_GUARD, fake.context)).not.toThrow()
}

const noWebSocketIsFine = () => {
  expect(() => void runInContext(SOCKET_GUARD, createContext({}))).not.toThrow()
}

const pageFor = (socketPort: number) => `<!doctype html>
<html lang="en"><body><main><h1>Live</h1><button type="button">Save</button></main>
<script>
  const socket = new WebSocket('ws://localhost:${socketPort}/live')
  socket.addEventListener('open', () => socket.send(JSON.stringify({ event: 'save', amount: 49 })))
</script></body></html>`

const listen = (server: Server) =>
  new Promise<number>((resolve) => {
    server.listen(0, () => {
      const address = server.address()

      resolve(typeof address === 'object' && address !== null ? address.port : 0)
    })
  })

// The socket server counts every message. The page comes from node:http: the test DOM replaces the global
// Response that a Bun.serve page would need.
const auditCountingMessages = async (...flags: string[]) => {
  const work = mkdtempSync(join(tmpdir(), 'chaos-sockets-'))
  const received: string[] = []
  const sockets = Bun.serve({
    port: 0,
    fetch: (request, current) => void current.upgrade(request),
    websocket: { message: (_socket, message) => void received.push(String(message)) },
  })
  const page = createServer((_request, response) => {
    response.writeHead(200, { 'content-type': 'text/html' }).end(pageFor(sockets.port ?? 0))
  })
  const pagePort = await listen(page)

  try {
    const child = Bun.spawn(
      [
        process.execPath,
        CLI,
        'audit',
        `http://localhost:${pagePort}/`,
        '--scenarios',
        'baseline',
        '--viewports',
        '1280',
        '--no-shots',
        '--out',
        join(work, 'out'),
        ...flags,
      ],
      {
        cwd: work,
        stdout: 'ignore',
        stderr: 'ignore',
      },
    )
    const code = await child.exited

    return { code, received }
  } finally {
    page.close()
    await sockets.stop(true)
    rmSync(work, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 })
  }
}

const socketWritesNeverLeave = async () => {
  const run = await auditCountingMessages()

  expect(run.code).toBe(0)
  expect(run.received).toEqual([])
}

// The control: the same page with the guard off does send, so the assertion above can fail.
const allowWritesLetsThemThrough = async () => {
  const run = await auditCountingMessages('--allow-writes')

  expect(run.received.length).toBeGreaterThan(0)
}

test('the socket guard drops what the page sends', sendIsMuted)

test('the socket guard can run twice in one frame', guardRunsTwice)

test('the socket guard leaves a page without WebSocket alone', noWebSocketIsFine)

describe.skipIf(findBrowser(null) === null)('with a real Chromium', () => {
  test(
    'messages sent over a WebSocket never reach the server',
    socketWritesNeverLeave,
    BROWSER_TIMEOUT,
  )

  test('--allow-writes lets them through', allowWritesLetsThemThrough, BROWSER_TIMEOUT)
})

import { afterAll, expect, test } from 'bun:test'

import { connectCdp } from '#kit/cdp.ts'

const failure = async (promise: Promise<unknown>) =>
  String(
    await promise.then(
      () => 'resolved',
      (reason: unknown) => reason,
    ),
  )

type Message = {
  id: number
  method: string
  params: Record<string, unknown>
  sessionId?: string
}

const isMessage = (value: unknown): value is Message =>
  typeof value === 'object' && value !== null && 'id' in value && 'method' in value

// A stand-in browser: answers Echo, fails Fail, ignores Hang and pushes an event on Emit.
const server = Bun.serve({
  port: 0,
  fetch: (request, bun) =>
    bun.upgrade(request) ? undefined : new Response('no upgrade', { status: 400 }),
  websocket: {
    message: (socket, raw) => {
      const message: unknown = JSON.parse(String(raw))

      if (!isMessage(message)) return

      const reply = (payload: object) => socket.send(JSON.stringify(payload))

      if (message.method === 'Echo') {
        reply({
          id: message.id,
          result: { params: message.params, sessionId: message.sessionId ?? null },
        })
      }

      if (message.method === 'Fail') {
        reply({ id: message.id, error: { message: 'no such thing' } })
      }

      if (message.method === 'Emit') {
        reply({
          method: 'Page.loaded',
          params: { at: 1 },
          ...(message.sessionId === undefined ? {} : { sessionId: message.sessionId }),
        })
        reply({ id: message.id, result: {} })
      }

      if (message.method === 'Close') socket.close()
    },
  },
})

afterAll(() => server.stop(true))

const url = `ws://127.0.0.1:${String(server.port)}`

test('a call resolves with its result and an error answer rejects with the method name', async () => {
  const cdp = await connectCdp(url)

  expect(await cdp.send('Echo', { a: 1 })).toEqual({ params: { a: 1 }, sessionId: null })
  expect(await failure(cdp.send('Fail'))).toContain('Fail: no such thing')

  cdp.close()
})

test('a session sends its id and hears only its own events', async () => {
  const cdp = await connectCdp(url)
  const page = cdp.session('target-1')
  const heard: string[] = []

  cdp.on('Page.loaded', () => heard.push('browser'))
  page.on('Page.loaded', () => heard.push('page'))

  expect(await page.send('Echo')).toEqual({ params: {}, sessionId: 'target-1' })

  await page.send('Emit')
  await cdp.send('Emit')

  expect(heard).toEqual(['page', 'browser'])

  cdp.close()
})

test('once waits for an event, and a closed connection rejects what is still waiting', async () => {
  const cdp = await connectCdp(url)
  const loaded = cdp.once('Page.loaded', 1000)

  await cdp.send('Emit')

  expect(await loaded.done).toEqual({ at: 1 })

  const never = cdp.once('Never.happens', 5000)
  const hanging = cdp.send('Hang')

  void cdp.send('Close').catch(() => undefined)

  expect(await failure(never.done)).toContain('the browser closed the connection')
  expect(await failure(hanging)).toContain('Hang: the browser closed the connection')
})

test('a call or a wait started after the connection closed fails at once, not after its timeout', async () => {
  const cdp = await connectCdp(url)

  await failure(cdp.send('Close'))

  const started = performance.now()

  expect(await failure(cdp.send('Echo'))).toContain('Echo: the browser closed the connection')
  expect(await failure(cdp.once('Page.loaded', 30_000).done)).toContain(
    'Page.loaded: the browser closed the connection',
  )
  expect(performance.now() - started).toBeLessThan(1000)
}, 5000)

test('a socket that does not open rejects', async () => {
  expect(await failure(connectCdp('ws://127.0.0.1:1'))).toContain(
    'cannot open the DevTools socket',
  )
})

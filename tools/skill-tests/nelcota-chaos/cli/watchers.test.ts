// The CDP listeners without a browser: a fake client replays the events Chrome sends and records the answers.

import { expect, test } from 'bun:test'

import type { Cdp } from '../../../../skills/nelcota-chaos/scripts/cli/cdp.ts'
import { installNetwork } from '../../../../skills/nelcota-chaos/scripts/cli/network.ts'
import { openPage } from '../../../../skills/nelcota-chaos/scripts/cli/page.ts'
import { watchRuntime } from '../../../../skills/nelcota-chaos/scripts/cli/runtime.ts'

type Listener = (params: unknown) => void
type Emit = (method: string, params: unknown) => void
type Answer = (method: string, emit: Emit) => unknown

type SentCall = { method: string; params: object | undefined }

const fakeCdp = (answer: Answer = () => ({})) => {
  const listeners = new Map<string, Set<Listener>>()
  const sent: string[] = []
  const calls: SentCall[] = []

  const emit: Emit = (method, params) => {
    for (const listener of listeners.get(method) ?? []) listener(params)
  }

  const on = (method: string, listener: Listener) => {
    const set = listeners.get(method) ?? new Set<Listener>()

    set.add(listener)
    listeners.set(method, set)

    return () => set.delete(listener)
  }

  const once = (method: string, timeout: number) => {
    const handle = { cancel: () => undefined }
    const done = new Promise<unknown>((resolve, reject) => {
      const off = on(method, resolve)
      const timer = setTimeout(
        () => reject(new Error(`${method}: no event after ${String(timeout)} ms`)),
        timeout,
      )

      handle.cancel = () => {
        off()
        clearTimeout(timer)
      }
    })

    return { done, cancel: () => handle.cancel() }
  }

  const cdp: Cdp = {
    send: (method, params) => {
      sent.push(method)
      calls.push({ method, params })

      return Promise.resolve(answer(method, emit))
    },
    on,
    once,
    close: () => undefined,
  }

  return { cdp, sent, calls, emit }
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 20))

const responseErrorIsResponseStage = async () => {
  const { cdp, sent, emit } = fakeCdp()
  const network = await installNetwork(cdp, { seed: 1, allowWrites: false })

  await network.setMode('slow')
  emit('Fetch.requestPaused', {
    requestId: '1',
    request: { method: 'GET', url: 'http://x/api' },
    resourceType: 'Fetch',
    responseErrorReason: 'Failed',
  })
  await settle()

  expect(sent.filter((method) => method === 'Fetch.continueRequest')).toHaveLength(1)
  expect(network.counts()).toMatchObject({ data: 0, delayed: 0 })
}

const consolePrintsPrimitives = () => {
  const { cdp, emit } = fakeCdp()
  const runtime = watchRuntime(cdp)
  const args = [
    { type: 'number', value: 404 },
    { type: 'boolean', value: false },
    { type: 'object', subtype: 'null', value: null },
    { type: 'undefined' },
    { type: 'number', unserializableValue: 'NaN', description: 'NaN' },
    { type: 'string', value: 'failed' },
  ]

  emit('Runtime.consoleAPICalled', { type: 'error', args })

  expect(runtime.entries().map((entry) => entry.text)).toEqual([
    '404 false null undefined NaN failed',
  ])
}

const EVALUATED = { result: { value: true } }

const navigationAnswer =
  (navigation: object, events: [string, unknown][]): Answer =>
  (method, emit) => {
    if (method === 'Runtime.evaluate') return EVALUATED

    if (method !== 'Page.navigate') return {}

    for (const [name, params] of events) emit(name, params)

    return navigation
  }

const sameDocumentNeedsNoLoad = async () => {
  const { cdp } = fakeCdp(navigationAnswer({ frameId: 'main' }, []))
  const page = await openPage(cdp)
  const started = Date.now()

  await page.navigate('http://x/#details')

  expect(Date.now() - started).toBeLessThan(5000)
}

const iframeStatusIsIgnored = async () => {
  const main = { type: 'Document', loaderId: 'L1', frameId: 'main', response: { status: 200 } }
  const frame = { type: 'Document', loaderId: 'L2', frameId: 'ad', response: { status: 404 } }
  const ok = fakeCdp(
    navigationAnswer({ frameId: 'main', loaderId: 'L1' }, [
      ['Network.responseReceived', main],
      ['Network.responseReceived', frame],
      ['Page.loadEventFired', {}],
    ]),
  )
  const broken = fakeCdp(
    navigationAnswer({ frameId: 'main', loaderId: 'L1' }, [
      ['Network.responseReceived', { ...main, response: { status: 500 } }],
      ['Page.loadEventFired', {}],
    ]),
  )

  await (await openPage(ok.cdp)).navigate('http://x/')
  const failure = await (await openPage(broken.cdp)).navigate('http://x/').then(
    () => null,
    (error: unknown) => error,
  )

  expect(String(failure)).toContain('answered HTTP 500')
}

const slowRequestKeepsItsModeAfterSwitch = async () => {
  const { cdp, sent, emit } = fakeCdp()
  const network = await installNetwork(cdp, { seed: 1, allowWrites: false, slowDelay: 40 })

  await network.setMode('slow')
  emit('Fetch.requestPaused', {
    requestId: 'slow-1',
    request: { method: 'GET', url: 'http://x/api' },
    resourceType: 'Fetch',
  })
  await network.setMode('error')
  await new Promise((resolve) => setTimeout(resolve, 70))

  expect(sent.filter((method) => method === 'Fetch.continueRequest')).toHaveLength(1)
  expect(sent.filter((method) => method === 'Fetch.fulfillRequest')).toHaveLength(0)
  expect(network.counts()).toMatchObject({ data: 0, delayed: 0, failed: 0 })
}

const errorAnswerKeepsCorsHeaders = async () => {
  const { cdp, calls, emit } = fakeCdp()
  const network = await installNetwork(cdp, { seed: 1, allowWrites: false })

  await network.setMode('error')
  emit('Fetch.requestPaused', {
    requestId: 'cors-1',
    request: {
      method: 'GET',
      url: 'https://api.example.com/data',
      headers: { Origin: 'https://app.example.com' },
    },
    resourceType: 'Fetch',
  })
  await settle()

  const fulfill = calls.find((call) => call.method === 'Fetch.fulfillRequest')
  const params = fulfill?.params

  expect(params).toEqual({
    requestId: 'cors-1',
    responseCode: 500,
    responseHeaders: [
      { name: 'Content-Type', value: 'application/json; charset=utf-8' },
      { name: 'Access-Control-Allow-Origin', value: 'https://app.example.com' },
      { name: 'Access-Control-Allow-Credentials', value: 'true' },
      { name: 'Vary', value: 'Origin' },
    ],
    body: Buffer.from('{"error":"Internal Server Error"}', 'utf8').toString('base64'),
  })
}

test(
  'a response-stage pause with a network error is answered once, as a response',
  responseErrorIsResponseStage,
)

test(
  'switching modes mid-delay does not turn a slow request into a 500 or pollute new counts',
  slowRequestKeepsItsModeAfterSwitch,
)

test(
  'synthetic error responses preserve CORS headers for cross-origin requests',
  errorAnswerKeepsCorsHeaders,
)

test('console.error(404) and other primitives keep their text', consolePrintsPrimitives)

test('a same-document navigation does not wait for a load event', sameDocumentNeedsNoLoad)

test('only the main frame document decides the HTTP status', iframeStatusIsIgnored)

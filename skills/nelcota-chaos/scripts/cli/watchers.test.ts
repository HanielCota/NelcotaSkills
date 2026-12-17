// The CDP listeners without a browser: a fake client replays the events Chrome sends and records the answers.

import { expect, test } from 'bun:test'

import type { Cdp } from './cdp.ts'
import { installNetwork } from './network.ts'
import { openPage } from './page.ts'
import { watchRuntime } from './runtime.ts'

type Listener = (params: unknown) => void
type Emit = (method: string, params: unknown) => void
type Answer = (method: string, emit: Emit) => unknown

const fakeCdp = (answer: Answer = () => ({})) => {
  const listeners = new Map<string, Set<Listener>>()
  const sent: string[] = []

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
      const timer = setTimeout(() => reject(new Error(`${method}: no event after ${String(timeout)} ms`)), timeout)

      handle.cancel = () => {
        off()
        clearTimeout(timer)
      }
    })

    return { done, cancel: () => handle.cancel() }
  }

  const cdp: Cdp = {
    send: (method) => {
      sent.push(method)

      return Promise.resolve(answer(method, emit))
    },
    on,
    once,
    close: () => undefined,
  }

  return { cdp, sent, emit }
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 20))

const responseErrorIsResponseStage = async () => {
  const { cdp, sent, emit } = fakeCdp()
  const network = await installNetwork(cdp, { seed: 1, allowWrites: false })

  await network.setMode('slow')
  emit('Fetch.requestPaused', { requestId: '1', request: { method: 'GET', url: 'http://x/api' }, resourceType: 'Fetch', responseErrorReason: 'Failed' })
  await settle()

  expect(sent.filter((method) => method === 'Fetch.continueRequest')).toHaveLength(1)
  expect(network.counts()).toMatchObject({ data: 0, delayed: 0 })
}

const consolePrintsPrimitives = () => {
  const { cdp, emit } = fakeCdp()
  const runtime = watchRuntime(cdp)
  const args = [{ type: 'number', value: 404 }, { type: 'boolean', value: false }, { type: 'object', subtype: 'null', value: null }, { type: 'undefined' }, { type: 'number', unserializableValue: 'NaN', description: 'NaN' }, { type: 'string', value: 'failed' }]

  emit('Runtime.consoleAPICalled', { type: 'error', args })

  expect(runtime.entries().map((entry) => entry.text)).toEqual(['404 false null undefined NaN failed'])
}

const EVALUATED = { result: { value: true } }

const navigationAnswer = (navigation: object, events: [string, unknown][]): Answer => (method, emit) => {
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
  const ok = fakeCdp(navigationAnswer({ frameId: 'main', loaderId: 'L1' }, [['Network.responseReceived', main], ['Network.responseReceived', frame], ['Page.loadEventFired', {}]]))
  const broken = fakeCdp(navigationAnswer({ frameId: 'main', loaderId: 'L1' }, [['Network.responseReceived', { ...main, response: { status: 500 } }], ['Page.loadEventFired', {}]]))

  await (await openPage(ok.cdp)).navigate('http://x/')
  const failure = await (await openPage(broken.cdp)).navigate('http://x/').then(
    () => null,
    (error: unknown) => error,
  )

  expect(String(failure)).toContain('answered HTTP 500')
}

test('a response-stage pause with a network error is answered once, as a response', responseErrorIsResponseStage)

test('console.error(404) and other primitives keep their text', consolePrintsPrimitives)

test('a same-document navigation does not wait for a load event', sameDocumentNeedsNoLoad)

test('only the main frame document decides the HTTP status', iframeStatusIsIgnored)

// The write guard without a browser: a fake client with flattened sessions replays what Chrome sends for the page
// and for a cross-site frame, and records which session answers what. Also the key events and the double-submit
// count, which only make sense against what Chrome and a real page do.

import { expect, test } from 'bun:test'

import { keyEvents } from '#skills/nelcota-chaos/scripts/cli/keys.ts'
import { installNetwork, repeatedWrites } from '#skills/nelcota-chaos/scripts/cli/network.ts'
import type { Cdp } from '#skills/nelcota-chaos/scripts/kit/cdp.ts'

type Listener = (params: unknown) => void
type Call = { session: string; method: string; params: object | undefined }

const PAGE = 'page'

const sessionsCdp = () => {
  const listeners = new Map<string, Set<Listener>>()
  const calls: Call[] = []

  const emit = (session: string, method: string, params: unknown) => {
    for (const listener of listeners.get(`${session}|${method}`) ?? []) listener(params)
  }

  const client = (session: string): Cdp => ({
    send: (method, params) => {
      calls.push({ session, method, params })

      return Promise.resolve({})
    },
    on: (method, listener) => {
      const key = `${session}|${method}`
      const set = listeners.get(key) ?? new Set<Listener>()

      set.add(listener)
      listeners.set(key, set)

      return () => set.delete(listener)
    },
    once: () => ({ done: Promise.resolve(undefined), cancel: () => undefined }),
    session: (id) => client(id),
    close: () => undefined,
  })

  return { cdp: client(PAGE), calls, emit }
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 20))

const methodsOf = (calls: readonly Call[], session: string) =>
  calls.filter((call) => call.session === session).map((call) => call.method)

const crossSiteFramesGetTheGuard = async () => {
  const { cdp, calls, emit } = sessionsCdp()

  await installNetwork(cdp, { seed: 1, allowWrites: false })

  expect(calls).toContainEqual({
    session: PAGE,
    method: 'Target.setAutoAttach',
    params: { autoAttach: true, waitForDebuggerOnStart: true, flatten: true },
  })

  emit(PAGE, 'Target.attachedToTarget', {
    sessionId: 'frame-1',
    targetInfo: { type: 'iframe', url: 'http://localhost:1/frame.html' },
    waitingForDebugger: true,
  })
  await settle()

  // The frame is intercepted before it runs, watched for frames of its own, then let go.
  expect(methodsOf(calls, 'frame-1')).toEqual([
    'Page.addScriptToEvaluateOnNewDocument',
    'Fetch.enable',
    'Target.setAutoAttach',
    'Runtime.runIfWaitingForDebugger',
  ])

  emit('frame-1', 'Fetch.requestPaused', {
    requestId: 'w1',
    request: { method: 'POST', url: 'http://localhost:1/pay', postData: '{}' },
    resourceType: 'Fetch',
  })
  await new Promise((resolve) => setTimeout(resolve, 400))

  const answer = calls.find((call) => call.method === 'Fetch.fulfillRequest')

  expect(answer?.session).toBe('frame-1')
  expect(answer?.params).toMatchObject({ requestId: 'w1', responseCode: 200 })
}

const workersRunWithoutTheirOwnGuard = async () => {
  const { cdp, calls, emit } = sessionsCdp()

  await installNetwork(cdp, { seed: 1, allowWrites: false })
  emit(PAGE, 'Target.attachedToTarget', {
    sessionId: 'worker-1',
    targetInfo: { type: 'worker' },
    waitingForDebugger: true,
  })
  await settle()

  // A dedicated worker's requests already pause in the page; it only has to be let go.
  expect(methodsOf(calls, 'worker-1')).toEqual(['Runtime.runIfWaitingForDebugger'])
}

const framesFollowTheMode = async () => {
  const { cdp, calls, emit } = sessionsCdp()
  const network = await installNetwork(cdp, { seed: 1, allowWrites: true })

  emit(PAGE, 'Target.attachedToTarget', {
    sessionId: 'frame-1',
    targetInfo: { type: 'iframe' },
    waitingForDebugger: true,
  })
  await settle()
  await network.setMode('offline')

  const enabled = calls.filter(
    (call) => call.session === 'frame-1' && call.method.startsWith('Fetch.'),
  )

  expect(enabled.map((call) => call.method)).toEqual(['Fetch.disable', 'Fetch.enable'])
}

const doubleSubmitCountsOneEndpoint = async () => {
  const { cdp, emit } = sessionsCdp()
  const network = await installNetwork(cdp, { seed: 1, allowWrites: false })
  const started = Date.now()

  const post = (id: string, url: string, method = 'POST') =>
    emit(PAGE, 'Fetch.requestPaused', {
      requestId: id,
      request: { method, url, postData: '{}' },
      resourceType: 'Fetch',
    })

  post('1', 'http://x/api/pay?attempt=1')
  post('2', 'http://x/analytics')
  await settle()

  // One click on a locked button: the payment and an analytics beacon, one write to each endpoint.
  expect(network.repeatedWritesSince(started)).toBe(1)

  post('3', 'http://x/api/pay?attempt=2')
  await settle()

  expect(network.repeatedWritesSince(started)).toBe(2)
  expect(
    repeatedWrites(
      [
        { at: 1, endpoint: 'POST http://x/a' },
        { at: 5, endpoint: 'POST http://x/a' },
      ],
      2,
    ),
  ).toBe(1)
  expect(repeatedWrites([], 0)).toBe(0)
}

const keysCarryTheirCodes = () => {
  expect(keyEvents('Escape')).toEqual([
    {
      key: 'Escape',
      code: 'Escape',
      windowsVirtualKeyCode: 27,
      nativeVirtualKeyCode: 27,
      type: 'rawKeyDown',
    },
    {
      key: 'Escape',
      code: 'Escape',
      windowsVirtualKeyCode: 27,
      nativeVirtualKeyCode: 27,
      type: 'keyUp',
    },
  ])
  expect(keyEvents('Enter')[0]).toMatchObject({
    type: 'keyDown',
    windowsVirtualKeyCode: 13,
    text: '\r',
  })
  expect(keyEvents('a')[0]).toMatchObject({
    code: 'KeyA',
    windowsVirtualKeyCode: 65,
    text: 'a',
  })
  expect(keyEvents('7')[0]).toMatchObject({
    code: 'Digit7',
    windowsVirtualKeyCode: 55,
    text: '7',
  })
}

test(
  'a cross-site frame is held at its start, gets the write guard, and its writes are stubbed there',
  crossSiteFramesGetTheGuard,
)

test(
  'other attached targets are let go without a guard of their own',
  workersRunWithoutTheirOwnGuard,
)

test('frames take the patterns of each new mode', framesFollowTheMode)

test(
  'a double submit is two writes to one endpoint, not one write plus a beacon',
  doubleSubmitCountsOneEndpoint,
)

test('pressed keys carry the virtual key code and text Chrome acts on', keysCarryTheirCodes)

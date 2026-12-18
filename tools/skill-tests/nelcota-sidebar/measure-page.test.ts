import { afterEach, beforeEach, expect, test } from 'bun:test'

import type { Cdp } from '#skills/nelcota-sidebar/scripts/kit/cdp.ts'
import {
  isFaviconMiss,
  navigatePage,
  reloadPage,
} from '#skills/nelcota-sidebar/scripts/measure-page.ts'

const unhandled: unknown[] = []

const record = (reason: unknown) => {
  unhandled.push(reason)
}

beforeEach(() => {
  unhandled.length = 0
  process.on('unhandledRejection', record)
})

afterEach(() => {
  process.off('unhandledRejection', record)
})

const later = (ms: number) => new Promise((done) => setTimeout(done, ms))

const failureOf = (call: Promise<unknown>) =>
  call.then(
    () => 'resolved',
    (reason: unknown) => String(reason),
  )

// A browser that answers every command after `answerAfter` ms and gives up on the load event after 10 ms,
// as a page that never loads does (the real wait is 30 s).
const slowBrowser = (answerAfter: number): Cdp => {
  const client: Cdp = {
    send: async () => {
      await later(answerAfter)

      return {}
    },
    on: () => () => undefined,
    once: (method) => ({
      done: later(10).then(() => Promise.reject(new Error(`${method}: no event after 10 ms`))),
      cancel: () => undefined,
    }),
    session: () => client,
    close: () => undefined,
  }

  return client
}

test('a load that times out while the navigation is still answering fails the call, not the process', async () => {
  const failure = await failureOf(navigatePage(slowBrowser(40), 'http://localhost:1/'))
  await later(20)

  expect(failure).toBe('Error: Page.loadEventFired: no event after 10 ms')
  expect(unhandled).toEqual([])
})

test('the same holds for a reload', async () => {
  const failure = await failureOf(reloadPage(slowBrowser(40)))
  await later(20)

  expect(failure).toBe('Error: Page.loadEventFired: no event after 10 ms')
  expect(unhandled).toEqual([])
})

test("the browser's own favicon request is not the page's error", () => {
  expect(
    isFaviconMiss({
      source: 'network',
      url: 'http://localhost:5173/favicon.ico',
      level: 'error',
    }),
  ).toBe(true)
  expect(
    isFaviconMiss({ source: 'network', url: 'http://localhost:5173/app.js', level: 'error' }),
  ).toBe(false)
  expect(
    isFaviconMiss({
      source: 'network',
      url: 'http://localhost:5173/assets/favicon.ico',
      level: 'error',
    }),
  ).toBe(false)
  expect(
    isFaviconMiss({
      source: 'javascript',
      url: 'http://localhost:5173/favicon.ico',
      level: 'error',
    }),
  ).toBe(false)
  expect(isFaviconMiss({ source: 'network', level: 'error' })).toBe(false)
})

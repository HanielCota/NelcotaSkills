// Every write request the page makes during the audit (POST, PUT, PATCH, DELETE) is held and answered by the audit
// itself, CORS preflights too, so test data from a submit does not reach a server. Service workers are bypassed, so a
// worker cannot send a write past the guard. Reads (GET, HEAD) go through untouched; WebSocket messages and requests
// from cross-origin iframes are not seen.

import { isRecord } from '../kit/result.ts'
import type { Cdp } from '../kit/cdp.ts'
import type { Held } from './judge-submit.ts'

const READS = new Set(['GET', 'HEAD'])
// A request in flight this long gives a second quick submit the time to go out too.
const HOLD = 700

export type Guard = {
  // Answer the next writes with this status, and forget the ones seen before.
  arm: (status: number) => void
  held: () => Held[]
  stop: () => Promise<void>
}

type Paused = { requestId: string; method: string; url: string; resourceType: string; headers: Record<string, string>; data: string | null }

const body = Buffer.from(JSON.stringify({ message: 'nelcota-forms test answer' })).toString('base64')

const headersOf = (value: unknown): Record<string, string> => {
  if (!isRecord(value)) return {}


  return Object.fromEntries(Object.entries(value).flatMap(([name, text]) => (typeof text === 'string' ? [[name.toLowerCase(), text]] : [])))
}

// The body a request carries, as text: null when it has one the browser did not hand over (a large upload).
const dataOf = (request: Record<string, unknown>) => {
  const postData = request['postData']

  if (typeof postData === 'string') return postData

  return request['hasPostData'] === true ? null : ''
}

const pausedOf = (params: unknown): Paused | null => {
  if (!isRecord(params)) return null


  const { request, requestId, resourceType } = params

  if (!isRecord(request) || typeof requestId !== 'string') return null


  const method = typeof request['method'] === 'string' ? request['method'].toUpperCase() : 'GET'
  const url = typeof request['url'] === 'string' ? request['url'] : ''

  return { requestId, method, url, resourceType: typeof resourceType === 'string' ? resourceType : '', headers: headersOf(request['headers']), data: dataOf(request) }
}

// A page on one origin may post to an API on another: the answer must pass CORS, or the page sees a network error
// instead of the status the check is about.
const corsHeaders = (paused: Paused) => {
  const origin = paused.headers['origin']

  if (origin === undefined) return []


  return [
    { name: 'access-control-allow-origin', value: origin },
    { name: 'access-control-allow-credentials', value: 'true' },
    { name: 'access-control-allow-methods', value: paused.headers['access-control-request-method'] ?? paused.method },
    { name: 'access-control-allow-headers', value: paused.headers['access-control-request-headers'] ?? '*' },
    { name: 'vary', value: 'origin' },
  ]
}

const fulfill = (cdp: Cdp, paused: Paused, status: number) =>
  cdp
    .send('Fetch.fulfillRequest', { requestId: paused.requestId, responseCode: status, responseHeaders: [{ name: 'content-type', value: 'application/json' }, ...corsHeaders(paused)], body })
    .catch(() => undefined)

const isPreflight = (paused: Paused) => paused.method === 'OPTIONS' || paused.resourceType === 'Preflight'

export const startGuard = async (cdp: Cdp): Promise<Guard> => {
  const state: { status: number; held: Held[] } = { status: 500, held: [] }
  const pending = new Map<string, { paused: Paused; status: number; timer: ReturnType<typeof setTimeout> }>()

  const hold = (paused: Paused) => {
    const status = state.status
    const timer = setTimeout(() => {
      pending.delete(paused.requestId)
      fulfill(cdp, paused, status).catch(() => undefined)
    }, HOLD)

    pending.set(paused.requestId, { paused, status, timer })
  }

  const off = cdp.on('Fetch.requestPaused', (params) => {
    const paused = pausedOf(params)

    if (paused === null) return

    if (READS.has(paused.method)) {
      cdp.send('Fetch.continueRequest', { requestId: paused.requestId }).catch(() => undefined)

      return
    }

    if (isPreflight(paused)) {
      fulfill(cdp, paused, 204).catch(() => undefined)

      return
    }

    // A beacon (analytics, error reporting) is answered too, but it is not something the form sent.
    if (paused.resourceType !== 'Ping') state.held.push({ method: paused.method, url: paused.url, page: paused.resourceType === 'Document', data: paused.data })

    hold(paused)
  })

  await cdp.send('Network.enable')
  await cdp.send('Network.setBypassServiceWorker', { bypass: true })
  await cdp.send('Fetch.enable', { patterns: [{ urlPattern: '*', requestStage: 'Request' }] })

  return {
    arm: (status) => {
      state.status = status
      state.held = []
    },
    held: () => [...state.held],
    // Disabling interception would let a request still held go out to the network: each is answered first.
    stop: async () => {
      off()

      const left = [...pending.values()]

      pending.clear()

      for (const entry of left) clearTimeout(entry.timer)

      await Promise.all(left.map((entry) => fulfill(cdp, entry.paused, entry.status)))
      await cdp.send('Fetch.disable').catch(() => undefined)
      await cdp.send('Network.setBypassServiceWorker', { bypass: false }).catch(() => undefined)
    },
  }
}

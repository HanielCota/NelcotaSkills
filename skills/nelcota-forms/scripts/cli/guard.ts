// Every write request the page makes during the audit (POST, PUT, PATCH, DELETE) is held and answered by the audit
// itself: nothing a test submit sends ever reaches a server. Reads (GET, HEAD, OPTIONS) go through untouched.

import { isRecord } from '../kit/result.ts'
import type { Cdp } from '../kit/cdp.ts'
import type { Held } from './judge-submit.ts'

const READS = new Set(['GET', 'HEAD', 'OPTIONS'])
// A request in flight this long gives a second quick submit the time to go out too.
const HOLD = 700

export type Guard = {
  // Answer the next writes with this status, and forget the ones seen before.
  arm: (status: number) => void
  held: () => Held[]
  stop: () => Promise<void>
}

const body = Buffer.from(JSON.stringify({ message: 'nelcota-forms test answer' })).toString('base64')

const answer = (cdp: Cdp, requestId: string, status: number) => {
  setTimeout(() => {
    cdp.send('Fetch.fulfillRequest', { requestId, responseCode: status, responseHeaders: [{ name: 'content-type', value: 'application/json' }], body }).catch(() => undefined)
  }, HOLD)
}

const requestOf = (params: unknown) => {
  if (!isRecord(params)) return null


  const { request, requestId } = params

  if (!isRecord(request) || typeof requestId !== 'string') return null


  return { requestId, method: typeof request['method'] === 'string' ? request['method'].toUpperCase() : 'GET', url: typeof request['url'] === 'string' ? request['url'] : '', page: params['resourceType'] === 'Document' }
}

export const startGuard = async (cdp: Cdp): Promise<Guard> => {
  const state: { status: number; held: Held[] } = { status: 500, held: [] }

  const off = cdp.on('Fetch.requestPaused', (params) => {
    const request = requestOf(params)

    if (request === null) return

    if (READS.has(request.method)) {
      cdp.send('Fetch.continueRequest', { requestId: request.requestId }).catch(() => undefined)

      return
    }

    state.held.push({ method: request.method, url: request.url, page: request.page })
    answer(cdp, request.requestId, state.status)
  })

  await cdp.send('Fetch.enable', { patterns: [{ urlPattern: '*', requestStage: 'Request' }] })

  return {
    arm: (status) => {
      state.status = status
      state.held = []
    },
    held: () => [...state.held],
    stop: async () => {
      off()
      await cdp.send('Fetch.disable').catch(() => undefined)
    },
  }
}

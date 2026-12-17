// A minimal Chrome DevTools Protocol client over the runtime's built-in WebSocket: no dependency.

import { isRecord } from './result.ts'

type Pending = { resolve: (value: unknown) => void; reject: (error: Error) => void; method: string }
type Listener = (params: unknown) => void

// A call the browser never answers (a page stuck in a dialog or a script loop) fails instead of hanging the run.
const CALL_TIMEOUT = 45_000
const CONNECT_TIMEOUT = 15_000

export type Waiter = { done: Promise<unknown>; cancel: () => void }

export type Cdp = {
  send: (method: string, params?: object) => Promise<unknown>
  on: (method: string, listener: Listener) => () => void
  once: (method: string, timeout: number) => Waiter
  close: () => void
}

const waitFor = (on: Cdp['on'], waiters: Set<(error: Error) => void>, method: string, timeout: number): Waiter => {
  const handle: { cancel: () => void } = { cancel: () => undefined }
  const done = new Promise<unknown>((resolve, reject) => {
    const abort = (error: Error) => {
      handle.cancel()
      reject(error)
    }

    const off = on(method, (params) => {
      handle.cancel()
      resolve(params)
    })
    const timer = setTimeout(() => abort(new Error(`${method}: no event after ${String(timeout)} ms`)), timeout)

    waiters.add(abort)

    handle.cancel = () => {
      clearTimeout(timer)
      waiters.delete(abort)
      off()
    }
  })

  return { done, cancel: () => handle.cancel() }
}

const handleMessage = (raw: unknown, pending: Map<number, Pending>, listeners: Map<string, Set<Listener>>) => {
  if (typeof raw !== 'string') return


  const message: unknown = JSON.parse(raw)

  if (!isRecord(message)) return


  if (typeof message['method'] === 'string') {
    for (const listener of listeners.get(message['method']) ?? []) listener(message['params'])

    return
  }

  settle(message, pending)
}

const settle = (message: Record<string, unknown>, pending: Map<number, Pending>) => {
  const id = message['id']
  const waiting = typeof id === 'number' ? pending.get(id) : undefined

  if (waiting === undefined) return

  pending.delete(Number(id))

  const error = message['error']

  if (isRecord(error)) {
    waiting.reject(new Error(`${waiting.method}: ${String(error['message'])}`))

    return
  }

  waiting.resolve(message['result'])
}

const createClient = (socket: WebSocket): Cdp => {
  const pending = new Map<number, Pending>()
  const listeners = new Map<string, Set<Listener>>()
  const waiters = new Set<(error: Error) => void>()
  const counter = { next: 0 }

  const rejectAll = () => {
    for (const waiting of pending.values()) waiting.reject(new Error(`${waiting.method}: the browser closed the connection`))

    for (const abort of waiters) abort(new Error('the browser closed the connection'))

    pending.clear()
    waiters.clear()
  }

  socket.addEventListener('message', (event: MessageEvent<unknown>) => handleMessage(event.data, pending, listeners))
  socket.addEventListener('close', rejectAll)
  socket.addEventListener('error', rejectAll)

  const on = (method: string, listener: Listener) => {
    const set = listeners.get(method) ?? new Set<Listener>()

    set.add(listener)
    listeners.set(method, set)

    return () => set.delete(listener)
  }

  return {
    send: (method, params = {}) =>
      new Promise((resolve, reject) => {
        counter.next += 1

        const id = counter.next
        const timer = setTimeout(() => {
          pending.delete(id)
          reject(new Error(`${method}: no answer from the browser after ${String(CALL_TIMEOUT)} ms`))
        }, CALL_TIMEOUT)

        const complete = (finish: () => void) => {
          clearTimeout(timer)
          finish()
        }

        pending.set(id, { resolve: (value) => complete(() => resolve(value)), reject: (error) => complete(() => reject(error)), method })

        try {
          socket.send(JSON.stringify({ id, method, params }))
        } catch (error) {
          clearTimeout(timer)
          pending.delete(id)
          reject(error instanceof Error ? error : new Error(String(error)))
        }
      }),
    on,
    once: (method, timeout) => waitFor(on, waiters, method, timeout),
    close: () => socket.close(),
  }
}

export const connectCdp = (url: string) =>
  new Promise<Cdp>((resolve, reject) => {
    const socket = new WebSocket(url)
    const timer = setTimeout(() => {
      socket.close()
      reject(new Error(`timed out opening the DevTools socket at ${url}`))
    }, CONNECT_TIMEOUT)

    socket.addEventListener('open', () => {
      clearTimeout(timer)
      resolve(createClient(socket))
    })
    socket.addEventListener('error', () => {
      clearTimeout(timer)
      reject(new Error(`cannot open the DevTools socket at ${url}`))
    })
  })

// Minimal Chrome DevTools Protocol client over native WebSocket, with flattened target sessions.

type Pending = { resolve: (value: unknown) => void; reject: (error: Error) => void; method: string }
type Listener = (params: unknown) => void

const CALL_TIMEOUT = 45_000

export type Waiter = { done: Promise<unknown>; cancel: () => void }

export type Cdp = {
  send: (method: string, params?: object) => Promise<unknown>
  on: (method: string, listener: Listener) => () => void
  once: (method: string, timeout: number) => Waiter
  session: (sessionId: string) => Cdp
  close: () => void
}

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const waitFor = (on: Cdp['on'], method: string, timeout: number): Waiter => {
  const handle: { cancel: () => void } = { cancel: () => undefined }
  const done = new Promise<unknown>((resolve, reject) => {
    const off = on(method, (params) => {
      handle.cancel()
      resolve(params)
    })
    const timer = setTimeout(() => {
      off()
      reject(new Error(`${method}: no event after ${String(timeout)} ms`))
    }, timeout)

    handle.cancel = () => {
      clearTimeout(timer)
      off()
    }
  })

  return { done, cancel: () => handle.cancel() }
}

const eventKey = (sessionId: string | null, method: string) => (sessionId === null ? method : `${sessionId}:${method}`)

const dispatchEvent = (message: Record<string, unknown>, listeners: Map<string, Set<Listener>>) => {
  const method = message['method']

  if (typeof method !== 'string') return

  const sessionId = typeof message['sessionId'] === 'string' ? message['sessionId'] : null
  const key = eventKey(sessionId, method)

  for (const listener of listeners.get(key) ?? []) listener(message['params'])
}

const settleCall = (message: Record<string, unknown>, pending: Map<number, Pending>) => {
  const id = message['id']

  if (typeof id !== 'number') return

  const waiting = pending.get(id)

  if (waiting === undefined) return

  pending.delete(id)

  const error = message['error']

  if (isRecord(error)) {
    waiting.reject(new Error(`${waiting.method}: ${String(error['message'])}`))

    return
  }

  waiting.resolve(message['result'])
}

const handleRawMessage = (raw: unknown, pending: Map<number, Pending>, listeners: Map<string, Set<Listener>>) => {
  if (typeof raw !== 'string') return

  const parsed: unknown = JSON.parse(raw)

  if (!isRecord(parsed)) return

  if (typeof parsed['method'] === 'string') {
    dispatchEvent(parsed, listeners)

    return
  }

  settleCall(parsed, pending)
}

type Transport = {
  socket: WebSocket
  pending: Map<number, Pending>
  listeners: Map<string, Set<Listener>>
  counter: { next: number }
}

const sendPacket = (transport: Transport, sessionId: string | null, method: string, params: object) =>
  new Promise<unknown>((resolve, reject) => {
    transport.counter.next += 1

    const id = transport.counter.next
    const timer = setTimeout(() => {
      transport.pending.delete(id)
      reject(new Error(`${method}: no answer from the browser after ${String(CALL_TIMEOUT)} ms`))
    }, CALL_TIMEOUT)

    const finish = (cb: () => void) => {
      clearTimeout(timer)
      cb()
    }

    transport.pending.set(id, {
      resolve: (value) => finish(() => resolve(value)),
      reject: (error) => finish(() => reject(error)),
      method,
    })

    const payload = sessionId === null ? { id, method, params } : { id, method, params, sessionId }
    transport.socket.send(JSON.stringify(payload))
  })

const makeClient = (transport: Transport, sessionId: string | null): Cdp => {
  const on = (method: string, listener: Listener) => {
    const key = eventKey(sessionId, method)
    const set = transport.listeners.get(key) ?? new Set<Listener>()

    set.add(listener)
    transport.listeners.set(key, set)

    return () => {
      set.delete(listener)
    }
  }

  return {
    send: (method, params = {}) => sendPacket(transport, sessionId, method, params),
    on,
    once: (method, timeout) => waitFor(on, method, timeout),
    session: (id) => makeClient(transport, id),
    close: () => transport.socket.close(),
  }
}

export const connectCdp = (url: string) =>
  new Promise<Cdp>((resolve, reject) => {
    const socket = new WebSocket(url)
    const transport: Transport = { socket, pending: new Map(), listeners: new Map(), counter: { next: 0 } }

    socket.addEventListener('message', (event: MessageEvent<unknown>) => handleRawMessage(event.data, transport.pending, transport.listeners))
    socket.addEventListener('close', () => {
      for (const waiting of transport.pending.values()) waiting.reject(new Error(`${waiting.method}: the browser closed the connection`))

      transport.pending.clear()
    })
    socket.addEventListener('open', () => resolve(makeClient(transport, null)))
    socket.addEventListener('error', () => reject(new Error(`cannot open the DevTools socket at ${url}`)))
  })

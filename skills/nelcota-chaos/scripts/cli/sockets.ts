// The write guard for WebSockets. The Fetch domain pauses HTTP requests only: a message sent over an open socket
// never passes through it, so an app that saves over a socket (LiveView, Socket.io, Blazor Server) would write for
// real when a run clicks its buttons. Every document gets this before its own scripts: the socket still opens and
// still receives, but whatever the page sends is dropped. Workers are out of its reach.

import type { Cdp } from '../kit/cdp.ts'

export const SOCKET_GUARD = `(() => {
  const Native = globalThis.WebSocket
  if (typeof Native !== 'function' || Native.prototype.__chaosGuard === true) return
  Object.defineProperty(Native.prototype, '__chaosGuard', { value: true })
  Object.defineProperty(Native.prototype, 'send', { value: function send() {}, writable: false, configurable: false })
})();`

// The page target runs it in every frame it hosts; a cross-site frame is its own target and gets its own call.
export const guardSockets = (client: Cdp) => client.send('Page.addScriptToEvaluateOnNewDocument', { source: SOCKET_GUARD })

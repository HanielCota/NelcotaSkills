import { afterEach, expect, test } from 'bun:test'

import { createErrorPageRewrite } from './error-page-rewrite'

const serveDocument = (path: string, titleId: string | null) => {
  window.history.replaceState(null, '', path)
  document.body.innerHTML =
    titleId === null ? '<h1>Page</h1>' : `<h1 id="${titleId}">Error</h1>`
}

const rewritten = (url: URL | string | undefined) => {
  if (url === undefined) return undefined

  return new URL(url).pathname
}

afterEach(() => {
  document.body.innerHTML = ''
  window.history.replaceState(null, '', '/')
})

test('reads the failed address as the error page the server sent, both ways', () => {
  serveDocument('/skills/broken', 'server-error-title')

  const rewrite = createErrorPageRewrite()

  if (rewrite === undefined) throw new Error('Expected a rewrite for the served 500 page')

  const failed = new URL('http://localhost/skills/broken?tab=1')

  expect(rewritten(rewrite.input?.({ url: failed }))).toBe('/500')
  expect(rewritten(rewrite.output?.({ url: new URL('http://localhost/500') }))).toBe(
    '/skills/broken',
  )
  expect(rewrite.input?.({ url: new URL('http://localhost/') })).toBeUndefined()
})

test('maps an unknown address served with the 404 page to the 404 route', () => {
  serveDocument('/skills/gone', 'not-found-title')

  const rewrite = createErrorPageRewrite()

  expect(rewritten(rewrite?.input?.({ url: new URL('http://localhost/skills/gone') }))).toBe(
    '/404',
  )
})

test('leaves ordinary pages and the error routes themselves alone', () => {
  serveDocument('/skills/fine', null)

  expect(createErrorPageRewrite()).toBeUndefined()

  serveDocument('/500', 'server-error-title')

  expect(createErrorPageRewrite()).toBeUndefined()
})

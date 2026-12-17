import { expect, test } from 'bun:test'

import { mainDocumentStatus } from './page.ts'

const response = (frameId: string, status: number, type = 'Document') => ({ type, frameId, response: { status } })

test('only the top frame document sets the page status', () => {
  expect(mainDocumentStatus(response('main', 404), 'main')).toBe(404)
  expect(mainDocumentStatus(response('ad-frame', 500), 'main')).toBeUndefined()
  expect(mainDocumentStatus(response('main', 200, 'Script'), 'main')).toBeUndefined()
})

test('a document with no HTTP status, such as a file, has none', () => {
  expect(mainDocumentStatus(response('main', 0), 'main')).toBeNull()
})

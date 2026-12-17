import { expect, test } from 'bun:test'

import {
  keySpecOf,
  mainDocumentStatus,
} from '../../../../skills/nelcota-inkline/scripts/cli/page.ts'

const response = (frameId: string, status: number, type = 'Document') => ({
  type,
  frameId,
  response: { status },
})

test('only the top frame document sets the page status', () => {
  expect(mainDocumentStatus(response('main', 404), 'main')).toBe(404)
  expect(mainDocumentStatus(response('ad-frame', 500), 'main')).toBeUndefined()
  expect(mainDocumentStatus(response('main', 200, 'Script'), 'main')).toBeUndefined()
})

test('a document with no HTTP status, such as a file, has none', () => {
  expect(mainDocumentStatus(response('main', 0), 'main')).toBeNull()
})

test('named keys carry standard code and virtual key codes for CDP dispatch', () => {
  expect(keySpecOf('Escape')).toEqual({
    key: 'Escape',
    code: 'Escape',
    windowsVirtualKeyCode: 27,
  })
  expect(keySpecOf('Enter')).toMatchObject({
    key: 'Enter',
    code: 'Enter',
    windowsVirtualKeyCode: 13,
  })
  expect(keySpecOf('Space')).toMatchObject({
    key: ' ',
    code: 'Space',
    windowsVirtualKeyCode: 32,
  })
  expect(keySpecOf('a')).toEqual({
    key: 'a',
    code: 'KeyA',
    windowsVirtualKeyCode: 65,
    text: 'a',
  })
})

import { expect, test } from 'bun:test'

import { INDEX_FILE_REWRITE } from './index-file-rewrite'

const readAs = (address: string) => {
  const url = INDEX_FILE_REWRITE.input?.({ url: new URL(address) })

  if (url === undefined) return undefined

  return new URL(url).pathname
}

test('a page asked for by its index.html is read as its folder', () => {
  expect(readAs('http://localhost/skills/nelcota-sidebar/index.html')).toBe(
    '/skills/nelcota-sidebar',
  )
  expect(readAs('http://localhost/index.html')).toBe('/')
})

test('the query and the section of the address stay', () => {
  const url = INDEX_FILE_REWRITE.input?.({
    url: new URL('http://localhost/index.html?tab=1#skills'),
  })

  expect(String(url)).toBe('http://localhost/?tab=1#skills')
})

test('other addresses are left alone', () => {
  expect(readAs('http://localhost/skills/nelcota-sidebar')).toBeUndefined()
  expect(readAs('http://localhost/')).toBeUndefined()
  expect(readAs('http://localhost/skills/index.htmlx')).toBeUndefined()
})

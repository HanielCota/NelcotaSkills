// The network chaos: which requests count as writes, and how JSON bodies are emptied or blanked.

import { expect, test } from 'bun:test'

import { blankFields, blankJsonBody } from './json-blank.ts'
import { emptyCollections, emptyJsonBody } from './json-empty.ts'
import { isDataRequest, isJsonResponse, isWrite, rewrittenHeaders } from './requests.ts'

const writesAreEveryNonReadMethod = () => {
  expect(isWrite('GET', undefined)).toBe(false)
  expect(isWrite('head', undefined)).toBe(false)
  expect(isWrite('POST', '{"amount":49}')).toBe(true)
  expect(isWrite('DELETE', undefined)).toBe(true)
  expect(isWrite('PATCH', '')).toBe(true)
}

const graphqlQueriesAreReads = () => {
  expect(isWrite('POST', JSON.stringify({ query: 'query Users { users { id } }' }))).toBe(false)
  expect(isWrite('POST', JSON.stringify({ query: '{ users { id } }' }))).toBe(false)
  expect(isWrite('POST', JSON.stringify([{ query: 'query A { a }' }, { query: 'query B { b }' }]))).toBe(false)
  expect(isWrite('POST', JSON.stringify({ query: 'mutation Pay { pay(amount: 49) }' }))).toBe(true)
  expect(isWrite('POST', JSON.stringify([{ query: 'query A { a }' }, { query: 'mutation B { b }' }]))).toBe(true)
  expect(isWrite('POST', 'not json')).toBe(true)
}

const dataRequestsAndJson = () => {
  expect(isDataRequest('Fetch')).toBe(true)
  expect(isDataRequest('XHR')).toBe(true)
  expect(isDataRequest('Script')).toBe(false)
  expect(isJsonResponse([{ name: 'Content-Type', value: 'application/json; charset=utf-8' }])).toBe(true)
  expect(isJsonResponse([{ name: 'content-type', value: 'application/problem+json' }])).toBe(true)
  expect(isJsonResponse([{ name: 'content-type', value: 'text/html' }])).toBe(false)
}

const rewrittenHeadersDropLengthAndEncoding = () => {
  const headers = rewrittenHeaders([
    { name: 'Content-Length', value: '120' },
    { name: 'Content-Encoding', value: 'br' },
    { name: 'Content-Type', value: 'application/json' },
  ])

  expect(headers.map((header) => header.name.toLowerCase())).not.toContain('content-length')
  expect(headers.map((header) => header.name.toLowerCase())).not.toContain('content-encoding')
  expect(headers.map((header) => header.name.toLowerCase())).toContain('content-type')
}

const emptiesListsAndCounters = () => {
  const page = { data: [{ id: 1 }, { id: 2 }], total: 2, hasMore: true, nextCursor: 'abc', title: 'Users', tags: ['a', 'b'] }
  const { value, changed } = emptyCollections(page)

  expect(value).toEqual({ data: [], total: 0, hasMore: false, nextCursor: null, title: 'Users', tags: ['a', 'b'] })
  expect(changed).toBeGreaterThan(0)
  expect(emptyJsonBody('[{"id":1}]')).toBe('[]')
  expect(emptyJsonBody('{"name":"Ana"}')).toBeNull()
  expect(emptyJsonBody('not json')).toBeNull()
}

const blanksTextButKeepsIds = () => {
  const { value, changed } = blankFields({ id: 'u1', name: 'Ana', email: 'ana@x.io', status: 'paid', createdAt: '2026-01-01', avatarUrl: '/a.png' }, 1)

  expect(changed).toBe(2)
  expect(value).toMatchObject({ id: 'u1', status: 'paid', createdAt: '2026-01-01', avatarUrl: '/a.png' })
  const name: unknown = Reflect.get(Object(value), 'name')

  expect(name === '' || name === null).toBe(true)
  expect(blankJsonBody('{"id":"u1"}', 1)).toBeNull()
}

const blankingIsSeeded = () => {
  const body = JSON.stringify([{ name: 'a' }, { name: 'b' }, { name: 'c' }, { name: 'd' }, { name: 'e' }, { name: 'f' }])

  expect(blankJsonBody(body, 7)).toBe(blankJsonBody(body, 7))
}

test('every method but GET and HEAD is a write', writesAreEveryNonReadMethod)

test('a GraphQL POST with only queries is a read; any mutation is a write', graphqlQueriesAreReads)

test('fetch and XHR are data; JSON is read from the content type', dataRequestsAndJson)

test('a rewritten body drops the length and encoding headers it no longer matches', rewrittenHeadersDropLengthAndEncoding)

test('the empty scenario empties lists, zeroes counts and ends pagination', emptiesListsAndCounters)

test('the empty-fields scenario blanks text but keeps ids, status, dates and URLs', blanksTextButKeepsIds)

test('the same seed blanks the same fields', blankingIsSeeded)

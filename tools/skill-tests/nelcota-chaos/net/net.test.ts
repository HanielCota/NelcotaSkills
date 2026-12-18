// The network chaos: which requests count as writes, and how JSON bodies are emptied or blanked.

import { expect, test } from 'bun:test'

import { blankFields, blankJsonBody } from '#skills/nelcota-chaos/scripts/net/json-blank.ts'
import {
  emptyCollections,
  emptyJsonBody,
} from '#skills/nelcota-chaos/scripts/net/json-empty.ts'
import {
  definitionsOf,
  isDataRequest,
  isJsonResponse,
  isWrite,
  jsonHeaders,
  rewrittenHeaders,
} from '#skills/nelcota-chaos/scripts/net/requests.ts'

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
  expect(
    isWrite('POST', JSON.stringify([{ query: 'query A { a }' }, { query: 'query B { b }' }])),
  ).toBe(false)
  expect(isWrite('POST', JSON.stringify({ query: 'mutation Pay { pay(amount: 49) }' }))).toBe(
    true,
  )
  expect(
    isWrite(
      'POST',
      JSON.stringify([{ query: 'query A { a }' }, { query: 'mutation B { b }' }]),
    ),
  ).toBe(true)
  expect(isWrite('POST', 'not json')).toBe(true)
}

const graphqlMultiOperationAndComments = () => {
  expect(
    isWrite('POST', JSON.stringify({ query: 'query A { a }\nmutation B { deleteAll }' })),
  ).toBe(true)
  expect(
    isWrite(
      'POST',
      JSON.stringify({
        query: 'fragment F on User { id }\nmutation B { deleteUser { ...F } }',
      }),
    ),
  ).toBe(true)
  expect(
    isWrite(
      'POST',
      JSON.stringify({ query: 'query A { a }\nfragment F on User { id }\nmutation B { b }' }),
    ),
  ).toBe(true)
  expect(
    isWrite(
      'POST',
      JSON.stringify({
        query:
          '# mutation in comment\nquery A { note(text: "mutation in string", doc: """mutation in block""") }',
      }),
    ),
  ).toBe(false)
  expect(
    isWrite(
      'POST',
      JSON.stringify({ query: 'query A { note(text: "unclosed\nmutation B { b }' }),
    ),
  ).toBe(true)
}

const syntheticJsonCarriesCorsForOrigin = () => {
  const sameOrigin = jsonHeaders(null)
  const crossOrigin = jsonHeaders('https://app.example.com')

  expect(sameOrigin).toEqual([
    { name: 'Content-Type', value: 'application/json; charset=utf-8' },
  ])
  expect(crossOrigin).toContainEqual({
    name: 'Access-Control-Allow-Origin',
    value: 'https://app.example.com',
  })
  expect(crossOrigin).toContainEqual({
    name: 'Access-Control-Allow-Credentials',
    value: 'true',
  })
  expect(crossOrigin).toContainEqual({ name: 'Vary', value: 'Origin' })
}

const dataRequestsAndJson = () => {
  expect(isDataRequest('Fetch')).toBe(true)
  expect(isDataRequest('XHR')).toBe(true)
  expect(isDataRequest('Script')).toBe(false)
  expect(
    isJsonResponse([{ name: 'Content-Type', value: 'application/json; charset=utf-8' }]),
  ).toBe(true)
  expect(isJsonResponse([{ name: 'content-type', value: 'application/problem+json' }])).toBe(
    true,
  )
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
  const page = {
    data: [{ id: 1 }, { id: 2 }],
    total: 2,
    hasMore: true,
    nextCursor: 'abc',
    title: 'Users',
    tags: ['a', 'b'],
  }
  const { value, changed } = emptyCollections(page)

  expect(value).toEqual({
    data: [],
    total: 0,
    hasMore: false,
    nextCursor: null,
    title: 'Users',
    tags: ['a', 'b'],
  })
  expect(changed).toBeGreaterThan(0)
  expect(emptyJsonBody('[{"id":1}]')).toBe('[]')
  expect(emptyJsonBody('{"name":"Ana"}')).toBeNull()
  expect(emptyJsonBody('not json')).toBeNull()
}

const blanksTextButKeepsIds = () => {
  const { value, changed } = blankFields(
    {
      id: 'u1',
      name: 'Ana',
      email: 'ana@x.io',
      status: 'paid',
      createdAt: '2026-01-01',
      avatarUrl: '/a.png',
    },
    1,
  )

  expect(changed).toBe(2)
  expect(value).toMatchObject({
    id: 'u1',
    status: 'paid',
    createdAt: '2026-01-01',
    avatarUrl: '/a.png',
  })
  const name: unknown = Reflect.get(Object(value), 'name')

  expect(name === '' || name === null).toBe(true)
  expect(blankJsonBody('{"id":"u1"}', 1)).toBeNull()
}

const blankingIsSeeded = () => {
  const body = JSON.stringify([
    { name: 'a' },
    { name: 'b' },
    { name: 'c' },
    { name: 'd' },
    { name: 'e' },
    { name: 'f' },
  ])

  expect(blankJsonBody(body, 7)).toBe(blankJsonBody(body, 7))
}

test('every method but GET and HEAD is a write', writesAreEveryNonReadMethod)

test(
  'a GraphQL POST with only queries is a read; any mutation is a write',
  graphqlQueriesAreReads,
)

test(
  'multi-operation GraphQL mutations are blocked while comments and strings are ignored',
  graphqlMultiOperationAndComments,
)

test(
  'synthetic JSON answers include CORS headers when an Origin is present',
  syntheticJsonCarriesCorsForOrigin,
)

test('fetch and XHR are data; JSON is read from the content type', dataRequestsAndJson)

test(
  'a rewritten body drops the length and encoding headers it no longer matches',
  rewrittenHeadersDropLengthAndEncoding,
)

test(
  'the empty scenario empties lists, zeroes counts and ends pagination',
  emptiesListsAndCounters,
)

test(
  'the empty-fields scenario blanks text but keeps ids, status, dates and URLs',
  blanksTextButKeepsIds,
)

test('the same seed blanks the same fields', blankingIsSeeded)

const graphqlReadsInAnyOrder = () => {
  const post = (query: string) => isWrite('POST', JSON.stringify({ query }))

  // Fragments interpolated ahead of the query, as a gql template often puts them, still only read.
  expect(post('fragment U on User { id name }\nquery Me { me { ...U } }')).toBe(false)
  expect(post('query Me($f: Filter = { a: 1 }) { me(f: $f) { id } }')).toBe(false)
  // A field named "mutation" is a field, not an operation.
  expect(post('query Audit { audit { mutation } }')).toBe(false)
  expect(post('fragment U on User { id }\nsubscription S { me { ...U } }')).toBe(true)
  expect(post('fragment U on User { id }')).toBe(true)
  expect(post('query A { a }}')).toBe(true)
  expect(definitionsOf('fragment F on U { id }\n{ me { ...F } }')).toEqual([
    'fragment',
    'query',
  ])
}

test(
  'GraphQL reads are read by their top-level definitions: fragments first, fields named mutation',
  graphqlReadsInAnyOrder,
)

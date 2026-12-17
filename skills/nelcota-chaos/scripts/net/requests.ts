// Which requests write, which carry data and which responses are JSON. Pure, so the guard is testable.

export type Header = { name: string; value: string }

const READ_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

// GraphQL comments and string literals (single-line and block) are ignored before checking operations.
const GQL_IGNORED = /"""(?:\\"""|[\s\S])*?"""|"(?:\\.|[^"\\\r\n])*"|#[^\n]*/g
const GQL_QUERY_START = /^\s*(?:query\b|\{)/
const GQL_MUTATION = /\bmutation\b/

const isList = (value: unknown): value is unknown[] => Array.isArray(value)

const operationsOf = (body: string): unknown[] | null => {
  try {
    const parsed: unknown = JSON.parse(body)

    return isList(parsed) ? parsed : [parsed]
  } catch {
    return null
  }
}

const stripGraphql = (query: string) => query.replace(GQL_IGNORED, ' ')

const isReadOperation = (operation: unknown) => {
  if (typeof operation !== 'object' || operation === null || !('query' in operation)) return false


  const { query } = operation

  if (typeof query !== 'string') return false


  const stripped = stripGraphql(query)

  return GQL_QUERY_START.test(stripped) && !GQL_MUTATION.test(stripped)
}

// A POST whose every operation is a GraphQL query only reads. Anything unclear counts as a write.
const isGraphqlRead = (body: string | undefined) => {
  if (body === undefined || body === '') return false


  const operations = operationsOf(body)

  return operations !== null && operations.length > 0 && operations.every(isReadOperation)
}

// The guard stubs every write, so chaos on a real, signed-in app never reaches its backend.
export const isWrite = (method: string, body: string | undefined) => {
  if (READ_METHODS.has(method.toUpperCase())) return false


  return !isGraphqlRead(body)
}

// Data the page fetches after it loads; documents, scripts and images are not data.
export const isDataRequest = (resourceType: string) => resourceType === 'XHR' || resourceType === 'Fetch'

const headerValue = (headers: readonly Header[], name: string) =>
  headers.find((header) => header.name.toLowerCase() === name)?.value ?? null

export const isJsonResponse = (headers: readonly Header[]) => /\bjson\b/i.test(headerValue(headers, 'content-type') ?? '')

export const isSuccess = (status: number) => status >= 200 && status < 300

// Headers for a body the guard or a scenario rewrote: the old length and encoding no longer apply.
export const rewrittenHeaders = (headers: readonly Header[]): Header[] => [
  ...headers.filter((header) => !/^(?:content-length|content-encoding|content-type|etag)$/i.test(header.name)),
  { name: 'Content-Type', value: 'application/json; charset=utf-8' },
]

// Synthetic JSON answers (stubbed writes, 500s) carry CORS headers when the request had an Origin.
export const jsonHeaders = (origin: string | null): Header[] => [
  { name: 'Content-Type', value: 'application/json; charset=utf-8' },
  ...(origin === null || origin === ''
    ? []
    : [
        { name: 'Access-Control-Allow-Origin', value: origin },
        { name: 'Access-Control-Allow-Credentials', value: 'true' },
        { name: 'Vary', value: 'Origin' },
      ]),
]

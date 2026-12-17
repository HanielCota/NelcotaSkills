// Empty collections in a JSON response, keeping its shape: the screen gets "no items", not a broken payload.
// A top-level array becomes []; deeper, arrays of objects (data, items, edges, nodes...) become [], counts drop
// to 0, "has more" flags to false and cursors to null, so pagination agrees with the empty list.

export type Rewrite = { value: unknown; changed: number }

const MAX_DEPTH = 4

const COUNT_KEYS = new Set([
  'total',
  'count',
  'totalcount',
  'total_count',
  'totalitems',
  'total_items',
  'totalresults',
  'total_results',
  'totalrecords',
  'recordstotal',
  'recordsfiltered',
  'totalpages',
  'total_pages',
  'pagecount',
])
const MORE_FLAGS = new Set(['hasnextpage', 'haspreviouspage', 'hasmore', 'has_more', 'has_next', 'has_next_page', 'has_previous_page'])
const CURSORS = new Set(['next', 'nextcursor', 'next_cursor', 'endcursor', 'startcursor', 'next_page_url', 'nextpage', 'next_page', 'nextpagetoken'])

const isObjectList = (value: unknown[]) => value.some((item) => typeof item === 'object' && item !== null)

const isPlainObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)

const emptyField = (key: string, value: unknown) => {
  const name = key.toLowerCase()

  if (typeof value === 'number' && COUNT_KEYS.has(name)) return 0

  if (typeof value === 'boolean' && MORE_FLAGS.has(name)) return false

  if ((typeof value === 'string' || typeof value === 'number') && CURSORS.has(name)) return null


  return value
}

const emptyObject = (value: Record<string, unknown>, depth: number): Rewrite => {
  let changed = 0
  const entries = Object.entries(value).map(([key, field]) => {
    const rewritten = emptyValue(field, depth + 1)

    changed += rewritten.changed

    return [key, rewritten.value === field ? emptyField(key, field) : rewritten.value]
  })

  return { value: Object.fromEntries(entries), changed }
}

const emptyValue = (value: unknown, depth: number): Rewrite => {
  if (Array.isArray(value) && value.length > 0 && (depth === 0 || isObjectList(value))) return { value: [], changed: 1 }

  if (!isPlainObject(value) || depth >= MAX_DEPTH) return { value, changed: 0 }


  return emptyObject(value, depth)
}

export const emptyCollections = (value: unknown): Rewrite => emptyValue(value, 0)

// The body as text in, the rewritten body out; null when it is not JSON or has no collection.
export const emptyJsonBody = (body: string): string | null => {
  try {
    const rewritten = emptyCollections(JSON.parse(body))

    return rewritten.changed > 0 ? JSON.stringify(rewritten.value) : null
  } catch {
    return null
  }
}

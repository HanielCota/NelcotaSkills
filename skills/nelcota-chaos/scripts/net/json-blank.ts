// Missing fields in a JSON response: text values become "" or null, as an API returns for a user with no
// name, a payment with no description. Ids, links, types and dates stay, so the screen still renders.

import { createRandom } from '../mutate/random.ts'

const MAX_DEPTH = 8

// Keys the app needs to keep working: blanking them tests routing, not the screen.
const KEPT = /(?:^id$|_id$|Id$|^uuid$|^key$|^slug$|^type$|^kind$|^status$|^state$|^role$|href|url$|Url$|^src$|^path$|cursor|__typename|date|At$|_at$|^locale$|^currency$)/

export type Blanked = { value: unknown; changed: number }

const blankText = (random: () => number) => (random() < 0.5 ? '' : null)

const isPlainObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)

const blankEntries = (value: Record<string, unknown>, random: () => number, depth: number): Blanked => {
  let changed = 0
  const entries = Object.entries(value).map(([key, field]) => {
    if (typeof field === 'string' && !KEPT.test(key) && field !== '') {
      changed += 1

      return [key, blankText(random)]
    }

    const nested = blankValue(field, random, depth + 1)

    changed += nested.changed

    return [key, nested.value]
  })

  return { value: Object.fromEntries(entries), changed }
}

const blankValue = (value: unknown, random: () => number, depth: number): Blanked => {
  if (depth >= MAX_DEPTH) return { value, changed: 0 }

  if (isPlainObject(value)) return blankEntries(value, random, depth)

  if (!Array.isArray(value)) return { value, changed: 0 }


  let changed = 0
  const items = value.map((item: unknown) => {
    const nested = blankValue(item, random, depth + 1)

    changed += nested.changed

    return nested.value
  })

  return { value: items, changed }
}

export const blankFields = (value: unknown, seed: number): Blanked => blankValue(value, createRandom(seed), 0)

export const blankJsonBody = (body: string, seed: number): string | null => {
  try {
    const blanked = blankFields(JSON.parse(body), seed)

    return blanked.changed > 0 ? JSON.stringify(blanked.value) : null
  } catch {
    return null
  }
}

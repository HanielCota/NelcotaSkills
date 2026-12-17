import messages from './pt-BR.json' with { type: 'json' }

type Catalog = typeof messages

export type TranslationKey = {
  [Group in keyof Catalog]: `${Group}.${keyof Catalog[Group] & string}`
}[keyof Catalog]

type Parameters = Readonly<Record<string, number | string>>

const catalog = new Map(
  Object.entries(messages).flatMap(([group, entries]) =>
    Object.entries(entries).map(([key, value]) => [`${group}.${key}`, value] as const),
  ),
)

const isPrintable = (value: number | string) => {
  return typeof value === 'string' || Number.isFinite(value)
}

export const interpolate = (message: string | undefined, params: Parameters = {}): string => {
  if (message === undefined || message.trim().length === 0) return messages.errors.unexpected

  const missing = new Set<string>()

  const result = message.replace(/\{(\w+)\}/g, (_, key: string) => {
    const value = params[key]

    // A non-finite number would print NaN or Infinity, so it counts as a missing value.
    if (!Object.hasOwn(params, key) || value === undefined || !isPrintable(value)) {
      missing.add(key)

      return ''
    }

    return String(value)
  })

  if (missing.size > 0) return messages.errors.unexpected

  return result
}

export const t = (key: TranslationKey, params?: Parameters) => {
  return interpolate(catalog.get(key), params)
}

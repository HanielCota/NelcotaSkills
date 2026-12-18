// Points each culprit style at the CSS rule that sets it, with its file and line, through CSS.getMatchedStylesForNode.

import type { Cluster } from '../probe/types.ts'
import type { Cdp } from '../kit/cdp.ts'
import { isRecord } from '../kit/result.ts'

export type Declaration = { name: string; value: string; important?: boolean }
export type Rule = { selector: string; origin: string; sheetId: string | null; line: number; declarations: Declaration[] }
export type MatchedStyles = { rules: Rule[]; inline: Declaration[] }

// A longhand can come from any of these shorthands (LTR logical mapping; RTL swaps start/end).
const SHORTHANDS: Record<string, string[]> = {
  'padding-left': ['padding', 'padding-inline', 'padding-inline-start'],
  'padding-right': ['padding', 'padding-inline', 'padding-inline-end'],
  'padding-top': ['padding', 'padding-block', 'padding-block-start'],
  'padding-bottom': ['padding', 'padding-block', 'padding-block-end'],
  'margin-left': ['margin', 'margin-inline', 'margin-inline-start'],
  'margin-right': ['margin', 'margin-inline', 'margin-inline-end'],
  'margin-top': ['margin', 'margin-block', 'margin-block-start'],
  'margin-bottom': ['margin', 'margin-block', 'margin-block-end'],
  'border-left-width': ['border-left', 'border', 'border-width', 'border-inline-start', 'border-inline-start-width', 'border-inline'],
  'border-right-width': ['border-right', 'border', 'border-width', 'border-inline-end', 'border-inline-end-width', 'border-inline'],
  left: ['inset', 'inset-inline', 'inset-inline-start'],
  right: ['inset', 'inset-inline', 'inset-inline-end'],
  top: ['inset', 'inset-block', 'inset-block-start'],
  bottom: ['inset', 'inset-block', 'inset-block-end'],
  width: ['inline-size', 'flex-basis', 'size'],
  height: ['block-size', 'size'],
  'column-gap': ['gap'],
  'align-items': ['place-items'],
  'align-self': ['place-self'],
  'justify-content': ['place-content'],
  'line-height': ['font'],
}

const textOf = (value: unknown) => (typeof value === 'string' ? value : '')

const numberOf = (value: unknown) => (typeof value === 'number' ? value : 0)

export const watchSheets = (cdp: Cdp) => {
  const sheets = new Map<string, { header: Record<string, unknown> }>()

  cdp.on('CSS.styleSheetAdded', (params) => {
    const header = isRecord(params) ? params['header'] : undefined

    if (isRecord(header) && typeof header['styleSheetId'] === 'string') sheets.set(header['styleSheetId'], { header })
  })

  return sheets
}

const readDeclarations = (style: unknown): Declaration[] => {
  const list = isRecord(style) ? style['cssProperties'] : undefined

  if (!Array.isArray(list)) return []


  // Chrome also lists the longhands it expands from each shorthand, without a source range: keep what was written.
  const isWritten = list.some((item: unknown) => isRecord(item) && isRecord(item['range']))

  return list.flatMap((item: unknown) => {
    if (!isRecord(item) || item['disabled'] === true || (isWritten && !isRecord(item['range']))) return []


    const declaration: Declaration = { name: textOf(item['name']), value: textOf(item['value']), important: item['important'] === true }

    return declaration.name === '' || declaration.value === '' ? [] : [declaration]
  })
}

const readRule = (match: unknown): Rule | null => {
  const rule = isRecord(match) ? match['rule'] : undefined

  if (!isRecord(rule)) return null


  const selectorList = rule['selectorList']
  const style = rule['style']
  const range = isRecord(style) ? style['range'] : undefined
  const sheetId = textOf(rule['styleSheetId'])

  return {
    selector: isRecord(selectorList) ? textOf(selectorList['text']) : '',
    origin: textOf(rule['origin']),
    sheetId: sheetId === '' ? null : sheetId,
    line: isRecord(range) ? numberOf(range['startLine']) : 0,
    declarations: readDeclarations(style),
  }
}

const swapLogical = (names: string[]) => names.map((name) => name.replace(/-(start|end)(?=-|$)/, (_, edge: string) => (edge === 'start' ? '-end' : '-start')))

const shorthandsFor = (prop: string, rtl: boolean) => {
  const list = SHORTHANDS[prop] ?? []

  return rtl ? swapLogical(list) : list
}

export const findDeclaration = (declarations: Declaration[], prop: string, rtl = false): Declaration | null => {
  const nameSet = new Set([prop, ...shorthandsFor(prop, rtl)])
  const important = declarations.findLast((declaration) => declaration.important === true && nameSet.has(declaration.name))

  if (important !== undefined) return important


  return declarations.findLast((declaration) => nameSet.has(declaration.name)) ?? null
}

// Which value of a box shorthand sets each side: top right bottom left, with CSS's rules for 1 to 3 values.
const SIDE_INDEX: Record<string, number[]> = {
  top: [0, 0, 0, 0],
  right: [0, 1, 1, 1],
  bottom: [0, 0, 2, 2],
  left: [0, 1, 1, 3],
}
const BOX_SHORTHANDS = new Set(['padding', 'margin', 'inset'])

// Shorthands that mix a width with a style and a colour: a var() in them may be the colour, never trusted as the width.
const MIXED_SHORTHANDS = new Set(['border', 'border-left', 'border-right', 'border-inline', 'border-inline-start', 'border-inline-end', 'font'])

// Space-separated values, keeping functions whole: "calc(var(--spacing) * 3) 8px" is two values.
const depthOf = (part: string) => (part.match(/\(/g) ?? []).length - (part.match(/\)/g) ?? []).length

export const splitValues = (value: string) =>
  value
    .trim()
    .split(/\s+/)
    .reduce<{ values: string[]; open: number }>(
      (state, part) => {
        if (part === '') return state

        const merged = state.open > 0 ? [...state.values.slice(0, -1), `${state.values.at(-1) ?? ''} ${part}`] : [...state.values, part]

        return { values: merged, open: state.open + depthOf(part) }
      },
      { values: [], open: 0 },
    ).values

// padding-inline, margin-inline and inset-inline: start then end (left then right in LTR, swapped in RTL).
const INLINE_SHORTHANDS = new Set(['padding-inline', 'margin-inline', 'inset-inline'])

// The variable behind the culprit's side: from the longhand itself, or from its slot in padding/margin/inset/gap.
const isWholeValue = (name: string, prop: string) => name === prop || name.endsWith('-start') || name.endsWith('-end')

const sideOf = (prop: string) => /(?:^|-)(top|right|bottom|left)(?:-|$)/.exec(prop)?.[1] ?? 'top'

// The second value of a two-value shorthand, when the culprit is its second part.
const secondWhen = (isSecond: boolean, count: number) => (isSecond && count > 1 ? 1 : 0)

// gap is "row column": column-gap is its second value when there are two.
const slotOf = (name: string, prop: string, count: number, rtl: boolean) => {
  if (name === 'gap') return secondWhen(prop === 'column-gap', count)

  if (INLINE_SHORTHANDS.has(name)) return secondWhen(rtl ? sideOf(prop) === 'left' : sideOf(prop) === 'right', count)

  if (!BOX_SHORTHANDS.has(name)) return null


  return SIDE_INDEX[sideOf(prop)]?.[count - 1] ?? 0
}

const valueFor = (declaration: Declaration, prop: string, rtl: boolean) => {
  if (MIXED_SHORTHANDS.has(declaration.name) && declaration.name !== prop) return null

  if (isWholeValue(declaration.name, prop)) return declaration.value


  const values = splitValues(declaration.value)
  const slot = slotOf(declaration.name, prop, values.length, rtl)

  return slot === null ? null : (values[slot] ?? null)
}

// Matches a direct var(--name) (with optional fallback), not expressions like calc(var(--spacing) * 2.5).
const isBareVar = (value: string) => {
  if (!value.startsWith('var(') || !value.endsWith(')')) return false


  let depth = 0

  for (let index = 3; index < value.length; index += 1) {
    if (value[index] === '(') depth += 1

    if (value[index] === ')') depth -= 1

    if (depth === 0 && index < value.length - 1) return false
  }

  return depth === 0
}

export const tokenOf = (declaration: Declaration, prop: string, rtl = false): string | null => {
  const value = valueFor(declaration, prop, rtl)?.trim() ?? null

  if (value === null || !isBareVar(value)) return null


  return /^var\(\s*(--[\w-]+)/.exec(value)?.[1] ?? null
}

// Vite serves CSS as inline <style> tags that name their file in data-vite-dev-id.
const viteFileOf = async (cdp: Cdp, header: Record<string, unknown>) => {
  if (header['isInline'] !== true || typeof header['ownerNode'] !== 'number') return null


  const described = await cdp.send('DOM.describeNode', { backendNodeId: header['ownerNode'] }).catch(() => null)
  const node = isRecord(described) ? described['node'] : undefined
  const attributes = isRecord(node) && Array.isArray(node['attributes']) ? node['attributes'].map(String) : []
  const index = attributes.indexOf('data-vite-dev-id')

  return index === -1 ? null : (attributes[index + 1] ?? null)
}

const shortPath = (url: string) => url.replaceAll('\\', '/').replace(/^(?:https?|file):\/\/[^/]*/, '').replace(/\?.*$/, '').replace(/^\/+/, '')

type Sheets = ReturnType<typeof watchSheets>

// What one enrichment asks the browser once: the Vite file of each stylesheet, matched rules, and culprit directions.
// Promises are kept, so clusters traced at the same time share one call.
type Lookups = { cdp: Cdp; sheets: Sheets; directions: Record<string, boolean>; viteFiles: Map<string, Promise<string | null>>; matched: Map<number, ReturnType<typeof matchedRules>> }

const remember = <K, V>(cache: Map<K, Promise<V>>, key: K, load: () => Promise<V>) => {
  const known = cache.get(key)

  if (known !== undefined) return known


  const loading = load()

  cache.set(key, loading)

  return loading
}

const locate = async (lookups: Lookups, rule: Rule): Promise<string | null> => {
  const { sheetId } = rule
  const header = sheetId === null ? undefined : lookups.sheets.get(sheetId)?.header

  if (sheetId === null || header === undefined) return null


  const vite = await remember(lookups.viteFiles, sheetId, () => viteFileOf(lookups.cdp, header))

  if (vite !== null) return `${shortPath(vite)}:${String(rule.line + 1)}`


  const source = shortPath(textOf(header['sourceURL']))

  if (source === '') return null


  const offset = header['isInline'] === true ? numberOf(header['startLine']) : 0

  return `${source.split('/').slice(-3).join('/')}:${String(offset + rule.line + 1)}`
}

const nodeOfCulprit = async (cdp: Cdp, id: string) => {
  const evaluated = await cdp.send('Runtime.evaluate', { expression: `globalThis.__inkline.culprit(${JSON.stringify(id)})` })
  const result = isRecord(evaluated) ? evaluated['result'] : undefined
  const objectId = isRecord(result) ? result['objectId'] : undefined

  if (typeof objectId !== 'string') return null


  const requested = await cdp.send('DOM.requestNode', { objectId })

  return isRecord(requested) && typeof requested['nodeId'] === 'number' ? requested['nodeId'] : null
}

const matchedRules = async (cdp: Cdp, nodeId: number): Promise<MatchedStyles> => {
  const matched = await cdp.send('CSS.getMatchedStylesForNode', { nodeId })
  const rules = isRecord(matched) && Array.isArray(matched['matchedCSSRules']) ? matched['matchedCSSRules'].map(readRule) : []
  const inline = isRecord(matched) ? readDeclarations(matched['inlineStyle']) : []

  return { rules: rules.filter((rule) => rule !== null), inline }
}

const findInRules = (rules: Rule[], prop: string, rtl: boolean, importantOnly: boolean) => {
  for (let index = rules.length - 1; index >= 0; index -= 1) {
    const rule = rules[index]

    if (rule?.origin !== 'regular') continue

    const list = importantOnly ? rule.declarations.filter((declaration) => declaration.important === true) : rule.declarations
    const declaration = findDeclaration(list, prop, rtl)

    if (declaration !== null) return { declaration, rule }
  }

  return null
}

// Cascade precedence: inline !important > author !important > inline normal > last author normal.
export const winningDeclaration = (matched: MatchedStyles, prop: string, rtl = false) => {
  const fromInline = findDeclaration(matched.inline, prop, rtl)

  if (fromInline?.important === true) return { declaration: fromInline, rule: null }

  const fromImportantRule = findInRules(matched.rules, prop, rtl, true)

  if (fromImportantRule !== null) return fromImportantRule

  if (fromInline !== null) return { declaration: fromInline, rule: null }


  return findInRules(matched.rules, prop, rtl, false)
}

type Won = NonNullable<ReturnType<typeof winningDeclaration>>

const applyWinner = (cluster: Cluster, won: Won, at: string | null, rtl: boolean) => {
  const { cause } = cluster

  if (cause === null) return


  const { declaration, rule } = won
  const token = tokenOf(declaration, cause.prop, rtl)

  cause.rule = rule === null ? 'style=""' : rule.selector
  cause.css = `${declaration.name}: ${declaration.value}`

  if (at !== null) cause.at = at

  if (token === null) return


  cause.token = token

  // A token whose own value is off the scale is fixed at the token; a wrong token choice is fixed where it is used.
  if (cause.offScale === true) cluster.fix = 'token'
}

const enrichOne = async (lookups: Lookups, cluster: Cluster) => {
  const { cause } = cluster

  if (cause === null || cause.prop === 'artwork') return


  const { cdp } = lookups
  const rtl = lookups.directions[cluster.id] === true
  const nodeId = await nodeOfCulprit(cdp, cluster.id)
  const won = nodeId === null ? null : winningDeclaration(await remember(lookups.matched, nodeId, () => matchedRules(cdp, nodeId)), cause.prop, rtl)

  if (won === null) return


  const at = won.rule === null ? null : await locate(lookups, won.rule)

  applyWinner(cluster, won, at, rtl)
}

const directionsOf = async (cdp: Cdp, ids: string[]): Promise<Record<string, boolean>> => {
  if (ids.length === 0) return {}


  const expression = `Object.fromEntries(${JSON.stringify(ids)}.map((id) => { const el = globalThis.__inkline.culprit(id); return [id, el !== null && getComputedStyle(el).direction === 'rtl'] }))`
  const evaluated = await cdp.send('Runtime.evaluate', { expression, returnByValue: true }).catch(() => null)
  const result = isRecord(evaluated) ? evaluated['result'] : undefined
  const value = isRecord(result) ? result['value'] : undefined

  if (!isRecord(value)) return {}


  return Object.fromEntries(Object.entries(value).map(([id, flag]) => [id, flag === true]))
}

// Clusters are traced a few at a time: each takes several round trips, and each cluster writes only its own cause.
const CONCURRENT_CLUSTERS = 4

// Runs the task on every value, at most limit at a time; a task that fails does not stop the others.
export const eachLimited = async <T>(values: T[], limit: number, task: (value: T) => Promise<void>) => {
  const queue = { next: 0 }

  const worker = async () => {
    while (queue.next < values.length) {
      const value = values[queue.next]

      queue.next += 1

      if (value !== undefined) await task(value).catch(() => undefined)
    }
  }

  await Promise.all(Array.from({ length: Math.max(1, Math.min(limit, values.length)) }, worker))
}

export const enrichCauses = async (cdp: Cdp, clusters: Cluster[], sheets: Sheets) => {
  await cdp.send('DOM.getDocument', { depth: 0 })

  const directions = await directionsOf(cdp, clusters.map((cluster) => cluster.id))
  const lookups: Lookups = { cdp, sheets, directions, viteFiles: new Map(), matched: new Map() }

  await eachLimited(clusters, CONCURRENT_CLUSTERS, (cluster) => enrichOne(lookups, cluster))
}

// Points each culprit style at the CSS rule that sets it, with its file and line, through CSS.getMatchedStylesForNode.

import type { Cluster } from '../probe/types.ts'
import type { Cdp } from './cdp.ts'
import { isRecord } from './result.ts'

type Declaration = { name: string; value: string }
type Rule = { selector: string; origin: string; sheetId: string | null; line: number; declarations: Declaration[] }

// A longhand can come from any of these shorthands.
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
  width: ['inline-size', 'flex-basis', 'size'],
  height: ['block-size', 'size'],
  'column-gap': ['gap'],
  'align-items': ['place-items'],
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


    const declaration = { name: textOf(item['name']), value: textOf(item['value']) }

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

const findDeclaration = (declarations: Declaration[], prop: string) => {
  const names = [prop, ...(SHORTHANDS[prop] ?? [])]

  return names.map((name) => declarations.findLast((declaration) => declaration.name === name)).find((found) => found !== undefined) ?? null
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

// padding-inline and margin-inline: start then end, which are left then right in left-to-right text.
const INLINE_SHORTHANDS = new Set(['padding-inline', 'margin-inline'])

// The variable behind the culprit's side: from the longhand itself, or from its slot in padding/margin/inset/gap.
const isWholeValue = (name: string, prop: string) => name === prop || name.endsWith('-start') || name.endsWith('-end')

const sideOf = (prop: string) => /-(top|right|bottom|left)(?:-|$)/.exec(prop)?.[1] ?? 'top'

// The second value of a two-value shorthand, when the culprit is its second part.
const secondWhen = (isSecond: boolean, count: number) => (isSecond && count > 1 ? 1 : 0)

// gap is "row column": column-gap is its second value when there are two.
const slotOf = (name: string, prop: string, count: number) => {
  if (name === 'gap') return secondWhen(prop === 'column-gap', count)

  if (INLINE_SHORTHANDS.has(name)) return secondWhen(sideOf(prop) === 'right', count)

  if (!BOX_SHORTHANDS.has(name)) return null


  return SIDE_INDEX[sideOf(prop)]?.[count - 1] ?? 0
}

const valueFor = (declaration: Declaration, prop: string) => {
  if (MIXED_SHORTHANDS.has(declaration.name) && declaration.name !== prop) return null

  if (isWholeValue(declaration.name, prop)) return declaration.value


  const values = splitValues(declaration.value)
  const slot = slotOf(declaration.name, prop, values.length)

  return slot === null ? null : (values[slot] ?? null)
}

export const tokenOf = (declaration: Declaration, prop: string): string | null => {
  const value = valueFor(declaration, prop)

  return value === null ? null : (/var\((--[\w-]+)/.exec(value)?.[1] ?? null)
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

const shortPath = (url: string) => url.replace(/^(?:https?|file):\/\/[^/]*/, '').replace(/\?.*$/, '').replace(/^\/+/, '')

type Sheets = ReturnType<typeof watchSheets>

// What one enrichment asks the browser once: the Vite file of each stylesheet and the matched rules of each node.
// Promises are kept, so clusters traced at the same time share one call.
type Lookups = { cdp: Cdp; sheets: Sheets; viteFiles: Map<string, Promise<string | null>>; matched: Map<number, ReturnType<typeof matchedRules>> }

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


  const offset = header['isInline'] === true ? numberOf(header['startLine']) : 0

  return `${shortPath(textOf(header['sourceURL'])).split('/').slice(-3).join('/')}:${String(offset + rule.line + 1)}`
}

const nodeOfCulprit = async (cdp: Cdp, id: string) => {
  const evaluated = await cdp.send('Runtime.evaluate', { expression: `globalThis.__inkline.culprit(${JSON.stringify(id)})` })
  const result = isRecord(evaluated) ? evaluated['result'] : undefined
  const objectId = isRecord(result) ? result['objectId'] : undefined

  if (typeof objectId !== 'string') return null


  const requested = await cdp.send('DOM.requestNode', { objectId })

  return isRecord(requested) && typeof requested['nodeId'] === 'number' ? requested['nodeId'] : null
}

const matchedRules = async (cdp: Cdp, nodeId: number) => {
  const matched = await cdp.send('CSS.getMatchedStylesForNode', { nodeId })
  const rules = isRecord(matched) && Array.isArray(matched['matchedCSSRules']) ? matched['matchedCSSRules'].map(readRule) : []
  const inline = isRecord(matched) ? readDeclarations(matched['inlineStyle']) : []

  return { rules: rules.filter((rule) => rule !== null), inline }
}

// The winning declaration: inline style, else the last author rule that sets the property.
const winningDeclaration = (matched: Awaited<ReturnType<typeof matchedRules>>, prop: string) => {
  const fromInline = findDeclaration(matched.inline, prop)

  if (fromInline !== null) return { declaration: fromInline, rule: null }


  const winner = matched.rules.filter((rule) => rule.origin === 'regular').findLast((rule) => findDeclaration(rule.declarations, prop) !== null)
  const declaration = winner === undefined ? null : findDeclaration(winner.declarations, prop)

  return winner === undefined || declaration === null ? null : { declaration, rule: winner }
}

type Won = NonNullable<ReturnType<typeof winningDeclaration>>

const applyWinner = (cluster: Cluster, cause: NonNullable<Cluster['cause']>, won: Won, at: string | null) => {
  const { declaration, rule } = won
  const token = tokenOf(declaration, cause.prop)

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
  const nodeId = await nodeOfCulprit(cdp, cluster.id)
  const won = nodeId === null ? null : winningDeclaration(await remember(lookups.matched, nodeId, () => matchedRules(cdp, nodeId)), cause.prop)

  if (won === null) return


  const at = won.rule === null ? null : await locate(lookups, won.rule)

  applyWinner(cluster, cause, won, at)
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

  const lookups: Lookups = { cdp, sheets, viteFiles: new Map(), matched: new Map() }

  await eachLimited(clusters, CONCURRENT_CLUSTERS, (cluster) => enrichOne(lookups, cluster))
}

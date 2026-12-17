// Points each cause at the CSS rule that sets its property, with file and line, through CSS.getMatchedStylesForNode.
// When nothing sets it (min-width: auto is the default), "at" is the last rule styling the element: where to add the fix.

import type { RawGroup } from '../probe/types.ts'
import type { Cdp } from './cdp.ts'
import { isRecord } from './result.ts'

type Declaration = { name: string; value: string }
type Rule = { selector: string; origin: string; sheetId: string | null; line: number; declarations: Declaration[] }
type Sheets = Map<string, Record<string, unknown>>

// A longhand can come from any of these shorthands.
const SHORTHANDS: Record<string, string[]> = {
  'min-width': ['min-inline-size'],
  width: ['inline-size', 'flex-basis', 'flex'],
  height: ['block-size'],
  'max-height': ['max-block-size'],
  'flex-wrap': ['flex-flow'],
  'flex-shrink': ['flex'],
  'white-space': ['text-wrap', 'white-space-collapse', 'text-wrap-mode'],
  'overflow-x': ['overflow'],
  overflow: ['overflow-x', 'overflow-y'],
  'grid-template-columns': ['grid-template', 'grid'],
  'text-overflow': [],
  color: [],
}

const textOf = (value: unknown) => (typeof value === 'string' ? value : '')

const numberOf = (value: unknown) => (typeof value === 'number' ? value : 0)

export const watchSheets = (cdp: Cdp): Sheets => {
  const sheets: Sheets = new Map()

  cdp.on('CSS.styleSheetAdded', (params) => {
    const header = isRecord(params) ? params['header'] : undefined

    if (isRecord(header) && typeof header['styleSheetId'] === 'string') sheets.set(header['styleSheetId'], header)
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

const findDeclaration = (declarations: readonly Declaration[], prop: string) => {
  const names = [prop, ...(SHORTHANDS[prop] ?? [])]

  return names.map((name) => declarations.findLast((declaration) => declaration.name === name)).find((found) => found !== undefined) ?? null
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

const locate = async (cdp: Cdp, rule: Rule, sheets: Sheets): Promise<string | null> => {
  const header = rule.sheetId === null ? undefined : sheets.get(rule.sheetId)

  if (header === undefined) return null


  const vite = await viteFileOf(cdp, header)

  if (vite !== null) return `${shortPath(vite)}:${String(rule.line + 1)}`


  const offset = header['isInline'] === true ? numberOf(header['startLine']) : 0
  const file = shortPath(textOf(header['sourceURL'])).split('/').slice(-3).join('/')

  return `${file === '' ? 'inline <style>' : file}:${String(offset + rule.line + 1)}`
}

const nodeOfCause = async (cdp: Cdp, key: string) => {
  const evaluated = await cdp.send('Runtime.evaluate', { expression: `globalThis.__chaos.cause(${JSON.stringify(key)})` })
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

  return { rules: rules.filter((rule) => rule?.origin === 'regular'), inline }
}

type Matched = Awaited<ReturnType<typeof matchedRules>>

// "*, ::before" resets (and the audit's own freeze sheet) style everything: no place to add a fix.
const isUniversal = (selector: string) => selector.split(',').every((part) => /^\s*(?:\*|::?[\w-]+|\*::?[\w-]+)\s*$/.test(part))

const traceProp = async (cdp: Cdp, matched: Matched, prop: string, sheets: Sheets) => {
  const inline = findDeclaration(matched.inline, prop)

  if (inline !== null) return { rule: 'style=""', css: `${inline.name}: ${inline.value}`, at: null }


  const winner = matched.rules.findLast((rule) => rule !== null && findDeclaration(rule.declarations, prop) !== null) ?? null
  const target = winner ?? matched.rules.findLast((rule) => rule !== null && !isUniversal(rule.selector)) ?? null
  const declaration = winner === null ? null : findDeclaration(winner.declarations, prop)

  if (target === null) return null


  return { rule: target.selector, css: declaration === null ? null : `${declaration.name}: ${declaration.value}`, at: await locate(cdp, target, sheets) }
}

const enrichOne = async (cdp: Cdp, group: RawGroup, sheets: Sheets) => {
  const { cause } = group

  if (cause.prop === undefined || cause.el === 'console') return


  const nodeId = await nodeOfCause(cdp, group.key)
  const traced = nodeId === null ? null : await traceProp(cdp, await matchedRules(cdp, nodeId), cause.prop, sheets)

  if (traced === null) return


  cause.rule = traced.rule

  if (traced.css !== null) cause.css = traced.css

  if (traced.at !== null) cause.at = traced.at
}

export const enrichCauses = async (cdp: Cdp, groups: readonly RawGroup[], sheets: Sheets) => {
  await cdp.send('DOM.getDocument', { depth: 0 })

  for (const group of groups) await enrichOne(cdp, group, sheets).catch(() => undefined)
}

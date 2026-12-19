// What both adapters share: which files are the project's own, the kind numbers, and reading child nodes by field.

import { fail, ok, type Result } from '../kit/result.ts'
import { KIND_NAMES, type Kinds } from './engine.types.ts'

export const toPosix = (path: string) => path.replaceAll('\\', '/')

// The project's own TypeScript: no declaration files, no JavaScript, nothing installed.
export const isSourcePath = (path: string) => /\.(?:ts|tsx|mts|cts)$/.test(path) && !/\.d\.(?:ts|mts|cts)$/.test(path) && !path.includes('/node_modules/')

const isKinds = (record: Record<string, unknown>): record is Kinds => KIND_NAMES.every((name) => typeof record[name] === 'number')

// The SyntaxKind numbers differ between versions, so each name is read from the API in use.
export const kindsOf = (syntaxKind: Record<string, unknown>): Result<Kinds> => {
  const missing = KIND_NAMES.filter((name) => typeof syntaxKind[name] !== 'number')

  if (missing.length > 0) return fail(`SyntaxKind has no ${missing.join(', ')}`)


  const picked: Record<string, unknown> = Object.fromEntries(KIND_NAMES.map((name) => [name, syntaxKind[name]]))

  return isKinds(picked) ? ok(picked) : fail('SyntaxKind could not be read')
}

const valueOf = (node: object, name: string): unknown => Reflect.get(node, name)

export const fieldOf = <N extends object>(isNode: (value: unknown) => value is N, node: N, name: string) => {
  const value = valueOf(node, name)

  return isNode(value) ? value : null
}

export const itemsOf = <N extends object>(isNode: (value: unknown) => value is N, node: N, name: string) => {
  const value = valueOf(node, name)

  if (!Array.isArray(value)) return []


  const entries: unknown[] = value

  return entries.filter(isNode)
}

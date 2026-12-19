// Each rule, on both TypeScript APIs: what it reports, and the honest code next to it that it must leave alone.

import { afterAll, expect, test } from 'bun:test'

import { removeDir } from '../remove-dir.ts'
import { audit, summaryOf, TYPESCRIPTS, writeProject } from './project.ts'

const TIMEOUT = 60_000
const made: string[] = []

const project = (
  files: Record<string, string>,
  options: Parameters<typeof writeProject>[1] = {},
) => {
  const dir = writeProject(files, options)

  made.push(dir)

  return dir
}

afterAll(async () => {
  await Promise.all(made.map((dir) => removeDir(dir)))
})

const CASTS = `type Order = { id: string; total: number }
type Status = 'open' | 'paid'

export const fromJson = (text: string) => JSON.parse(text) as Order
export const forced = (row: Record<string, unknown>) => row as unknown as Order
export const input = (event: Event) => (event.target as HTMLInputElement).value
export const widened = (order: Order) => order as { id: string }
export const literal = 'open' as Status
export const frozen = ['a', 'b'] as const
export const style = { '--gap': 4 } as Record<'gap', number>
export const caught = (run: () => void) => {
  try {
    run()
  } catch (error) {
    return (error as Error).message
  }

  return ''
}
`

const ANY = `type Order = { id: string }

export const declared = (text: string) => {
  const order: Order = JSON.parse(text)

  return order
}

export const returned = (text: string): Order => JSON.parse(text)

export const passed = (save: (order: Order) => void, text: string) => save(JSON.parse(text))

export const inferred = async () => {
  const response = await fetch('/api')
  const body = await response.json()

  return body
}

export const honest = (text: string) => {
  const body: unknown = JSON.parse(text)

  return body
}

export const logged = (text: string) => console.log(JSON.parse(text))

export const writeOff = (value: any) => value
`

const SWITCHES = `type Status = 'open' | 'paid' | 'shipped'

const unhandled = (value: never): never => {
  throw new Error(String(value))
}

export const missing = (status: Status) => {
  switch (status) {
    case 'open':
      return 1
    case 'paid':
      return 2
  }

  return 0
}

export const swallowed = (status: Status) => {
  switch (status) {
    case 'open':
      return 1
    default:
      return 0
  }
}

export const complete = (status: Status) => {
  switch (status) {
    case 'open':
    case 'paid':
      return 1
    case 'shipped':
      return 2
    default:
      return unhandled(status)
  }
}

export const open = (name: string) => {
  switch (name) {
    case 'a':
      return 1
    default:
      return 0
  }
}
`

const GENERIC = `export const fetchJson = async <T>(url: string): Promise<T> => {
  const response = await fetch(url)

  return (await response.json()) as T
}

export async function readJson<T>(text: string): Promise<T> {
  return JSON.parse(text)
}

export const getJson = <T>(url: string): Promise<T> => fetch(url).then((response) => response.json())

export const loadA = () => fetchJson<{ a: number }>('/a')
export const loadB = () => fetchJson<{ b: number }>('/b')
export const fromText = () => readJson<{ c: number }>('{}')

export const identity = <T>(value: T) => value
export const createBox = <T>() => ({ items: [] as T[] })
export const checked = async <T>(url: string, isValid: (value: unknown) => value is T) => {
  const body: unknown = await (await fetch(url)).json()

  if (!isValid(body)) throw new Error(url)

  return body
}
`

const NON_NULL = `export const first = (items: string[]) => items[0]!.length
export const known = (items: [string]) => items[0]!.length
`

const COMMENTS = `export const a = (value: { name: string }): number => {
  // @ts-ignore
  return value.nam
}

// @ts-expect-error
export const b: number = 'text'

// @ts-expect-error the old API still sends a string
export const c: number = 'text'
`

test.each(TYPESCRIPTS)(
  'casts: claims are reported, widening and const are not (TypeScript $name)',
  async ({ dir: typescript }) => {
    const report = await audit(project({ 'src/casts.ts': CASTS }), typescript)

    expect(summaryOf(report)).toEqual([
      'double-cast src/casts.ts:5',
      'narrowing-cast src/casts.ts:6',
      'unchecked-any src/casts.ts:4',
      'unchecked-any src/casts.ts:15',
    ])
    expect(report.findings.find((finding) => finding.rule === 'unchecked-any')?.root).toBe(
      'JSON.parse()',
    )
  },
  TIMEOUT,
)

test.each(TYPESCRIPTS)(
  'any: reported where it enters a stated type, not where it stays any or unknown (TypeScript $name)',
  async ({ dir: typescript }) => {
    const report = await audit(project({ 'src/any.ts': ANY }), typescript)

    expect(summaryOf(report)).toEqual([
      'unchecked-any src/any.ts:4',
      'unchecked-any src/any.ts:9',
      'unchecked-any src/any.ts:11',
      'any-inferred src/any.ts:15',
      'explicit-any src/any.ts:28',
    ])
  },
  TIMEOUT,
)

test.each(TYPESCRIPTS)(
  'switch: a member left out falls through or into default; a never default and a string switch are fine (TypeScript $name)',
  async ({ dir: typescript }) => {
    const report = await audit(project({ 'src/status.ts': SWITCHES }), typescript)

    expect(summaryOf(report)).toEqual([
      'non-exhaustive src/status.ts:8',
      'default-swallows src/status.ts:19',
    ])
    expect(report.findings[0]?.cause).toContain('"shipped"')
    expect(report.findings[1]?.cause).toBe(
      '"paid", "shipped" fall into `default` unnamed; a member added to the type later will too, with no error',
    )
  },
  TIMEOUT,
)

test.each(TYPESCRIPTS)(
  'generic-cast: one finding per function, with every call that picks the type (TypeScript $name)',
  async ({ dir: typescript }) => {
    const report = await audit(project({ 'src/api.ts': GENERIC }), typescript)
    const fetchJson = report.findings.find((finding) => finding.root === 'fetchJson')

    expect(summaryOf(report)).toEqual([
      'generic-cast src/api.ts:1',
      'generic-cast src/api.ts:7',
      'generic-cast src/api.ts:11',
    ])
    expect(fetchJson?.sites).toEqual(['src/api.ts:13', 'src/api.ts:14'])
    expect(fetchJson?.cause).toContain('(2 calls do)')
  },
  TIMEOUT,
)

test.each(TYPESCRIPTS)(
  '! is reported only where the value can be missing (TypeScript $name)',
  async ({ dir: typescript }) => {
    const report = await audit(project({ 'src/items.ts': NON_NULL }), typescript)

    expect(summaryOf(report)).toEqual(['non-null src/items.ts:1'])
  },
  TIMEOUT,
)

test.each(TYPESCRIPTS)(
  '@ts-ignore and a bare @ts-expect-error are reported; one with a reason is not (TypeScript $name)',
  async ({ dir: typescript }) => {
    const report = await audit(project({ 'src/legacy.ts': COMMENTS }), typescript)

    expect(summaryOf(report)).toEqual([
      'ts-ignore src/legacy.ts:2',
      'bare-expect-error src/legacy.ts:6',
    ])
  },
  TIMEOUT,
)

test.each(TYPESCRIPTS)(
  'strict off is one finding on the tsconfig, and the fix names the schema library the project has (TypeScript $name)',
  async ({ dir: typescript }) => {
    const dir = project(
      {
        'src/a.ts': 'export const parse = (text: string): { id: string } => JSON.parse(text)\n',
      },
      { compilerOptions: { strict: false }, packageJson: { dependencies: { zod: '4.0.0' } } },
    )
    const report = await audit(dir, typescript)

    expect(summaryOf(report)).toEqual([
      'strict-off tsconfig.json:1',
      'unchecked-any src/a.ts:1',
    ])
    expect(report.fixes['unchecked-any']).toContain('`Schema.parse(value)` with zod')
    expect(report.missingFlags).toContain('strictNullChecks')
  },
  TIMEOUT,
)

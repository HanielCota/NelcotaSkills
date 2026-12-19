// Command-line flags. Unknown or malformed flags stop the run: a typo must never skip a check silently.

import { fail, ok, type Result } from '../kit/result.ts'

export type Command = 'audit' | 'flags' | 'compare' | 'help'
export type FailOn = 'none' | 'issue' | 'warn'

export type Flags = {
  tsconfig: string | null
  typescript: string | null
  scope: string[]
  tests: boolean
  out: string
  failOn: FailOn | null
  format: 'json' | 'text'
}

export type Parsed = { command: Command; positional: string[]; flags: Flags }

export const USAGE = `nelcota-types: finds where a TypeScript project's types claim what nothing checks, with the project's own type checker

Usage:
  node scripts/types.ts audit [project folder|tsconfig] [options]
  node scripts/types.ts flags [project folder|tsconfig] [options]
  node scripts/types.ts compare <before-dir> <after-dir>

Options:
  --tsconfig <path>      the tsconfig to load (default: tsconfig.json in the project folder)
  --typescript <folder>  the typescript package to use (default: the project's own, found like its tsc)
  --scope <path>         only report files under this path (repeatable)
  --tests                also report test files (*.test.ts, *.spec.ts, __tests__/), skipped by default
  --out <dir>            where report.json and flags.json go (default: .types)
  --fail-on <none|issue|warn>  exit 1 when findings reach this level
  --format <json|text>   stdout format (default: json; --json is a shortcut)

audit lists the findings. flags measures how many errors each strict flag the project lacks would raise.
Exit codes: 0 pass, 1 findings over the limit, 2 usage or setup error (no tsconfig, no TypeScript), 3 TypeScript failed.`

const VALUE_FLAGS = new Set(['tsconfig', 'typescript', 'scope', 'out', 'fail-on', 'format'])
const COMMANDS: Command[] = ['audit', 'flags', 'compare', 'help']

const defaultFlags = (): Flags => ({
  tsconfig: null,
  typescript: null,
  scope: [],
  tests: false,
  out: '.types',
  failOn: null,
  format: 'json',
})

const SWITCHES: Record<string, Partial<Flags>> = {
  tests: { tests: true },
  json: { format: 'json' },
}

const applyEnum = (flags: Flags, name: string, value: string): Result<Flags> => {
  if (name === 'format') return value === 'json' || value === 'text' ? ok({ ...flags, format: value }) : fail(`--format is json or text, got "${value}"`)


  return value === 'none' || value === 'issue' || value === 'warn' ? ok({ ...flags, failOn: value }) : fail(`--fail-on is none, issue or warn, got "${value}"`)
}

const applyValue = (flags: Flags, name: string, value: string): Result<Flags> => {
  if (name === 'format' || name === 'fail-on') return applyEnum(flags, name, value)

  if (name === 'scope') return ok({ ...flags, scope: [...flags.scope, value] })

  if (name === 'tsconfig' || name === 'typescript' || name === 'out') return ok({ ...flags, [name]: value })


  return fail(`unknown flag --${name}`)
}

const splitFlag = (arg: string) => {
  const body = arg.slice(2)
  const equals = body.indexOf('=')

  return equals === -1 ? { name: body, inline: null } : { name: body.slice(0, equals), inline: body.slice(equals + 1) }
}

type Read = Result<{ flags: Flags; next: number }>

const readValue = (flags: Flags, name: string, given: { value: string | undefined; next: number }): Read => {
  const { value, next } = given

  if (value === undefined || value === '' || value.startsWith('--')) return fail(`--${name} needs a value`)


  const applied = applyValue(flags, name, value)

  return applied.ok ? ok({ flags: applied.value, next }) : fail(applied.error)
}

const readFlag = (flags: Flags, args: string[], index: number): Read => {
  const { name, inline } = splitFlag(args[index] ?? '')
  const toggle = SWITCHES[name]

  if (toggle !== undefined && inline === null) return ok({ flags: { ...flags, ...toggle }, next: index + 1 })

  if (!VALUE_FLAGS.has(name)) return fail(`unknown flag --${name}`)


  return readValue(flags, name, inline === null ? { value: args[index + 1], next: index + 2 } : { value: inline, next: index + 1 })
}

const commandOf = (first: string | undefined): Command | null => {
  if (first === undefined || first === '--help' || first === '-h') return 'help'


  return COMMANDS.find((name) => name === first) ?? null
}

export const parseArgs = (args: string[]): Result<Parsed> => {
  const [first, ...rest] = args
  const command = commandOf(first)

  if (command === null) return fail(`unknown command "${first ?? ''}"`)


  let flags = defaultFlags()
  const positional: string[] = []

  for (let index = 0; index < rest.length; ) {
    const arg = rest[index] ?? ''

    if (!arg.startsWith('--')) {
      positional.push(arg)
      index += 1

      continue
    }

    const read = readFlag(flags, rest, index)

    if (!read.ok) return fail(read.error)

    flags = read.value.flags
    index = read.value.next
  }

  return ok({ command, positional, flags })
}

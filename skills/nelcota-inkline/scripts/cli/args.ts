// Command-line flags. Unknown or malformed flags stop the run: a typo must never skip a check silently.

import { fail, ok, type Result } from '../kit/result.ts'

export type Command = 'audit' | 'compare' | 'probe' | 'help'
export type FailOn = 'none' | 'miss' | 'warn'

export type Flags = {
  config: string | null
  viewport: string | null
  breakpoints: string[]
  scenarios: string[]
  cdp: string | null
  tab: string | null
  browser: string | null
  out: string
  shots: boolean
  overlay: boolean
  failOn: FailOn | null
  format: 'json' | 'text'
  scope: string | null
  ignore: string[]
  subpixel: number | null
  miss: number | null
  window: number | null
}

export type Parsed = { command: Command; positional: string[]; flags: Flags }

export const USAGE = `inkline: optical alignment audit for web interfaces

Usage:
  node scripts/inkline.ts audit [url|file] [options]
  node scripts/inkline.ts compare <before-dir> <after-dir> [--no-shots]
  node scripts/inkline.ts probe            print the DevTools snippet

Audit options:
  --config <file>        config file (default: .inklinerc.json when present)
  --viewport <WxH>       one viewport instead of the configured breakpoints
  --breakpoint <names>   only these breakpoints (comma separated)
  --scenario <names>     only these scenarios ("default" is the page as loaded)
  --cdp <http://host:port>  audit a tab of a running Chrome instead of launching one
  --tab <text>           with --cdp: the tab whose URL contains this text
  --browser <path>       Chromium executable to launch
  --out <dir>            report and screenshots (default: .inkline)
  --no-shots             skip the 2x screenshots
  --overlay              with --cdp: leave the overlay drawn in the tab
  --fail-on <none|miss|warn>  exit 1 when deviations reach this level
  --fail-on-miss         exit 1 when any miss is found (same as --fail-on miss)
  --strict               exit 1 when any miss or warn is found (same as --fail-on warn)
  --format <json|text>   stdout format (default: json; --json is a shortcut)
  --scope <selector>     audit only this part of the page
  --ignore <selector>    skip matching elements (repeatable)
  --subpixel <px> --miss <px> --window <px>   thresholds (0.75, 2, 6)

Exit codes: 0 pass, 1 deviations over the limit, 2 usage or config error, 3 browser or page error.`

const VALUE_FLAGS = ['config', 'viewport', 'breakpoint', 'scenario', 'cdp', 'tab', 'browser', 'out', 'format', 'scope', 'ignore', 'subpixel', 'miss', 'window', 'fail-on']
const COMMANDS: Command[] = ['audit', 'compare', 'probe', 'help']

const defaultFlags = (): Flags => ({
  config: null,
  viewport: null,
  breakpoints: [],
  scenarios: [],
  cdp: null,
  tab: null,
  browser: null,
  out: '.inkline',
  shots: true,
  overlay: false,
  failOn: null,
  format: 'json',
  scope: null,
  ignore: [],
  subpixel: null,
  miss: null,
  window: null,
})

const list = (value: string) => value.split(',').map((part) => part.trim()).filter((part) => part !== '')

// Number('') and Number(' ') are 0: a blank value must never become a threshold of zero.
const readNumber = (name: string, value: string): Result<number> => {
  const number = value.trim() === '' ? Number.NaN : Number(value)

  return Number.isFinite(number) && number >= 0 ? ok(number) : fail(`--${name} needs a number of pixels, got "${value}"`)
}

const NUMBER_FLAGS = new Set(['subpixel', 'miss', 'window'])

const applyNumber = (flags: Flags, name: string, value: string): Result<Flags> => {
  const number = readNumber(name, value)

  if (!number.ok) return fail(number.error)


  return ok({ ...flags, [name]: number.value })
}

const applyEnum = (flags: Flags, name: string, value: string): Result<Flags> => {
  if (name === 'format') return value === 'json' || value === 'text' ? ok({ ...flags, format: value }) : fail(`--format is json or text, got "${value}"`)


  return value === 'none' || value === 'miss' || value === 'warn' ? ok({ ...flags, failOn: value }) : fail(`--fail-on is none, miss or warn, got "${value}"`)
}

const applyValue = (flags: Flags, name: string, value: string): Result<Flags> => {
  if (NUMBER_FLAGS.has(name)) return applyNumber(flags, name, value)

  if (name === 'format' || name === 'fail-on') return applyEnum(flags, name, value)

  if (name === 'breakpoint') return ok({ ...flags, breakpoints: [...flags.breakpoints, ...list(value)] })

  if (name === 'scenario') return ok({ ...flags, scenarios: [...flags.scenarios, ...list(value)] })

  if (name === 'ignore') return ok({ ...flags, ignore: [...flags.ignore, value] })


  return ok({ ...flags, [name]: value })
}

const SWITCHES: Record<string, Partial<Flags>> = {
  'no-shots': { shots: false },
  overlay: { overlay: true },
  'fail-on-miss': { failOn: 'miss' },
  strict: { failOn: 'warn' },
  json: { format: 'json' },
}

const splitFlag = (arg: string) => {
  const body = arg.slice(2)
  const equals = body.indexOf('=')

  return equals === -1 ? { name: body, inline: null } : { name: body.slice(0, equals), inline: body.slice(equals + 1) }
}

const readValue = (flags: Flags, name: string, given: { value: string | undefined; next: number }): Result<{ flags: Flags; next: number }> => {
  if (given.value === undefined || given.value === '' || given.value.startsWith('--')) return fail(`--${name} needs a value`)


  const applied = applyValue(flags, name, given.value)

  return applied.ok ? ok({ flags: applied.value, next: given.next }) : fail(applied.error)
}

const readFlag = (flags: Flags, args: string[], index: number): Result<{ flags: Flags; next: number }> => {
  const { name, inline } = splitFlag(args[index] ?? '')
  const toggle = SWITCHES[name]

  if (toggle !== undefined && inline === null) return ok({ flags: { ...flags, ...toggle }, next: index + 1 })

  if (!VALUE_FLAGS.includes(name)) return fail(`unknown flag --${name}`)


  return readValue(flags, name, inline === null ? { value: args[index + 1], next: index + 2 } : { value: inline, next: index + 1 })
}

const commandOf = (first: string | undefined) => {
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

// Reads the command line of measure.ts. A mistyped flag stops the run: silently ignoring
// --togle would skip every toggle check and still print PASS.

import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

export type Options = {
  url: string
  toggle: string | null
  menu: string | null
  shortcut: string | null
  columns: string[]
  hasOwnColumns: boolean
  selectors: Record<string, string>
  viewport: { width: number; height: number }
  wait: number
  shots: string | null
  browser: string | null
  isRtl: boolean
  isMap: boolean
  shouldPersist: boolean
  hasMobile: boolean
}

export const USAGE = `Usage: node scripts/measure.ts <page> [options]   (or bun scripts/measure.ts)

<page>                 a URL (http://localhost:5173/inbox) or an HTML file
--toggle <selector>    the collapse button, or the button that closes the panel
--menu <selector>      the button that opens the drawer on a phone
--shortcut <keys>      the collapse shortcut, e.g. ControlOrMeta+B
--column <selector>    a column to watch while toggling; repeat it for a rail
                       and its panel (default: .sidebar, .rail and .panel, those found)
--set <key>=<selector> override one selector of measure.md (repeatable),
                       e.g. --set "icons=.nav-item > svg"; keys: the SELECTORS of measure.md
--selectors <file>     a JSON file with selector overrides
--rtl                  measure the page right-to-left (sets dir="rtl")
--map                  read a sidebar without tokens and suggest the knobs, nothing else
--no-persist           the app does not remember the collapsed state on purpose
--no-mobile            the app never runs on a phone
--viewport <w>x<h>     default 1280x800
--wait <ms>            extra wait after load, only for pages that keep changing (default 0)
--shots <folder>       save open.png and closed.png at 2x and, with --menu, the phone shots at 3x
--browser <path>       a Chrome or Chromium to use instead of Playwright's

Errors in the page's console fail the run too: a sidebar that throws is not done.
Exit code: 0 when everything passes, 1 when something fails, 2 when it could not run.`

const DEFAULT_COLUMNS = ['.sidebar', '.rail', '.panel']
const VALUE_FLAGS = new Set(['toggle', 'menu', 'shortcut', 'column', 'set', 'selectors', 'viewport', 'wait', 'shots', 'browser'])
const SWITCHES = new Set(['rtl', 'map', 'no-persist', 'no-mobile'])

type Flags = Map<string, string[]>
type Parsed = { options: Options; error: null } | { options: null; error: string }
export type Files = { isFile: (path: string) => boolean; absolute: (path: string) => string }

const fail = (error: string): Parsed => ({ options: null, error })

// A switch takes no value; any other flag takes the next argument, checked later.
const readFlags = (args: string[]) => {
  const flags: Flags = new Map()
  const positional: string[] = []

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index] ?? ''
    const name = arg.slice(2)

    if (!arg.startsWith('--')) {
      positional.push(arg)

      continue
    }

    const isSwitch = SWITCHES.has(name)
    flags.set(name, [...(flags.get(name) ?? []), isSwitch ? 'on' : (args[index + 1] ?? '')])
    index += isSwitch ? 0 : 1
  }

  return { flags, positional }
}

// The last value given for a flag, or null.
const flagValue = (flags: Flags, name: string) => flags.get(name)?.at(-1) ?? null

type Selectors = { selectors: Record<string, string>; error: null } | { selectors: null; error: string }

const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}

// Only string values are kept from the JSON file. A file that cannot be read stops the run.
export const readSelectorFile = (file: string | null, read: (path: string) => string = (path) => readFileSync(path, 'utf8')): Selectors => {
  if (file === null) return { selectors: {}, error: null }

  const text = (() => {
    try {
      return read(file)
    } catch {
      return null
    }
  })()

  if (text === null) return { selectors: null, error: `--selectors: cannot read ${file}` }

  const parsed = parseJson(text)

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return { selectors: null, error: `--selectors: ${file} is not a JSON object` }

  const pairs = Object.entries(parsed)
    .filter((entry): entry is [string, string] => typeof entry[1] === 'string')
    .map(([key, selector]) => [key, selector.trim()] as const)
  const empty = pairs.find(([, selector]) => selector === '')

  if (empty !== undefined) return { selectors: null, error: `--selectors: "${empty[0]}" in ${file} needs a selector` }

  return { selectors: Object.fromEntries(pairs), error: null }
}

// Every --set must be key=selector; a missing "=" would otherwise cut the key short.
const readPairs = (flags: Flags) => {
  const pairs = (flags.get('set') ?? []).map((pair) => {
    const at = pair.indexOf('=')

    return at <= 0 ? null : ([pair.slice(0, at).trim(), pair.slice(at + 1).trim()] as const)
  })

  if (pairs.includes(null)) return null

  return pairs.filter((pair) => pair !== null)
}

// An empty selector would make querySelectorAll('') throw in the page, far from the flag that caused it.
const findEmptyPair = (pairs: (readonly [string, string])[]) => pairs.find(([, selector]) => selector === '') ?? null

const readSelectors = (flags: Flags): Selectors => {
  const pairs = readPairs(flags)
  const file = readSelectorFile(flagValue(flags, 'selectors'))

  if (pairs === null) return { selectors: null, error: '--set takes <key>=<selector>, e.g. --set "icons=.nav-item > svg"' }

  const empty = findEmptyPair(pairs)

  if (empty !== null) return { selectors: null, error: `--set ${empty[0]}= needs a selector after "="` }

  if (file.selectors === null) return file

  // Columns named with --column are the ones measured too, unless the columns selector is set by hand.
  const own = flags.get('column') ?? []
  const columns = own.length > 0 ? { columns: own.join(', ') } : {}

  return { selectors: { ...columns, ...file.selectors, ...Object.fromEntries(pairs) }, error: null }
}

export const readViewport = (value: string | null) => {
  if (value === null) return { width: 1280, height: 800 }

  const match = /^(\d+)x(\d+)$/.exec(value)

  if (match === null) return null

  const size = { width: Number(match[1]), height: Number(match[2]) }

  // The browser treats a size of 0 as "no override": the run would measure some other width.
  if (size.width <= 0 || size.height <= 0) return null

  return size
}

// A file becomes a file:// URL; "localhost:5173" gets the http:// it was missing.
export const toUrl = (target: string, files: Files) => {
  if (files.isFile(target)) return pathToFileURL(files.absolute(target)).href

  if (/^[a-z][a-z\d+.-]*:\/\//i.test(target)) return target

  return `http://${target}`
}

// Every flag must be known, and every flag that is not a switch must carry a value.
const findFlagError = (flags: Flags) => {
  const unknown = [...flags.keys()].find((name) => !VALUE_FLAGS.has(name) && !SWITCHES.has(name))

  if (unknown !== undefined) return `unknown flag --${unknown}`

  const empty = [...flags.entries()].find(([name, values]) => VALUE_FLAGS.has(name) && values.some((value) => value === '' || value.startsWith('--')))

  if (empty !== undefined) return `--${empty[0]} needs a value`

  return null
}

const findPageError = (positional: string[]) => {
  if (positional.length === 0) return 'no page given'

  if (positional.length > 1) return `one page at a time, got: ${positional.join(' ')}`

  return null
}

export const readWait = (value: string | null) => {
  const wait = Number(value ?? 0)

  if (!Number.isFinite(wait) || wait < 0) return null

  return wait
}

const buildOptions = (flags: Flags, page: string, files: Files) => {
  const columns = flags.get('column') ?? []

  return {
    url: toUrl(page, files),
    toggle: flagValue(flags, 'toggle'),
    menu: flagValue(flags, 'menu'),
    shortcut: flagValue(flags, 'shortcut'),
    columns: columns.length > 0 ? columns : DEFAULT_COLUMNS,
    hasOwnColumns: columns.length > 0,
    shots: flagValue(flags, 'shots'),
    browser: flagValue(flags, 'browser'),
    isRtl: flags.has('rtl'),
    isMap: flags.has('map'),
    shouldPersist: !flags.has('no-persist'),
    hasMobile: !flags.has('no-mobile'),
  }
}

export const readOptions = (args: string[], files: Files): Parsed => {
  const { flags, positional } = readFlags(args)
  const inputError = findPageError(positional) ?? findFlagError(flags)

  if (inputError !== null) return fail(inputError)

  const viewport = readViewport(flagValue(flags, 'viewport'))
  const wait = readWait(flagValue(flags, 'wait'))

  if (viewport === null) return fail('--viewport takes <width>x<height>, e.g. 1280x800')

  if (wait === null) return fail('--wait takes milliseconds, e.g. 500')

  const { selectors, error } = readSelectors(flags)

  if (selectors === null) return fail(error)


  return { options: { ...buildOptions(flags, positional[0] ?? '', files), selectors, viewport, wait }, error: null }
}

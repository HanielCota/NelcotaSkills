// .chaosrc.json: the URL, routes, viewports, scenarios and selectors of a project, validated by hand (no dependency).

import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

import { isSeed, MAX_SEED, type FailOn } from './args.ts'
import type { Step } from './page.ts'
import { allFields, allOk, fail, isRecord, ok, type Result } from '../kit/result.ts'

export type Config = {
  url: string | null
  routes: string[]
  viewports: string[]
  scenarios: string[]
  ignore: string[]
  steps: Step[]
  overlays: string[]
  clicks: string[]
  seed: number | null
  failOn: FailOn | null
  dir: string
}

const CONFIG_FILE = '.chaosrc.json'

const KEYS = new Set(['$schema', 'url', 'routes', 'viewports', 'scenarios', 'ignore', 'steps', 'overlays', 'clicks', 'seed', 'failOn'])
const STEP_KEYS = new Set(['click', 'hover', 'focus', 'press', 'wait', 'waitFor'])

const STRING_STEPS: Record<string, (target: string) => Step> = {
  click: (target) => ({ click: target }),
  hover: (target) => ({ hover: target }),
  focus: (target) => ({ focus: target }),
  press: (target) => ({ press: target }),
  waitFor: (target) => ({ waitFor: target }),
}

const emptyConfig = (dir: string): Config => ({ url: null, routes: [], viewports: [], scenarios: [], ignore: [], steps: [], overlays: [], clicks: [], seed: null, failOn: null, dir })

const readStrings = (name: string, value: unknown): Result<string[]> => {
  if (value === undefined) return ok([])

  if (Array.isArray(value) && value.every((item) => typeof item === 'string')) return ok(value)


  return fail(`${name} must be a list of strings`)
}

const readViewports = (value: unknown): Result<string[]> => {
  if (value === undefined) return ok([])

  if (Array.isArray(value) && value.every((item) => typeof item === 'number' || typeof item === 'string')) return ok(value.map(String))


  return fail('viewports must be a list of widths or "WxH" sizes, such as [1280, 768, "375x812"]')
}

// A minute is far more than any screen needs to settle; past it a typo (an extra zero or three) would hang the run.
export const MAX_WAIT = 60_000

const isWait = (target: unknown): target is number => typeof target === 'number' && Number.isFinite(target) && target >= 0 && target <= MAX_WAIT

const readWait = (target: unknown): Result<Step> => (isWait(target) ? ok({ wait: target }) : fail(`"wait" takes milliseconds, from 0 to ${String(MAX_WAIT)}`))

const readStringStep = (key: string, target: unknown): Result<Step> => {
  const build = STRING_STEPS[key]

  if (typeof target !== 'string' || build === undefined) return fail(`"${key}" takes a selector or key name`)


  return ok(build(target))
}

const readStep = (value: unknown): Result<Step> => {
  if (!isRecord(value)) return fail('each step is an object such as { "click": "#menu" }')


  const entries = Object.entries(value)
  const [key, target] = entries[0] ?? ['', undefined]

  if (entries.length !== 1 || !STEP_KEYS.has(key)) return fail(`a step has exactly one of ${[...STEP_KEYS].join(', ')}`)

  return key === 'wait' ? readWait(target) : readStringStep(key, target)
}

const readSteps = (value: unknown): Result<Step[]> => {
  if (value === undefined) return ok([])

  if (!Array.isArray(value)) return fail('steps must be a list')


  return allOk(value.map(readStep))
}

const readFailOn = (value: unknown): Result<FailOn | null> => {
  if (value === undefined) return ok(null)

  if (value === 'none' || value === 'critical' || value === 'major' || value === 'warning') return ok(value)


  return fail('failOn is critical, major, warning or none')
}

const readSeed = (value: unknown): Result<number | null> => {
  if (value === undefined) return ok(null)


  return isSeed(value) ? ok(value) : fail(`seed must be a whole number from 0 to ${String(MAX_SEED)}`)
}

const readUrl = (value: unknown): Result<string | null> => {
  if (value === undefined) return ok(null)


  return typeof value === 'string' && value !== '' ? ok(value) : fail('url must be a URL or a file path')
}

export const parseConfig = (raw: unknown, dir: string): Result<Config> => {
  if (!isRecord(raw)) return fail('the config must be a JSON object')


  const unknown = Object.keys(raw).find((key) => !KEYS.has(key))

  if (unknown !== undefined) return fail(`unknown config key "${unknown}"`)


  const parts = {
    url: readUrl(raw['url']),
    routes: readStrings('routes', raw['routes']),
    viewports: readViewports(raw['viewports']),
    scenarios: readStrings('scenarios', raw['scenarios']),
    ignore: readStrings('ignore', raw['ignore']),
    steps: readSteps(raw['steps']),
    overlays: readStrings('overlays', raw['overlays']),
    clicks: readStrings('clicks', raw['clicks']),
    seed: readSeed(raw['seed']),
    failOn: readFailOn(raw['failOn']),
  }
  const values = allFields(parts)

  if (!values.ok) return fail(`${CONFIG_FILE}: ${values.error}`)


  return ok({ ...values.value, dir })
}

// An explicit --config must exist; the default file is optional.
export const loadConfig = (path: string | null, cwd: string): Result<Config> => {
  const file = resolve(cwd, path ?? CONFIG_FILE)

  if (!existsSync(file)) return path === null ? ok(emptyConfig(cwd)) : fail(`no config file at ${file}`)


  try {
    return parseConfig(JSON.parse(readFileSync(file, 'utf8')), dirname(file))
  } catch (error) {
    return fail(`${file}: ${error instanceof Error ? error.message : String(error)}`)
  }
}

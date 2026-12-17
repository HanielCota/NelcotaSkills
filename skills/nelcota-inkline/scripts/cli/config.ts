// .inklinerc.json: the URL, breakpoints, scenarios and thresholds of a project, validated by hand (no dependency).

import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import type { Step } from './page.ts'
import { allFields, allOk, fail, isRecord, ok, type Result } from './result.ts'

export type Breakpoint = { name: string; width: number; height: number }
export type Scenario = { name: string; steps: Step[]; colorScheme: 'light' | 'dark' | null; url: string | null }
export type Thresholds = { subpixel: number; miss: number; window: number }

export type Config = {
  url: string | null
  breakpoints: Breakpoint[]
  scenarios: Scenario[]
  scope: string | null
  ignore: string[]
  thresholds: Partial<Thresholds>
  failOn: 'none' | 'miss' | 'warn' | null
}

export const CONFIG_FILE = '.inklinerc.json'

// Phones get a phone-shaped viewport when only a width is given.
const DESKTOP_HEIGHT = 900
const PHONE_HEIGHT = 844
const PHONE_WIDTH = 600
const STEP_KEYS = ['click', 'hover', 'focus', 'press', 'wait', 'waitFor']

const STRING_STEPS: Record<string, (target: string) => Step> = {
  click: (target) => ({ click: target }),
  hover: (target) => ({ hover: target }),
  focus: (target) => ({ focus: target }),
  press: (target) => ({ press: target }),
  waitFor: (target) => ({ waitFor: target }),
}

// The browser takes whole pixels, and treats a size of 0 as "no override".
const isPixels = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value) && value > 0

export const parseSize = (value: string): { width: number; height: number } | null => {
  const match = /^(\d+)\s*[x×]\s*(\d+)$/.exec(value.trim())

  if (match === null) return null


  const size = { width: Number(match[1]), height: Number(match[2]) }

  return isPixels(size.width) && isPixels(size.height) ? size : null
}

const heightFor = (width: number) => (width < PHONE_WIDTH ? PHONE_HEIGHT : DESKTOP_HEIGHT)

const sizeOf = (value: unknown) => {
  if (isPixels(value)) return { width: value, height: heightFor(value) }

  if (typeof value === 'string') return parseSize(value)

  if (!isRecord(value)) return null


  const { width, height } = value

  return isPixels(width) && isPixels(height) ? { width, height } : null
}

const readBreakpoint = (name: string, value: unknown): Result<Breakpoint> => {
  const size = sizeOf(value)

  if (size !== null) return ok({ name, ...size })


  return fail(`breakpoints.${name} must be a width, "WxH" or { "width", "height" }, in whole pixels above 0`)
}

const readBreakpoints = (value: unknown): Result<Breakpoint[]> => {
  if (value === undefined) return ok([])

  if (!isRecord(value)) return fail('breakpoints must be an object such as { "desktop": 1440, "mobile": 390 }')


  return allOk(Object.entries(value).map(([name, size]) => readBreakpoint(name, size)))
}

// The one action key of a step, such as "click" in { "click": "#save" }.
const stepKeyOf = (value: unknown) => {
  const keys = isRecord(value) ? Object.keys(value) : []
  const [key] = keys

  return keys.length === 1 && key !== undefined && STEP_KEYS.includes(key) ? key : null
}

const readStringStep = (key: string, step: unknown, where: string): Result<Step> => {
  const build = STRING_STEPS[key]

  return typeof step === 'string' && step !== '' && build !== undefined ? ok(build(step)) : fail(`${where}.${key} must be a non-empty string`)
}

const readStep = (value: unknown, where: string): Result<Step> => {
  const key = stepKeyOf(value)

  if (!isRecord(value) || key === null) return fail(`${where} must be one of { click | hover | focus | press | waitFor: "<selector or key>" } or { wait: <ms> }`)


  const step = value[key]

  if (key === 'wait') return typeof step === 'number' && Number.isFinite(step) && step >= 0 ? ok({ wait: step }) : fail(`${where}.wait must be milliseconds`)


  return readStringStep(key, step, where)
}

const readSteps = (value: unknown, where: string): Result<Step[]> => {
  if (value === undefined) return ok([])

  if (!Array.isArray(value)) return fail(`${where}.steps must be a list`)


  return allOk(value.map((step: unknown, index) => readStep(step, `${where}.steps[${String(index)}]`)))
}

const readScheme = (value: unknown, where: string): Result<Scenario['colorScheme']> => {
  if (value === undefined || value === null) return ok(null)


  return value === 'light' || value === 'dark' ? ok(value) : fail(`${where}.colorScheme is "light" or "dark"`)
}

const readScenario = (value: unknown, index: number): Result<Scenario> => {
  const where = `scenarios[${String(index)}]`

  if (!isRecord(value) || typeof value['name'] !== 'string' || value['name'] === '') return fail(`${where} needs a "name"`)


  const read = allFields({ steps: readSteps(value['steps'], where), colorScheme: readScheme(value['colorScheme'], where) })

  if (!read.ok) return fail(read.error)


  const url = typeof value['url'] === 'string' ? value['url'] : null

  return ok({ name: value['name'], ...read.value, url })
}

const readThresholds = (value: unknown): Result<Partial<Thresholds>> => {
  if (value === undefined) return ok({})

  if (!isRecord(value)) return fail('thresholds must be an object')


  const entries = Object.entries(value)
  const bad = entries.find(([name, number]) => !['subpixel', 'miss', 'window'].includes(name) || typeof number !== 'number' || !Number.isFinite(number) || number < 0)

  return bad === undefined ? ok(Object.fromEntries(entries) as Partial<Thresholds>) : fail(`thresholds.${bad[0]} must be subpixel, miss or window with a number of pixels`)
}

const readList = (value: unknown, name: string): Result<string[]> => {
  if (value === undefined) return ok([])


  return Array.isArray(value) && value.every((item) => typeof item === 'string') ? ok(value) : fail(`${name} must be a list of selectors`)
}

const readScenarios = (value: unknown): Result<Scenario[]> => {
  if (value === undefined) return ok([])

  if (!Array.isArray(value)) return fail('scenarios must be a list')


  return allOk(value.map((scenario: unknown, index) => readScenario(scenario, index)))
}

const readFailOn = (value: unknown): Result<Config['failOn']> => {
  if (value === undefined) return ok(null)


  return value === 'none' || value === 'miss' || value === 'warn' ? ok(value) : fail('failOn is "none", "miss" or "warn"')
}

export const validateConfig = (raw: unknown): Result<Config> => {
  if (!isRecord(raw)) return fail('the config must be a JSON object')


  const read = allFields({
    breakpoints: readBreakpoints(raw['breakpoints']),
    scenarios: readScenarios(raw['scenarios']),
    thresholds: readThresholds(raw['thresholds']),
    ignore: readList(raw['ignore'], 'ignore'),
    failOn: readFailOn(raw['failOn']),
  })

  if (!read.ok) return fail(read.error)


  const url = typeof raw['url'] === 'string' ? raw['url'] : null
  const scope = typeof raw['scope'] === 'string' ? raw['scope'] : null

  return ok({ url, scope, ...read.value })
}

// An explicit --config must exist; the default file is optional.
export const loadConfig = (path: string | null, cwd: string): Result<Config | null> => {
  const file = resolve(cwd, path ?? CONFIG_FILE)

  if (!existsSync(file)) return path === null ? ok(null) : fail(`config not found: ${file}`)


  try {
    const raw: unknown = JSON.parse(readFileSync(file, 'utf8'))

    const config = validateConfig(raw)

    return config.ok ? config : fail(`${file}: ${config.error}`)
  } catch (error) {
    return fail(`${file} is not valid JSON: ${error instanceof Error ? error.message : String(error)}`)
  }
}

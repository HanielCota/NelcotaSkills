// Merges flags, config and defaults into one plan: what to open, at which sizes, in which states.

import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

import { PROBE_DEFAULTS } from '../probe/probe.ts'
import type { ProbeOptions } from '../probe/types.ts'
import type { FailOn, Flags } from './args.ts'
import { parseSize, type Breakpoint, type Config, type Scenario } from './config.ts'
import { allFields, fail, ok, type Result } from '../kit/result.ts'

export type Plan = {
  target: string | null
  label: string
  breakpoints: Breakpoint[]
  scenarios: Scenario[]
  probe: Omit<ProbeOptions, 'overlay'>
  failOn: FailOn
  cdp: string | null
  tab: string | null
  browser: string | null
  out: string
  shots: boolean
  overlay: boolean
  format: 'json' | 'text'
}

const DEFAULT_BREAKPOINT: Breakpoint = { name: 'desktop', width: 1440, height: 900 }
const DEFAULT_SCENARIO: Scenario = { name: 'default', steps: [], colorScheme: null, url: null }
const URL_SCHEME = /^(?:https?|file|about|data):/

export const toUrl = (input: string, cwd: string): Result<string> => {
  if (URL_SCHEME.test(input) && URL.canParse(input)) return ok(input)


  const file = resolve(cwd, input)

  return existsSync(file) ? ok(pathToFileURL(file).href) : fail(`not a URL nor an existing file: ${input}`)
}

const pickBreakpoints = (flags: Flags, config: Config | null): Result<Breakpoint[]> => {
  if (flags.viewport !== null) {
    const size = parseSize(flags.viewport)

    return size === null ? fail(`--viewport is WxH in whole pixels above 0, got "${flags.viewport}"`) : ok([{ name: `${String(size.width)}x${String(size.height)}`, ...size }])
  }

  const all = config === null || config.breakpoints.length === 0 ? [DEFAULT_BREAKPOINT] : config.breakpoints

  if (flags.breakpoints.length === 0) return ok(all)


  const unknown = flags.breakpoints.find((name) => !all.some((breakpoint) => breakpoint.name === name))

  return unknown === undefined ? ok(all.filter((breakpoint) => flags.breakpoints.includes(breakpoint.name))) : fail(`unknown breakpoint "${unknown}"`)
}

const pickScenarios = (flags: Flags, config: Config | null): Result<Scenario[]> => {
  const all = [DEFAULT_SCENARIO, ...(config?.scenarios ?? [])]

  if (flags.scenarios.length === 0) return ok(all)


  const unknown = flags.scenarios.find((name) => !all.some((scenario) => scenario.name === name))

  return unknown === undefined ? ok(all.filter((scenario) => flags.scenarios.includes(scenario.name))) : fail(`unknown scenario "${unknown}"`)
}

const pickTarget = (positional: string[], config: Config | null, flags: Flags, cwd: string): Result<{ target: string | null; label: string }> => {
  const input = positional[0] ?? config?.url ?? null

  if (input === null) return flags.cdp === null ? fail('give a URL or file, a "url" in .inklinerc.json, or --cdp to audit an open tab') : ok({ target: null, label: 'current tab' })


  const url = toUrl(input, cwd)

  return url.ok ? ok({ target: url.value, label: input }) : fail(url.error)
}

type Threshold = 'subpixel' | 'miss' | 'window'

const thresholdOf = (name: Threshold, flags: Flags, config: Config | null) => flags[name] ?? config?.thresholds[name] ?? PROBE_DEFAULTS[name]

// Values within subpixel share a line, so a window at or under it compares nothing and every check passes;
// a miss under subpixel could never be reached.
const pickProbe = (flags: Flags, config: Config | null): Result<Omit<ProbeOptions, 'overlay'>> => {
  const subpixel = thresholdOf('subpixel', flags, config)
  const miss = thresholdOf('miss', flags, config)
  const window = thresholdOf('window', flags, config)

  if (window <= subpixel) return fail(`window (${String(window)}px) must be larger than subpixel (${String(subpixel)}px)`)

  if (miss < subpixel) return fail(`miss (${String(miss)}px) must be at least subpixel (${String(subpixel)}px)`)


  return ok({ scope: flags.scope ?? config?.scope ?? PROBE_DEFAULTS.scope, ignore: [...(config?.ignore ?? []), ...flags.ignore], subpixel, miss, window })
}

// Flags that only mean something together: alone they would be ignored, or fail later as a browser error.
const conflictOf = (flags: Flags) => {
  if (flags.tab !== null && flags.cdp === null) return '--tab picks a tab of a running Chrome: pass --cdp <http://host:port> with it'

  if (flags.viewport !== null && flags.breakpoints.length > 0) return '--viewport replaces the breakpoints: pass --viewport or --breakpoint, not both'


  return null
}

export const resolvePlan = (positional: string[], flags: Flags, config: Config | null, cwd: string): Result<Plan> => {
  const conflict = conflictOf(flags)

  if (conflict !== null) return fail(conflict)


  const read = allFields({
    target: pickTarget(positional, config, flags, cwd),
    breakpoints: pickBreakpoints(flags, config),
    scenarios: pickScenarios(flags, config),
    probe: pickProbe(flags, config),
  })

  if (!read.ok) return fail(read.error)


  const { target, breakpoints, scenarios, probe } = read.value

  return ok({
    ...target,
    breakpoints,
    scenarios,
    probe,
    failOn: flags.failOn ?? config?.failOn ?? 'none',
    cdp: flags.cdp,
    tab: flags.tab,
    browser: flags.browser,
    out: resolve(cwd, flags.out),
    shots: flags.shots,
    overlay: flags.overlay,
    format: flags.format,
  })
}

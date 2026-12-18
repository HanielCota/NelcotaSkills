// Turns the command line into a plan: the page, the viewports, where the report goes.

import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { allOk, fail, ok, type Result } from '../kit/result.ts'
import type { FailOn, Flags } from './args.ts'

// mobile: emulated as a phone (touch, mobile viewport rules), where iOS zoom and the on-screen keyboard matter.
export type Viewport = { name: string; width: number; height: number; mobile: boolean }

// A page is a URL, or a file on disk served over local HTTP: autofill and request checks need a real origin.
export type Target = { url: string | null; local: string | null }

export type Plan = {
  target: Target
  label: string
  viewports: Viewport[]
  cdp: string | null
  tab: string | null
  browser: string | null
  out: string
  shots: boolean
  submit: boolean
  failOn: FailOn | null
  format: 'json' | 'text'
  scope: string
}

export const DEFAULT_VIEWPORTS: Viewport[] = [
  { name: 'desktop', width: 1280, height: 800, mobile: false },
  { name: 'phone', width: 390, height: 844, mobile: true },
]

const MIN_SIDE = 200
const MAX_SIDE = 4000
// Below this width a viewport is treated as a phone.
const PHONE_WIDTH = 768

export const parseViewport = (text: string): Result<Viewport> => {
  const match = /^(\d+)x(\d+)$/.exec(text.trim())
  const width = Number(match?.[1])
  const height = Number(match?.[2])

  if (match === null || width < MIN_SIDE || height < MIN_SIDE || width > MAX_SIDE || height > MAX_SIDE) return fail(`--viewport is WxH between ${String(MIN_SIDE)} and ${String(MAX_SIDE)}, got "${text}"`)


  return ok({ name: `${String(width)}x${String(height)}`, width, height, mobile: width < PHONE_WIDTH })
}

const localPathOf = (given: string, cwd: string) => {
  if (given.startsWith('file:')) return URL.canParse(given) ? fileURLToPath(given) : null


  const path = resolve(cwd, given)

  return existsSync(path) ? path : null
}

// A path on disk (or a file:// URL) is served locally; anything else must already be a web URL.
export const targetOf = (given: string, cwd: string): Result<Target> => {
  const local = localPathOf(given, cwd)

  if (local !== null && existsSync(local)) return ok({ url: null, local })

  if (URL.canParse(given) && /^https?:/.test(given)) return ok({ url: given, local: null })


  return fail(`"${given}" is neither a file nor a web URL`)
}

const resolveTarget = (positional: string[], flags: Flags, cwd: string): Result<Target> => {
  const [given] = positional

  if (positional.length > 1) return fail('audit takes one page')

  if (flags.tab !== null && flags.cdp === null) return fail('--tab names a tab of a running Chrome: use it with --cdp')

  if (given !== undefined) return targetOf(given, cwd)

  if (flags.cdp !== null) return ok({ url: null, local: null })


  return fail('audit needs a URL or a file, or --cdp to audit a tab already open')
}

export const resolvePlan = (positional: string[], flags: Flags, cwd: string): Result<Plan> => {
  const target = resolveTarget(positional, flags, cwd)

  if (!target.ok) return fail(target.error)


  const viewports = flags.viewports.length === 0 ? ok(DEFAULT_VIEWPORTS) : allOk(flags.viewports.map(parseViewport))

  if (!viewports.ok) return fail(viewports.error)


  const { viewports: _given, ...rest } = flags

  return ok({ ...rest, target: target.value, label: positional[0] ?? flags.tab ?? flags.cdp ?? '', viewports: viewports.value, out: resolve(cwd, flags.out) })
}

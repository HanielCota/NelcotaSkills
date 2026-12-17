// Runs the audit: every route × viewport, the baseline first, then each scenario; the probe measures in the page,
// causes are traced to CSS, and runs with findings get an annotated 2x screenshot.

import { mkdirSync } from 'node:fs'
import { isAbsolute, join, relative } from 'node:path'

import type { ProbeOptions, ProbeResult, RawGroup, Snapshot } from '../probe/types.ts'
import { prepare, reopenPopup } from './actions.ts'
import type { NetCounts } from './network.ts'
import { sleep, TOUCH_WIDTH } from './page.ts'
import { recordOf, viewportName, type Plan, type Viewport } from './plan.ts'
import { buildReport, createRegistry } from './merge.ts'
import type { Report, RunResult } from './report.ts'
import { fail, firstLine, isRecord, ok, type Result } from './result.ts'
import { enrichCauses } from './rules.ts'
import { runtimeGroups } from './runtime.ts'
import { scenarioOf, type NetMode, type Scenario } from './scenarios.ts'
import { openSession, type Session } from './session.ts'

// Relative to where the command ran when inside it, absolute otherwise: a path the agent can open either way.
const displayPath = (file: string) => {
  const inside = relative(process.cwd(), file)

  return (inside.startsWith('..') || isAbsolute(inside) ? file : inside).split('\\').join('/')
}

// Screenshots stop at a few screens: a long feed would make an image nobody reads.
const MAX_SHOT_SCREENS = 4

type Context = { route: string; viewport: Viewport; scenario: Scenario; baseline: Snapshot | null; url: string; name: string; place: string }

type Registry = ReturnType<typeof createRegistry>

const isProbeResult = (value: unknown): value is ProbeResult => isRecord(value) && value['v'] === 1 && Array.isArray(value['groups'])

const isSnapshot = (value: unknown): value is Snapshot => isRecord(value) && Array.isArray(value['texts']) && Array.isArray(value['collections'])

// A scenario that found nothing to break is skipped, never counted as a pass.
const NO_DATA = 'the page made no data requests'

const NEEDS: Partial<Record<NetMode, [keyof NetCounts, string]>> = {
  empty: ['rewritten', 'no JSON data in the responses to rewrite'],
  'empty-fields': ['rewritten', 'no JSON data in the responses to rewrite'],
  slow: ['data', NO_DATA],
  error: ['data', NO_DATA],
  offline: ['data', NO_DATA],
  media: ['failed', 'the page loaded no images'],
}

const FAILING: ReadonlySet<NetMode> = new Set(['error', 'offline', 'media'])

const skipReason = (scenario: Scenario, counts: NetCounts): string | null => {
  const need = NEEDS[scenario.net]

  return need !== undefined && counts[need[0]] === 0 ? need[1] : null
}

const measure = async (session: Session, plan: Plan, context: Context) => {
  const options: ProbeOptions = { checks: context.scenario.checks, ignore: plan.ignore, touch: context.viewport.width < TOUCH_WIDTH, baseline: context.baseline }
  const result = await session.page.evaluate(`globalThis.__chaos.measure(${JSON.stringify(options)})`)

  if (!isProbeResult(result)) throw new Error('the probe returned no result')


  await enrichCauses(session.cdp, result.groups, session.sheets)

  return result.groups
}

const shoot = async (session: Session, plan: Plan, context: Context, labels: Record<string, string>) => {
  const file = join(plan.out, `${context.name.replace(/[^\w@.-]+/g, '-')}.png`)

  await session.page.evaluate(`globalThis.__chaos.draw(${JSON.stringify(labels)}, ${JSON.stringify(`nelcota-chaos · ${context.name}`)})`)
  await session.page.screenshot(file, MAX_SHOT_SCREENS * context.viewport.height)
  await session.page.evaluate('globalThis.__chaos.clear()')

  return displayPath(file)
}

const load = async (session: Session, plan: Plan, context: Context) => {
  await session.page.setViewport(context.viewport.width, context.viewport.height)
  session.network.setMode(context.scenario.net)
  session.runtime.reset()
  await session.page.navigate(context.url)

  for (const step of plan.steps) await session.page.act(step)

  if (plan.steps.length > 0) await session.page.idle()

  if (context.scenario.wait > 0) await sleep(context.scenario.wait)

  await session.ensureProbe()
}

const result = (context: Context, fields: Partial<RunResult>): RunResult => ({
  name: context.name,
  vp: `${String(context.viewport.width)}x${String(context.viewport.height)}`,
  scenario: context.scenario.name,
  place: context.place,
  groups: [],
  shot: null,
  error: null,
  skipped: null,
  snapshot: null,
  ...fields,
})

const lacksBaseline = (context: Context) => context.baseline === null && (context.scenario.checks.includes('empty') || context.scenario.checks.includes('error'))

// The baseline keeps what the page shows with real data: the empty and error runs are compared with it.
const snapshotOf = async (session: Session, plan: Plan, context: Context) => {
  if (context.scenario.name !== 'baseline') return null


  const snapshot = await session.page.evaluate(`globalThis.__chaos.snapshot(${JSON.stringify(plan.ignore)})`)

  return isSnapshot(snapshot) ? snapshot : null
}

const shootRun = async (session: Session, plan: Plan, context: Context, marks: { labels: Record<string, string>; reopen: number | null }) => {
  if (marks.reopen !== null) await reopenPopup(session, marks.reopen)

  return shoot(session, plan, context, marks.labels)
}

const runOne = async (session: Session, plan: Plan, context: Context, registry: Registry): Promise<RunResult> => {
  if (lacksBaseline(context)) return result(context, { skipped: 'the baseline run failed, so there is nothing to compare with' })

  await load(session, plan, context)

  const prepared = await prepare(session, plan, context.scenario, context.url)
  const skipped = prepared.skipped ?? skipReason(context.scenario, session.network.counts())

  if (skipped !== null) return result(context, { skipped })


  const snapshot = await snapshotOf(session, plan, context)
  const groups: RawGroup[] = [...(await measure(session, plan, context)), ...prepared.extra, ...runtimeGroups(session.runtime.entries(), FAILING.has(context.scenario.net))]
  const labels = registry.assign(groups)
  const shot = plan.shots && (groups.length > 0 || plan.shotRuns.includes(context.name)) ? await shootRun(session, plan, context, { labels, reopen: prepared.reopen }) : null

  return result(context, { groups, shot, snapshot })
}

const routeUrl = (base: string, route: string) => (route === '' ? base : new URL(route, base).href)

const runName = (scenario: string, viewport: Viewport, route: string, isMultiRoute: boolean) => `${scenario}@${viewportName(viewport)}${isMultiRoute ? ` ${route}` : ''}`

const progress = (run: RunResult) => {
  const state = run.error ?? run.skipped ?? `${String(run.groups.length)} group${run.groups.length === 1 ? '' : 's'}`

  process.stderr.write(`chaos: ${run.name}: ${state}\n`)
}

const runPlace = async (session: Session, plan: Plan, place: { route: string; viewport: Viewport }, registry: Registry) => {
  const results: RunResult[] = []
  let baseline: Snapshot | null = null

  for (const name of plan.scenarios) {
    const scenario = scenarioOf(name)
    const context: Context = { ...place, scenario, baseline, url: routeUrl(session.target, place.route), name: runName(name, place.viewport, place.route, plan.routes.length > 1), place: `${place.route}@${viewportName(place.viewport)}` }
    const run = await runOne(session, plan, context, registry).catch((error: unknown) => result(context, { error: firstLine(error) }))

    baseline ??= run.snapshot
    results.push(run)
    progress(run)
  }

  return results
}

export const runAudit = async (plan: Plan): Promise<Result<Report>> => {
  mkdirSync(plan.out, { recursive: true })

  const session = await openSession(plan).catch((error: unknown) => fail<Session>(firstLine(error)))

  if (!session.ok) return fail(session.error)


  const registry = createRegistry()
  const results: RunResult[] = []

  try {
    for (const route of plan.routes) {
      for (const viewport of plan.viewports) results.push(...(await runPlace(session.value, plan, { route, viewport }, registry)))
    }
  } finally {
    await session.value.close()
  }

  return ok(buildReport(results, registry.ids, recordOf(plan, plan.target ?? session.value.target), plan.local === null ? session.value.target : displayPath(plan.local)))
}

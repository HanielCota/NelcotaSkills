// The CLI without a browser: flags, config, the scenario plan and its execution order, the network patterns of each
// mode, merging runs into groups, exit codes, bounded concurrency and the in-page snippet.

import { expect, test } from 'bun:test'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Script } from 'node:vm'

import type { RawGroup } from '../probe/types.ts'
import { parseArgs } from './args.ts'
import { compareReports, exitCodeOfComparison, readReport } from './compare.ts'
import { parseConfig } from './config.ts'
import { buildReport, createRegistry } from './merge.ts'
import { patternsFor } from './network.ts'
import { parseViewport, resolvePlan, viewportName } from './plan.ts'
import { exitCodeOf, isReport, toText, type Report, type RunResult } from './report.ts'
import { forEachLimited } from './rules.ts'
import { runtimeGroups } from './runtime.ts'
import { executionOrder, expandScenarios, SCENARIOS } from './scenarios.ts'
import { buildSnippet } from './snippet.ts'

const flagsOf = (...args: string[]) => {
  const parsed = parseArgs(['audit', ...args])

  if (!parsed.ok) throw new Error(parsed.error)


  return parsed.value
}

const parsesFlags = () => {
  const { positional, flags } = flagsOf('http://localhost:3000', '--viewports', '1280,375', '--strict', '--seed=7', '--ignore', '.chart', '--no-shots')

  expect(positional).toEqual(['http://localhost:3000'])
  expect(flags).toMatchObject({ viewports: ['1280', '375'], failOn: 'major', seed: 7, ignore: ['.chart'], shots: false })
  expect(parseArgs(['audit', '--fail-on', 'everything']).ok).toBe(false)
  expect(parseArgs(['audit', '--viewports']).ok).toBe(false)
  expect(parseArgs(['audit', '--nope']).ok).toBe(false)
  expect(parseArgs(['launch']).ok).toBe(false)
}

const seedIsDigitsOnly = () => {
  expect(flagsOf('--seed=0').flags.seed).toBe(0)
  expect(parseArgs(['audit', '--seed=']).ok).toBe(false)
  expect(parseArgs(['audit', '--seed', ' ']).ok).toBe(false)
  expect(parseArgs(['audit', '--seed=1e3']).ok).toBe(false)
  expect(parseArgs(['audit', '--seed=-1']).ok).toBe(false)
  expect(parseArgs(['audit', '--seed=99999999999999999999']).ok).toBe(false)
}

const validatesConfig = () => {
  const config = parseConfig({ $schema: './x.json', url: 'http://localhost:5173', viewports: [1280, '375x812'], clicks: ['#save'], steps: [{ click: '#menu' }, { wait: 300 }] }, '/app')

  expect(config.ok && config.value).toMatchObject({ viewports: ['1280', '375x812'], clicks: ['#save'], steps: [{ click: '#menu' }, { wait: 300 }], dir: '/app' })
  expect(parseConfig({ viewport: [1280] }, '/app').ok).toBe(false)
  expect(parseConfig({ steps: [{ click: '#a', wait: 2 }] }, '/app').ok).toBe(false)
  expect(parseConfig({ steps: [{ wait: '2s' }] }, '/app').ok).toBe(false)
}

const plansScenarios = () => {
  expect(expandScenarios([], false)).toEqual({ ok: true, value: ['baseline', 'strings', 'i18n', 'media', 'density', 'empty', 'empty-fields', 'slow', 'error', 'offline', 'zoom', 'overlays'] })
  expect(expandScenarios(['network'], true)).toEqual({ ok: true, value: ['baseline', 'empty', 'empty-fields', 'slow', 'error', 'offline', 'double-click'] })
  expect(expandScenarios(['zoom'], false)).toEqual({ ok: true, value: ['baseline', 'zoom'] })
  expect(expandScenarios(['chaos-monkey'], false).ok).toBe(false)
}

const plansViewports = () => {
  expect(parseViewport('375')).toEqual({ ok: true, value: { width: 375, height: 740 } })
  expect(parseViewport('1280x720')).toEqual({ ok: true, value: { width: 1280, height: 720 } })
  expect(parseViewport('wide').ok).toBe(false)
  expect(parseViewport('4096x4096').ok).toBe(true)
  expect(parseViewport('1280x0').ok).toBe(false)
  expect(parseViewport('1280x150').ok).toBe(false)
  expect(parseViewport('1280x5000').ok).toBe(false)
  expect(parseViewport('5000').ok).toBe(false)
  expect(viewportName({ width: 1280, height: 800 })).toBe('1280')
  expect(viewportName({ width: 1280, height: 720 })).toBe('1280x720')
}

const flagsWinOverConfigAndPreviousReport = () => {
  const config = parseConfig({ url: 'http://localhost:5173', viewports: [768], seed: 3 }, process.cwd())

  if (!config.ok) throw new Error(config.error)

  const previous = { plan: { target: 'http://old', routes: ['/a'], viewports: ['320'], scenarios: ['zoom'], seed: 9, ignore: ['.ad'] }, shotRuns: ['zoom@320'] }
  const plan = resolvePlan([], flagsOf('--viewports', '1024').flags, config.value, previous)

  expect(plan.ok && plan.value).toMatchObject({ target: 'http://localhost:5173', viewports: [{ width: 1024, height: 800 }], seed: 3, routes: ['/a'], scenarios: ['baseline', 'zoom'], ignore: ['.ad'], shotRuns: ['zoom@320'] })
  expect(resolvePlan([], flagsOf().flags, { ...config.value, url: null }, null).ok).toBe(false)
}

const group = (key: string, sev: RawGroup['sev']): RawGroup => ({ key, kinds: ['page-overflow'], sev, n: 1, els: ['main'], cause: { kind: 'fixed-width', el: 'main', sig: 'main', fix: 'max-width: 100%' } })

const run = (name: string, scenario: string, groups: RawGroup[]): RunResult => ({ name, vp: '375x740', scenario, place: '@375', groups, shot: null, error: null, skipped: null, snapshot: null })

const reportOf = (runs: RunResult[]): Report => {
  const registry = createRegistry()

  for (const item of runs) registry.assign(item.groups)

  return buildReport(runs, registry.ids, { target: 'x', routes: [''], viewports: ['375'], scenarios: [], seed: 1, ignore: [] }, 'x')
}

const mergesRunsByCause = () => {
  const report = reportOf([run('baseline@375', 'baseline', [group('a', 'warning')]), run('strings@375', 'strings', [group('a', 'warning'), group('b', 'critical')]), run('zoom@375', 'zoom', [group('b', 'major')])])

  expect(report.sum).toMatchObject({ critical: 1, major: 0, warning: 1, groups: 2, runs: 3 })
  expect(report.groups.map((item) => [item.id, item.sev, item.runs, item.new ?? false])).toEqual([
    ['G2', 'critical', ['strings@375', 'zoom@375'], true],
    ['G1', 'warning', ['baseline@375', 'strings@375'], false],
  ])
  expect(toText(report)).toContain('G2 critical page-overflow · new under chaos')
}

const failedBaselineMarksNothingNew = () => {
  const strings = run('strings@375', 'strings', [group('b', 'major')])
  const errored = reportOf([{ ...run('baseline@375', 'baseline', []), error: 'net::ERR_CONNECTION_REFUSED' }, strings])
  const skipped = reportOf([{ ...run('baseline@375', 'baseline', []), skipped: 'the page made no data requests' }, strings])
  const missing = reportOf([strings])

  expect(errored.groups[0]?.new).toBeUndefined()
  expect(skipped.groups[0]?.new).toBeUndefined()
  expect(missing.groups[0]?.new).toBeUndefined()
}

const exitCodesFollowFailOn = () => {
  const report = reportOf([run('baseline@375', 'baseline', [group('a', 'major')])])
  const broken = reportOf([{ ...run('baseline@375', 'baseline', []), error: 'net::ERR_CONNECTION_REFUSED' }])

  expect(exitCodeOf(report, 'none')).toBe(0)
  expect(exitCodeOf(report, 'critical')).toBe(0)
  expect(exitCodeOf(report, 'major')).toBe(1)
  expect(exitCodeOf(report, 'warning')).toBe(1)
  expect(exitCodeOf(broken, 'none')).toBe(3)
}

const compareFlagsRegressions = () => {
  const before = reportOf([run('baseline@375', 'baseline', [group('a', 'major')])])
  const fixed = reportOf([run('baseline@375', 'baseline', [])])
  const regressed = reportOf([run('baseline@375', 'baseline', [group('c', 'major'), group('d', 'warning')])])

  expect(exitCodeOfComparison(compareReports(before, fixed))).toBe(0)
  expect(compareReports(before, fixed).fixed).toBe(1)
  expect(compareReports(before, regressed).added.map((item) => item.key)).toEqual(['c'])
  expect(exitCodeOfComparison(compareReports(before, regressed))).toBe(1)
}

const reportJsonIsValidated = () => {
  const report = reportOf([run('baseline@375', 'baseline', [group('a', 'major')])])
  const [firstRun] = report.runs
  const dir = mkdtempSync(join(tmpdir(), 'chaos-report-'))

  expect(isReport(report)).toBe(true)
  expect(isReport({ ...report, sum: { critical: 0 } })).toBe(false)
  expect(isReport({ ...report, runs: [{ ...firstRun, sum: null }] })).toBe(false)
  expect(isReport({ ...report, groups: [{ id: 'G1' }] })).toBe(false)
  expect(isReport({ ...report, plan: { ...report.plan, viewports: '375' } })).toBe(false)

  writeFileSync(join(dir, 'report.json'), '{"v":1,"tool":"nelcota-')
  expect(readReport(dir).ok).toBe(false)

  writeFileSync(join(dir, 'report.json'), JSON.stringify(report))
  expect(readReport(dir).ok).toBe(true)
}

const runtimeErrorsGroupAcrossRuns = () => {
  const entries = [
    { kind: 'runtime-error' as const, sev: 'critical' as const, cause: 'uncaught-error' as const, text: 'TypeError: cannot read id of undefined at row 12' },
    { kind: 'runtime-error' as const, sev: 'critical' as const, cause: 'uncaught-error' as const, text: 'TypeError: cannot read id of undefined at row 31' },
    { kind: 'console-error' as const, sev: 'warning' as const, cause: 'logged-error' as const, text: 'GET /api 500' },
  ]

  expect(runtimeGroups(entries, false).map((item) => [item.sev, item.n])).toEqual([['critical', 2], ['warning', 1]])
  expect(runtimeGroups(entries, true)).toHaveLength(1)
}

// The baseline loads the page, the undoable content scenarios reuse it, then the ones that leave it changed or
// need their own load, each group in catalog order.
const runsReusablePagesFirst = () => {
  expect(executionOrder(SCENARIOS.map((item) => item.name))).toEqual(['baseline', 'strings', 'i18n', 'density', 'zoom', 'overlays', 'double-click', 'media', 'empty', 'empty-fields', 'slow', 'error', 'offline'])
  expect(executionOrder(['baseline', 'media', 'zoom'])).toEqual(['baseline', 'zoom', 'media'])
}

const stagesOf = (mode: Parameters<typeof patternsFor>[0], allowWrites: boolean) =>
  patternsFor(mode, allowWrites).map((item) => `${item.requestStage} ${item.resourceType}`)

const pausesOnlyWhatTheModeNeeds = () => {
  const guarded = stagesOf('none', false)

  expect(guarded).toContain('Request Fetch')
  expect(guarded).toContain('Request Document')
  expect(guarded).not.toContain('Request Image')
  expect(guarded.some((stage) => stage.startsWith('Response'))).toBe(false)
  expect(stagesOf('none', true)).toEqual([])
  expect(stagesOf('media', true)).toEqual(['Request Image'])
  expect(stagesOf('empty', true)).toEqual(['Response XHR', 'Response Fetch'])
  expect(stagesOf('offline', true)).toEqual(['Request XHR', 'Request Fetch'])
}

const runsAtMostLimitAtATime = async () => {
  const done: number[] = []
  let running = 0
  let peak = 0

  await forEachLimited([1, 2, 3, 4, 5, 6, 7], 3, async (item) => {
    running += 1
    peak = Math.max(peak, running)
    await new Promise((resolve) => setTimeout(resolve, 5))
    done.push(item)
    running -= 1
  })

  expect(peak).toBe(3)
  expect(done.toSorted((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7])
}

const snippetCompiles = () => {
  const snippet = buildSnippet()

  // One scope for every in-page file: a name declared twice would throw here, before any page sees it.
  expect(() => new Script(snippet)).not.toThrow()
  expect(snippet).toContain('globalThis.__chaosProbe = runProbe')
}

test('flags parse into the plan, bad flags fail', parsesFlags)

test('--seed takes digits only: empty, blank or exponent values fail', seedIsDigitsOnly)

test('the config is validated key by key', validatesConfig)

test('groups expand to scenarios with the baseline first; double-click needs clicks', plansScenarios)

test('viewports are widths or WxH sizes', plansViewports)

test('flags win over the config, which wins over the report repeated with --against', flagsWinOverConfigAndPreviousReport)

test('runs merge into one group per root cause, with the worst severity', mergesRunsByCause)

test('without a measured baseline nothing is marked new under chaos', failedBaselineMarksNothingNew)

test('exit code 1 at --fail-on or worse, 3 when a run fails', exitCodesFollowFailOn)

test('compare fails on new critical or major groups, not on new warnings', compareFlagsRegressions)

test('a corrupt or partial report.json is refused, not parsed into a crash', reportJsonIsValidated)

test('runtime errors group by message with numbers stripped', runtimeErrorsGroupAcrossRuns)

test('the in-page snippet compiles as one script', snippetCompiles)

test('the baseline runs first, then the scenarios that can reuse its page', runsReusablePagesFirst)

test('each network mode pauses only the requests it changes, plus the write guard', pausesOnlyWhatTheModeNeeds)

test('tasks run at most limit at a time, every one of them', runsAtMostLimitAtATime)

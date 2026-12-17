// Merging runs into groups, exit codes, report validation, comparisons and runtime error grouping.

import { expect, test } from 'bun:test'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import {
  compareReports,
  exitCodeOfComparison,
  readReport,
} from '../../../../skills/nelcota-chaos/scripts/cli/compare.ts'
import {
  buildReport,
  createRegistry,
} from '../../../../skills/nelcota-chaos/scripts/cli/merge.ts'
import {
  exitCodeOf,
  isReport,
  toText,
  type Report,
  type RunResult,
} from '../../../../skills/nelcota-chaos/scripts/cli/report.ts'
import { runtimeGroups } from '../../../../skills/nelcota-chaos/scripts/cli/runtime.ts'
import type { RawGroup } from '../../../../skills/nelcota-chaos/scripts/probe/types.ts'

const group = (key: string, sev: RawGroup['sev']): RawGroup => ({
  key,
  kinds: ['page-overflow'],
  sev,
  n: 1,
  els: ['main'],
  cause: { kind: 'fixed-width', el: 'main', sig: 'main', fix: 'max-width: 100%' },
})

const run = (
  name: string,
  scenario: string,
  groups: RawGroup[],
  capped = false,
): RunResult => ({
  name,
  vp: '375x740',
  scenario,
  place: '@375',
  groups,
  shot: null,
  capped,
  error: null,
  skipped: null,
  snapshot: null,
})

const reportOf = (runs: RunResult[]): Report => {
  const registry = createRegistry()

  for (const item of runs) registry.assign(item.groups)

  return buildReport(
    runs,
    registry.ids,
    { target: 'x', routes: [''], viewports: ['375'], scenarios: [], seed: 1, ignore: [] },
    'x',
  )
}

const mergesRunsByCause = () => {
  const report = reportOf([
    run('baseline@375', 'baseline', [group('a', 'warning')]),
    run('strings@375', 'strings', [group('a', 'warning'), group('b', 'critical')]),
    run('zoom@375', 'zoom', [group('b', 'major')]),
  ])

  expect(report.sum).toMatchObject({ critical: 1, major: 0, warning: 1, groups: 2, runs: 3 })
  expect(
    report.groups.map((item) => [item.id, item.sev, item.runs, item.new ?? false]),
  ).toEqual([
    ['G2', 'critical', ['strings@375', 'zoom@375'], true],
    ['G1', 'warning', ['baseline@375', 'strings@375'], false],
  ])
  expect(toText(report)).toContain('G2 critical page-overflow · new under chaos')
}

const failedBaselineMarksNothingNew = () => {
  const strings = run('strings@375', 'strings', [group('b', 'major')])
  const errored = reportOf([
    { ...run('baseline@375', 'baseline', []), error: 'net::ERR_CONNECTION_REFUSED' },
    strings,
  ])
  const skipped = reportOf([
    { ...run('baseline@375', 'baseline', []), skipped: 'the page made no data requests' },
    strings,
  ])
  const missing = reportOf([strings])

  expect(errored.groups[0]?.new).toBeUndefined()
  expect(skipped.groups[0]?.new).toBeUndefined()
  expect(missing.groups[0]?.new).toBeUndefined()
}

const exitCodesFollowFailOn = () => {
  const report = reportOf([run('baseline@375', 'baseline', [group('a', 'major')])])
  const broken = reportOf([
    { ...run('baseline@375', 'baseline', []), error: 'net::ERR_CONNECTION_REFUSED' },
  ])

  expect(exitCodeOf(report, 'none')).toBe(0)
  expect(exitCodeOf(report, 'critical')).toBe(0)
  expect(exitCodeOf(report, 'major')).toBe(1)
  expect(exitCodeOf(report, 'warning')).toBe(1)
  expect(exitCodeOf(broken, 'none')).toBe(3)
}

const compareFlagsRegressions = () => {
  const before = reportOf([run('baseline@375', 'baseline', [group('a', 'major')])])
  const fixed = reportOf([run('baseline@375', 'baseline', [])])
  const regressed = reportOf([
    run('baseline@375', 'baseline', [group('c', 'major'), group('d', 'warning')]),
  ])

  expect(exitCodeOfComparison(compareReports(before, fixed))).toBe(0)
  expect(compareReports(before, fixed).fixed).toBe(1)
  expect(compareReports(before, regressed).added.map((item) => item.key)).toEqual(['c'])
  expect(exitCodeOfComparison(compareReports(before, regressed))).toBe(1)
}

const reportJsonIsValidated = () => {
  const report = reportOf([run('baseline@375', 'baseline', [group('a', 'major')])])
  const [firstRun] = report.runs
  const dir = mkdtempSync(join(tmpdir(), 'chaos-report-'))

  try {
    expect(isReport(report)).toBe(true)
    expect(isReport({ ...report, sum: { critical: 0 } })).toBe(false)
    expect(isReport({ ...report, runs: [{ ...firstRun, sum: null }] })).toBe(false)
    expect(isReport({ ...report, groups: [{ id: 'G1' }] })).toBe(false)
    expect(isReport({ ...report, plan: { ...report.plan, viewports: '375' } })).toBe(false)

    writeFileSync(join(dir, 'report.json'), '{"v":1,"tool":"nelcota-')
    expect(readReport(dir).ok).toBe(false)

    writeFileSync(join(dir, 'report.json'), JSON.stringify(report))
    expect(readReport(dir).ok).toBe(true)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

const cappedRunShowsInReportAndText = () => {
  const report = reportOf([run('baseline@375', 'baseline', [], true)])

  expect(report.runs[0]?.capped).toBe(true)
  expect(toText(report)).toContain(
    'baseline@375: critical 0 · major 0 · warning 0 (capped at 8000 elements)',
  )
}

const runtimeErrorsGroupAcrossRuns = () => {
  const entries = [
    {
      kind: 'runtime-error' as const,
      sev: 'critical' as const,
      cause: 'uncaught-error' as const,
      text: 'TypeError: cannot read id of undefined at row 12',
    },
    {
      kind: 'runtime-error' as const,
      sev: 'critical' as const,
      cause: 'uncaught-error' as const,
      text: 'TypeError: cannot read id of undefined at row 31',
    },
    {
      kind: 'console-error' as const,
      sev: 'warning' as const,
      cause: 'logged-error' as const,
      text: 'GET /api 500',
    },
  ]

  expect(runtimeGroups(entries, false).map((item) => [item.sev, item.n])).toEqual([
    ['critical', 2],
    ['warning', 1],
  ])
  expect(runtimeGroups(entries, true)).toHaveLength(1)
}

test('runs merge into one group per root cause, with the worst severity', mergesRunsByCause)

test(
  'without a measured baseline nothing is marked new under chaos',
  failedBaselineMarksNothingNew,
)

test('exit code 1 at --fail-on or worse, 3 when a run fails', exitCodesFollowFailOn)

test(
  'compare fails on new critical or major groups, not on new warnings',
  compareFlagsRegressions,
)

test(
  'a corrupt or partial report.json is refused, not parsed into a crash',
  reportJsonIsValidated,
)

test(
  'a capped run propagates capped: true to report.json and text output',
  cappedRunShowsInReportAndText,
)

test('runtime errors group by message with numbers stripped', runtimeErrorsGroupAcrossRuns)

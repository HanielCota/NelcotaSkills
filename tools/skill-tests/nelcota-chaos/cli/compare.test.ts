// Comparing two reports: a group that got worse is a regression, and a run that was skipped or failed this time
// says nothing about the groups it had.

import { expect, test } from 'bun:test'

import {
  compareReports,
  comparisonText,
  exitCodeOfComparison,
} from '#skills/nelcota-chaos/scripts/cli/compare.ts'
import { buildReport, createRegistry } from '#skills/nelcota-chaos/scripts/cli/merge.ts'
import type { Report, RunResult } from '#skills/nelcota-chaos/scripts/cli/report.ts'
import type { RawGroup } from '#skills/nelcota-chaos/scripts/probe/types.ts'

const group = (key: string, sev: RawGroup['sev']): RawGroup => ({
  key,
  kinds: ['collision'],
  sev,
  n: 1,
  els: ['div'],
  cause: { kind: 'overlap', el: 'div', sig: 'div', fix: 'let the container grow' },
})

const run = (
  name: string,
  scenario: string,
  groups: RawGroup[],
  extra: Partial<RunResult> = {},
): RunResult => ({
  name,
  vp: '1280x800',
  scenario,
  place: '@1280',
  groups,
  shot: null,
  capped: false,
  error: null,
  skipped: null,
  snapshot: null,
  ...extra,
})

const reportOf = (runs: RunResult[]): Report => {
  const registry = createRegistry()

  for (const item of runs) registry.assign(item.groups)

  return buildReport(
    runs,
    registry.ids,
    { target: 'x', routes: [''], viewports: ['1280'], scenarios: [], seed: 1, ignore: [] },
    'x',
  )
}

const worseSeverityIsARegression = () => {
  const before = reportOf([
    run('strings@1280', 'strings', [group('a', 'warning'), group('b', 'major')]),
  ])
  const after = reportOf([
    run('strings@1280', 'strings', [group('a', 'critical'), group('b', 'major')]),
  ])
  const comparison = compareReports(before, after)

  expect(comparison.added.map((item) => [item.key, item.sev, item.was])).toEqual([
    ['a', 'critical', 'warning'],
  ])
  expect(comparisonText(comparison)).toContain('REGRESSION G1 critical (was warning)')
  expect(exitCodeOfComparison(comparison)).toBe(1)
  expect(compareReports(after, before).added).toEqual([])
}

const skippedRunIsNotAFix = () => {
  const before = reportOf([
    run('baseline@1280', 'baseline', []),
    run('empty@1280', 'empty', [group('e', 'major')]),
  ])
  const after = reportOf([
    run('baseline@1280', 'baseline', []),
    run('empty@1280', 'empty', [], { skipped: 'no JSON data in the responses to rewrite' }),
  ])
  const comparison = compareReports(before, after)
  const text = comparisonText(comparison)

  expect(comparison.fixed).toBe(0)
  expect(comparison.unchecked).toBe(1)
  expect(comparison.runs.find((diff) => diff.run === 'empty@1280')?.skipped).toBe(
    'no JSON data in the responses to rewrite',
  )
  expect(text).toContain('0 groups fixed · 1 group not checked again')
  expect(text).toContain(
    'empty@1280: skipped (no JSON data in the responses to rewrite), not compared',
  )
}

const measuredRunStillCountsFixes = () => {
  const before = reportOf([run('empty@1280', 'empty', [group('e', 'major')])])
  const after = reportOf([run('empty@1280', 'empty', [])])
  const comparison = compareReports(before, after)

  expect([comparison.fixed, comparison.unchecked]).toEqual([1, 0])
  expect(comparisonText(comparison)).not.toContain('not checked again')
}

test('a group that got worse (warning to critical) is a regression', worseSeverityIsARegression)

test(
  'a run skipped in the re-audit is listed as skipped, and its groups are not counted as fixed',
  skippedRunIsNotAFix,
)

test('a group gone from a run that was measured again is fixed', measuredRunStillCountsFixes)

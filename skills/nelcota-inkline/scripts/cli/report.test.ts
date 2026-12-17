import { expect, test } from 'bun:test'

import type { Cluster, Summary } from '../probe/types.ts'
import { diffReports, diffText, hasFailedRun, hasRegression } from './compare.ts'
import { buildReport, exitCodeOf, failedRun, fromJson, toJson, type RunReport } from './report.ts'
import { splitValues, tokenOf } from './rules.ts'

const summary = (miss: number, warn: number): Summary => ({ miss, warn, optical: 0, ok: 10, ambiguous: 0, clusters: miss + warn })

const cluster = (sev: Cluster['sev'], prop: string): Cluster => ({
  id: 'C1',
  sev,
  axes: ['label-x'],
  delta: 2,
  n: 1,
  of: 6,
  region: 'aside',
  els: ['span'],
  cause: { el: 'div.footer', sig: 'div.footer', prop, is: '2px', peers: '0px' },
  fix: 'container',
  src: null,
  hint: null,
  key: 4,
})

const run = (miss: number, warn: number, clusters: Cluster[] = []): RunReport => ({ run: 'desktop', vp: '1440x900', scale: { base: 4, src: 'tokens' }, sum: summary(miss, warn), clusters })

test('the exit code follows the chosen failure level', () => {
  const report = buildReport('page', [run(0, 2)])

  expect(exitCodeOf(report, 'none')).toBe(0)
  expect(exitCodeOf(report, 'miss')).toBe(0)
  expect(exitCodeOf(report, 'warn')).toBe(1)
  expect(exitCodeOf(buildReport('page', [run(1, 0)]), 'miss')).toBe(1)
})

test('a run that could not be audited fails with 3, whatever the level', () => {
  expect(exitCodeOf(buildReport('page', [failedRun('desktop', '1440x900', 'net::ERR_CONNECTION_REFUSED')]), 'none')).toBe(3)
})

test('the JSON for the agent drops internal keys and empty fields', () => {
  const json = toJson(buildReport('page', [run(1, 0, [cluster('miss', 'padding-left')])]))

  expect(json).not.toContain('"key"')
  expect(json).not.toContain('null')
  expect(json).not.toContain('\n')
})

test('a report read back from disk can be compared even when a cluster has no cause', () => {
  const uncaused: Cluster = { ...cluster('miss', 'padding-left'), cause: null }
  const saved = fromJson(toJson(buildReport('page', [run(1, 0, [uncaused])])))
  const after = fromJson(toJson(buildReport('page', [run(1, 0, [uncaused])])))

  expect(saved?.runs[0]?.clusters[0]?.cause).toBeNull()

  if (saved === null || after === null) return


  expect(diffReports(saved, after)[0]?.added).toHaveLength(0)
  expect(fromJson('{"tool":"other"}')).toBeNull()
})

test('compare reports fixed counts and flags a new miss as a regression', () => {
  const before = buildReport('page', [run(2, 0, [cluster('miss', 'padding-left')])])
  const fixed = buildReport('page', [run(0, 0)])
  const traded = buildReport('page', [run(1, 0, [cluster('miss', 'margin-left')])])

  expect(hasRegression(diffReports(before, fixed))).toBe(false)
  expect(diffReports(before, traded)[0]?.added).toHaveLength(1)
  expect(hasRegression(diffReports(before, traded))).toBe(true)
})

test('the token behind a side comes from its slot in the shorthand', () => {
  const padding = { name: 'padding', value: '10px var(--space-4) 10px var(--space-3)' }

  expect(tokenOf(padding, 'padding-left')).toBe('--space-3')
  expect(tokenOf(padding, 'padding-right')).toBe('--space-4')
  expect(tokenOf({ name: 'padding', value: 'var(--space-2) var(--space-3)' }, 'padding-left')).toBe('--space-3')
  expect(tokenOf({ name: 'gap', value: 'var(--space-2)' }, 'column-gap')).toBe('--space-2')
  expect(tokenOf({ name: 'border-left', value: '3px solid var(--accent)' }, 'border-left-width')).toBeNull()
})

test('column-gap reads the second value of gap, and mixed shorthands give no width token', () => {
  expect(tokenOf({ name: 'gap', value: 'var(--space-4) var(--space-2)' }, 'column-gap')).toBe('--space-2')
  expect(tokenOf({ name: 'border-inline-start', value: '3px solid var(--accent)' }, 'border-left-width')).toBeNull()
  expect(tokenOf({ name: 'padding-inline-start', value: 'var(--space-3)' }, 'padding-left')).toBe('--space-3')
})

test('values split on spaces but keep functions whole', () => {
  expect(splitValues('calc(var(--spacing) * 3)  8px')).toEqual(['calc(var(--spacing) * 3)', '8px'])
  expect(splitValues('10px var(--space-4)')).toEqual(['10px', 'var(--space-4)'])
})

test('padding-inline sets left then right', () => {
  const inline = { name: 'padding-inline', value: 'var(--space-2) var(--space-3)' }

  expect(tokenOf(inline, 'padding-left')).toBe('--space-2')
  expect(tokenOf(inline, 'padding-right')).toBe('--space-3')
  expect(tokenOf({ name: 'padding-inline', value: 'var(--space-2)' }, 'padding-right')).toBe('--space-2')
})

test('a run that failed after the fix is an error, never a drop to zero', () => {
  const before = buildReport('page', [run(2, 0, [cluster('miss', 'padding-left')])])
  const broken = buildReport('page', [failedRun('desktop', '1440x900', 'answered HTTP 500')])
  const partial = buildReport('page', [])

  expect(hasFailedRun(diffReports(before, broken))).toBe(true)
  expect(diffText(diffReports(before, broken))).toBe('desktop: error: after: answered HTTP 500')
  expect(diffText(diffReports(before, partial))).toBe('desktop: error: not in the after report')
})

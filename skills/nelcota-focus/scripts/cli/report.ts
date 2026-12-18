// The two outputs: compact JSON for the agent (few tokens, worst first) and short text for people.

import { isRecord } from '../kit/result.ts'
import type { FailOn } from './args.ts'
import { summarize, type Finding, type Summary } from './findings.ts'

export type RunReport = { run: string; vp: string; stops: number; ending: string; sum: Summary; findings: Finding[]; shot?: string; error?: string }

export type Total = { issue: number; warn: number; errors: number }

export type Report = { v: 1; tool: 'nelcota-focus'; target: string; total: Total; runs: RunReport[] }

export const isReport = (value: unknown): value is Report => isRecord(value) && value['tool'] === 'nelcota-focus' && Array.isArray(value['runs'])

export const toRunReport = (run: string, vp: string, walk: { stops: number; ending: string }, findings: Finding[]): RunReport => ({
  run,
  vp,
  stops: walk.stops,
  ending: walk.ending,
  sum: summarize(findings),
  findings,
})

export const failedRun = (run: string, vp: string, error: string): RunReport => ({ run, vp, stops: 0, ending: 'error', sum: { issue: 0, warn: 0 }, findings: [], error })

export const buildReport = (target: string, runs: RunReport[]): Report => ({
  v: 1,
  tool: 'nelcota-focus',
  target,
  total: {
    issue: runs.reduce((sum, run) => sum + run.sum.issue, 0),
    warn: runs.reduce((sum, run) => sum + run.sum.warn, 0),
    errors: runs.filter((run) => run.error !== undefined).length,
  },
  runs,
})

const dropEmpty = (_key: string, value: unknown) => (value === null ? undefined : value)

export const toJson = (report: Report) => JSON.stringify(report, dropEmpty)

const findingLines = (finding: Finding) => {
  const head = `  ${finding.id} ${finding.sev.padEnd(5)} ${finding.rule.padEnd(17)} ${String(finding.n)} el  WCAG ${finding.wcag}`
  const els = `     ${finding.els.join(', ')}${finding.n > finding.els.length ? ', …' : ''}`
  const cause = finding.cause === null ? [] : [`     cause: ${finding.cause}`]

  return [head, els, ...cause, `     fix: ${finding.fix}`]
}

const runLines = (run: RunReport) => {
  const label = run.run === run.vp ? run.run : `${run.run} ${run.vp}`

  if (run.error !== undefined) return [`${label}: error, ${run.error}`]


  const head = `${label}: ${String(run.sum.issue)} issue · ${String(run.sum.warn)} warn · ${String(run.stops)} tab stops (${run.ending})`
  const shot = run.shot === undefined ? [] : [`  shot: ${run.shot}`]

  return [head, ...run.findings.flatMap(findingLines), ...shot]
}

export const toText = (report: Report) => [`nelcota-focus · ${report.target}`, ...report.runs.flatMap(runLines)].join('\n')

export const exitCodeOf = (report: Report, failOn: FailOn | null) => {
  if (report.total.errors > 0) return 3

  if (failOn === 'issue' && report.total.issue > 0) return 1

  if (failOn === 'warn' && report.total.issue + report.total.warn > 0) return 1


  return 0
}

// Before and after: how many issues, warnings and type errors went, and any finding the fix created.

import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { fail, ok, type Result } from '../kit/result.ts'
import { isReport, type Finding, type Report } from './report.ts'

export type Diff = { before: Report; after: Report; added: Finding[] }

export const readReport = (dir: string): Result<Report> => {
  try {
    const parsed: unknown = JSON.parse(readFileSync(join(dir, 'report.json'), 'utf8'))

    return isReport(parsed) ? ok(parsed) : fail(`${dir}/report.json is not a nelcota-types report`)
  } catch {
    return fail(`cannot read ${dir}/report.json`)
  }
}

// A fix edits lines, so a finding that stays may quote different code. Findings are counted per rule and file:
// only a rule and file with more findings than before has new ones, and those are the ones whose code is new.
const pairOf = (finding: Finding) => `${finding.rule}|${finding.file}`

export const diffReports = (before: Report, after: Report): Diff => {
  const counts = new Map<string, number>()

  for (const finding of before.findings) counts.set(pairOf(finding), (counts.get(pairOf(finding)) ?? 0) + 1)


  const known = new Set(before.findings.map((finding) => `${pairOf(finding)}|${finding.code}`))
  const grown = new Set([...new Set(after.findings.map(pairOf))].filter((pair) => after.findings.filter((finding) => pairOf(finding) === pair).length > (counts.get(pair) ?? 0)))
  const added = after.findings.filter((finding) => grown.has(pairOf(finding)) && !known.has(`${pairOf(finding)}|${finding.code}`))

  return { before, after, added }
}

export const hasRegression = (diff: Diff) => diff.added.length > 0 || diff.after.errors > diff.before.errors

export const diffText = (diff: Diff) => {
  const { before, after } = diff
  const head = `issue ${String(before.sum.issue)} → ${String(after.sum.issue)} · warn ${String(before.sum.warn)} → ${String(after.sum.warn)} · type errors ${String(before.errors)} → ${String(after.errors)}`
  const added = diff.added.map((finding) => `  new ${finding.level} ${finding.rule}: ${finding.file}:${String(finding.line)} ${finding.code}`)
  const errors = after.errors > before.errors ? ['  the fix added type errors: run the project tsc and fix them first'] : []

  return [head, ...added, ...errors].join('\n')
}

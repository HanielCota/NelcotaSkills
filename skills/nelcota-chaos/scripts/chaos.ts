// nelcota-chaos: a frontend chaos audit. It stresses content, network, viewport and accessibility in a real
// Chromium, measures what breaks from geometry and computed styles, and groups it by root cause.
// Usage: node scripts/chaos.ts audit <url|file> [options]   (or: bun scripts/chaos.ts ...)
// Needs only a Chromium (Playwright's, Chrome, Edge) or a running Chrome with --remote-debugging-port.

import { writeFileSync } from 'node:fs'
import { join } from 'node:path'

import { parseArgs, USAGE, type Parsed } from './cli/args.ts'
import { compareReports, comparisonText, exitCodeOfComparison, readReport } from './cli/compare.ts'
import { composeShots } from './cli/composite.ts'
import { loadConfig } from './cli/config.ts'
import { resolvePlan, type Previous } from './cli/plan.ts'
import { exitCodeOf, toJson, toText, type Report } from './cli/report.ts'
import { firstLine, ok, type Result } from './kit/result.ts'
import { runAudit } from './cli/run.ts'
import { buildSnippet } from './cli/snippet.ts'

const USAGE_ERROR = 2
const RUNTIME_ERROR = 3

type Outcome = { code: number; error: string | null; text?: string }

const previousOf = (dir: string | null): Result<Previous | null> => {
  if (dir === null) return ok(null)


  const report = readReport(dir)

  if (!report.ok) return report


  return ok({ plan: report.value.plan, shotRuns: report.value.runs.flatMap((run) => (run.shot === undefined ? [] : [run.run])), dir })
}

const compareWith = async (beforeDir: string, after: Report, afterDir: string, shots: { browser: string | null; enabled: boolean }): Promise<Outcome> => {
  const before = readReport(beforeDir)

  if (!before.ok) return { code: USAGE_ERROR, error: before.error }


  const comparison = compareReports(before.value, after)
  const files = shots.enabled ? await composeShots(comparison.runs, { before: beforeDir, after: afterDir }, shots.browser) : []

  return { code: exitCodeOfComparison(comparison), error: null, text: [comparisonText(comparison), ...files.map((file) => `shot: ${file}`)].join('\n') }
}

const formatAudit = async (report: Report, plan: { against: string | null; out: string; format: 'json' | 'text'; failOn: Parsed['flags']['failOn'] | 'none'; browser: string | null; shots: boolean }): Promise<Outcome> => {
  writeFileSync(join(plan.out, 'report.json'), toJson(report))

  const summary = plan.format === 'text' ? toText(report) : toJson(report)
  const code = exitCodeOf(report, plan.failOn ?? 'none')

  if (plan.against === null) return { code, error: null, text: summary }


  const compared = await compareWith(plan.against, report, plan.out, { browser: plan.browser, enabled: plan.shots })

  if (compared.error !== null) return { code: Math.max(code, compared.code), error: compared.error, text: summary }


  return { code: Math.max(code, compared.code), error: null, text: `${summary}\n\n${compared.text ?? ''}` }
}

const audit = async (parsed: Parsed): Promise<Outcome> => {
  const config = loadConfig(parsed.flags.config, process.cwd())
  const previous = previousOf(parsed.flags.against)

  if (!config.ok) return { code: USAGE_ERROR, error: config.error }

  if (!previous.ok) return { code: USAGE_ERROR, error: previous.error }


  const plan = resolvePlan(parsed.positional, parsed.flags, config.value, previous.value)

  if (!plan.ok) return { code: USAGE_ERROR, error: plan.error }


  const report = await runAudit(plan.value)

  if (!report.ok) return { code: RUNTIME_ERROR, error: report.error }


  return formatAudit(report.value, plan.value)
}

const compare = async (parsed: Parsed): Promise<Outcome> => {
  const [beforeDir, afterDir] = parsed.positional

  if (beforeDir === undefined || afterDir === undefined) return { code: USAGE_ERROR, error: 'compare needs <before-dir> <after-dir>' }


  const after = readReport(afterDir)

  if (!after.ok) return { code: USAGE_ERROR, error: after.error }


  return compareWith(beforeDir, after.value, afterDir, { browser: parsed.flags.browser, enabled: parsed.flags.shots })
}

const main = async (args: readonly string[]): Promise<Outcome> => {
  const parsed = parseArgs(args)

  if (!parsed.ok) return { code: USAGE_ERROR, error: `${parsed.error}\n\n${USAGE}` }

  if (parsed.value.command === 'help') return { code: 0, error: null, text: USAGE }

  if (parsed.value.command === 'probe') return { code: 0, error: null, text: buildSnippet() }

  if (parsed.value.command === 'compare') return compare(parsed.value)


  return audit(parsed.value)
}

const outcome = await main(process.argv.slice(2)).catch((error: unknown): Outcome => ({ code: RUNTIME_ERROR, error: firstLine(error) }))

if (outcome.text !== undefined) console.log(outcome.text)

if (outcome.error !== null) console.error(`nelcota-chaos: ${outcome.error}`)

process.exitCode = outcome.code

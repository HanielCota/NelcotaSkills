// nelcota-types: finds where a TypeScript project's types claim what nothing checks, with the project's own checker.
// Usage: node scripts/types.ts audit [project folder|tsconfig] [options]   (or: bun scripts/types.ts ...)
// Needs only the project's own TypeScript (5.0 or later), found the way its tsc is.

import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import { parseArgs, USAGE, type Parsed } from './cli/args.ts'
import { diffReports, diffText, hasRegression, readReport } from './cli/compare.ts'
import { flagsText, runFlags } from './cli/flags.ts'
import { resolvePlan, type Plan } from './cli/plan.ts'
import { exitCodeOf, toJson, toText } from './cli/report.ts'
import { runAudit } from './cli/run.ts'
import { firstLine } from './kit/result.ts'

const USAGE_ERROR = 2
const RUNTIME_ERROR = 3

type Outcome = { code: number; error: string | null; text?: string }

const save = (plan: Plan, name: string, value: unknown) => {
  mkdirSync(plan.out, { recursive: true })
  writeFileSync(join(plan.out, name), toJson(value))
}

const audit = async (plan: Plan): Promise<Outcome> => {
  const report = await runAudit(plan)

  if (!report.ok) return { code: RUNTIME_ERROR, error: report.error }


  save(plan, 'report.json', report.value)

  return { code: exitCodeOf(report.value, plan.failOn), error: null, text: plan.format === 'text' ? toText(report.value) : toJson(report.value) }
}

const flags = async (plan: Plan): Promise<Outcome> => {
  const report = await runFlags(plan)

  if (!report.ok) return { code: RUNTIME_ERROR, error: report.error }


  save(plan, 'flags.json', report.value)

  return { code: 0, error: null, text: plan.format === 'text' ? flagsText(report.value) : toJson(report.value) }
}

const compare = (parsed: Parsed): Outcome => {
  const [beforeDir, afterDir] = parsed.positional

  if (beforeDir === undefined || afterDir === undefined) return { code: USAGE_ERROR, error: 'compare needs <before-dir> <after-dir>' }


  const before = readReport(beforeDir)
  const after = readReport(afterDir)

  if (!before.ok) return { code: USAGE_ERROR, error: before.error }

  if (!after.ok) return { code: USAGE_ERROR, error: after.error }


  const diff = diffReports(before.value, after.value)

  return { code: hasRegression(diff) ? 1 : 0, error: null, text: diffText(diff) }
}

const main = async (args: string[]): Promise<Outcome> => {
  const parsed = parseArgs(args)

  if (!parsed.ok) return { code: USAGE_ERROR, error: `${parsed.error}\n\n${USAGE}` }

  if (parsed.value.command === 'help') return { code: 0, error: null, text: USAGE }

  if (parsed.value.command === 'compare') return compare(parsed.value)


  const plan = resolvePlan(parsed.value.positional, parsed.value.flags, process.cwd())

  if (!plan.ok) return { code: USAGE_ERROR, error: plan.error }


  return parsed.value.command === 'flags' ? flags(plan.value) : audit(plan.value)
}

const outcome = await main(process.argv.slice(2)).catch((error: unknown): Outcome => ({ code: RUNTIME_ERROR, error: firstLine(error) }))

if (outcome.text !== undefined) console.log(outcome.text)

if (outcome.error !== null) console.error(`nelcota-types: ${outcome.error}`)

process.exitCode = outcome.code

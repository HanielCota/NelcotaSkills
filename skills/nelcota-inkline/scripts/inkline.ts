// inkline: an optical alignment audit for web interfaces.
// Usage: node scripts/inkline.ts audit <url|file> [options]   (or: bun scripts/inkline.ts ...)
// Needs only a Chromium (Playwright's, Chrome, Edge) or a running Chrome with --remote-debugging-port.

import { writeFileSync } from 'node:fs'
import { join } from 'node:path'

import { parseArgs, USAGE, type Parsed } from './cli/args.ts'
import { composeShots, diffReports, diffText, hasFailedRun, hasRegression, readReport, type Diff } from './cli/compare.ts'
import { loadConfig } from './cli/config.ts'
import { resolvePlan } from './cli/plan.ts'
import { exitCodeOf, toJson, toText } from './cli/report.ts'
import { firstLine } from './kit/result.ts'
import { runAudit } from './cli/run.ts'
import { buildSnippet } from './cli/snippet.ts'

const USAGE_ERROR = 2
const RUNTIME_ERROR = 3

const audit = async (parsed: Parsed) => {
  const cwd = process.cwd()
  const config = loadConfig(parsed.flags.config, cwd)

  if (!config.ok) return { code: USAGE_ERROR, error: config.error }


  const plan = resolvePlan(parsed.positional, parsed.flags, config.value, cwd)

  if (!plan.ok) return { code: USAGE_ERROR, error: plan.error }


  const report = await runAudit(plan.value)

  if (!report.ok) return { code: report.usage ? USAGE_ERROR : RUNTIME_ERROR, error: report.error }


  writeFileSync(join(plan.value.out, 'report.json'), toJson(report.value))
  console.log(plan.value.format === 'text' ? toText(report.value) : toJson(report.value))

  return { code: exitCodeOf(report.value, plan.value.failOn), error: null }
}

// A browser that cannot start costs the images, never the diff already printed or the exit code.
const printShots = async (diffs: Diff[], afterDir: string, browser: string | null) => {
  const lines = await composeShots(diffs, afterDir, browser).catch((error: unknown) => [`shots: not composed, ${firstLine(error)}`])

  if (lines.length === 0) return

  console.log(lines.join('\n'))
}

const compare = async (parsed: Parsed) => {
  const [beforeDir, afterDir] = parsed.positional

  if (beforeDir === undefined || afterDir === undefined) return { code: USAGE_ERROR, error: 'compare needs <before-dir> <after-dir>' }


  const before = readReport(beforeDir)
  const after = readReport(afterDir)

  if (!before.ok) return { code: USAGE_ERROR, error: before.error }

  if (!after.ok) return { code: USAGE_ERROR, error: after.error }


  const diffs = diffReports(before.value, after.value)

  // The diff is the answer; the side-by-side images are extra and must never hide it.
  console.log(diffText(diffs))

  if (parsed.flags.shots) await printShots(diffs, afterDir, parsed.flags.browser)

  if (hasFailedRun(diffs)) return { code: RUNTIME_ERROR, error: null }


  return { code: hasRegression(diffs) ? 1 : 0, error: null }
}

const main = async (args: string[]) => {
  const parsed = parseArgs(args)

  if (!parsed.ok) return { code: USAGE_ERROR, error: `${parsed.error}\n\n${USAGE}` }

  if (parsed.value.command === 'help') return { code: 0, error: null, text: USAGE }

  if (parsed.value.command === 'probe') return { code: 0, error: null, text: buildSnippet() }

  if (parsed.value.command === 'compare') return compare(parsed.value)


  return audit(parsed.value)
}

const outcome = await main(process.argv.slice(2)).catch((error: unknown) => ({ code: RUNTIME_ERROR, error: firstLine(error) }))

if ('text' in outcome) console.log(outcome.text)

if (outcome.error !== null) console.error(`inkline: ${outcome.error}`)

process.exitCode = outcome.code

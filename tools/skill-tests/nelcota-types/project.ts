// Small TypeScript projects on disk, audited with each TypeScript the skill supports: the native API (7) and the
// classic one (6, installed as typescript-classic).

import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { parseArgs } from '#skills/nelcota-types/scripts/cli/args.ts'
import { resolvePlan, type Plan } from '#skills/nelcota-types/scripts/cli/plan.ts'
import type { Report } from '#skills/nelcota-types/scripts/cli/report.ts'
import { runAudit } from '#skills/nelcota-types/scripts/cli/run.ts'

const ROOT = fileURLToPath(new URL('../../../', import.meta.url))

export const TYPESCRIPTS = [
  { name: 'native', dir: join(ROOT, 'node_modules', 'typescript') },
  { name: 'classic', dir: join(ROOT, 'node_modules', 'typescript-classic') },
] as const

export const SKILL = join(ROOT, 'skills', 'nelcota-types')

const COMPILER_OPTIONS = {
  target: 'ES2023',
  lib: ['ES2023', 'DOM'],
  module: 'ESNext',
  moduleResolution: 'Bundler',
  allowImportingTsExtensions: true,
  strict: true,
  noUncheckedIndexedAccess: true,
  noEmit: true,
  types: [],
}

export type ProjectOptions = {
  compilerOptions?: Record<string, unknown>
  packageJson?: Record<string, unknown>
}

export const writeProject = (files: Record<string, string>, options: ProjectOptions = {}) => {
  const dir = mkdtempSync(join(tmpdir(), 'types-'))
  const tsconfig = {
    compilerOptions: { ...COMPILER_OPTIONS, ...options.compilerOptions },
    include: ['src'],
  }

  writeFileSync(join(dir, 'tsconfig.json'), JSON.stringify(tsconfig))
  writeFileSync(
    join(dir, 'package.json'),
    JSON.stringify(options.packageJson ?? { name: 'sample', private: true }),
  )

  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true })
    writeFileSync(join(dir, path), text)
  }

  return dir
}

export const planFor = (dir: string, typescript: string, args: string[] = []): Plan => {
  const parsed = parseArgs([
    'audit',
    dir,
    '--typescript',
    typescript,
    '--out',
    join(dir, '.types'),
    ...args,
  ])

  if (!parsed.ok) throw new Error(parsed.error)

  const plan = resolvePlan(parsed.value.positional, parsed.value.flags, dir)

  if (!plan.ok) throw new Error(plan.error)

  return plan.value
}

export const audit = async (
  dir: string,
  typescript: string,
  args: string[] = [],
): Promise<Report> => {
  const report = await runAudit(planFor(dir, typescript, args))

  if (!report.ok) throw new Error(report.error)

  return report.value
}

// What a test compares: rule and place, the same whichever API produced them.
export const summaryOf = (report: Report) =>
  report.findings.map((finding) => `${finding.rule} ${finding.file}:${String(finding.line)}`)

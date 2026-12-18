import { globSync } from 'node:fs'
import { dirname, relative, resolve } from 'node:path'

import { $ } from 'bun'
import { z } from 'zod'

const projects = [
  'tsconfig.json',
  'tsconfig.client.json',
  'skills/tsconfig.json',
  'kit/tsconfig.json',
  'tools/tsconfig.json',
]

// Each strict family flag is checked on its own, because an explicit false overrides strict.
export const profileSchema = z.object({
  compilerOptions: z.object({
    strict: z.literal(true),
    strictNullChecks: z.literal(true),
    noImplicitAny: z.literal(true),
    useUnknownInCatchVariables: z.literal(true).optional(),
    noEmit: z.literal(true),
    noCheck: z.literal(false).optional(),
    skipLibCheck: z.literal(false),
    skipDefaultLibCheck: z.literal(false).optional(),
    exactOptionalPropertyTypes: z.literal(true),
    noUncheckedIndexedAccess: z.literal(true),
    allowJs: z.literal(false),
    verbatimModuleSyntax: z.literal(true),
    noImplicitOverride: z.literal(true),
  }),
  files: z.array(z.string()).min(1),
})

const sourceFiles = (cwd: string) => {
  const pattern = '*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}'
  const files = globSync(
    [pattern, `{src,tools,kit}/**/${pattern}`, `skills/*/scripts/**/${pattern}`],
    {
      cwd,
    },
  )

  return new Set(files.map((file) => resolve(cwd, file)))
}

const checkProjects = async (compiler: 'tsc' | 'tsrs', cwd: string) => {
  const binary = resolve(cwd, 'node_modules/.bin', compiler)
  const missing = sourceFiles(cwd)
  const total = missing.size

  for (const project of projects) {
    const output: unknown = await $`${binary} -p ${project} --showConfig`.cwd(cwd).json()
    const config = profileSchema.parse(output)

    for (const file of config.files) {
      missing.delete(resolve(cwd, dirname(project), file))
    }
  }

  if (missing.size > 0) {
    const paths = [...missing].map((file) => relative(cwd, file))

    throw new Error(`Files outside TypeScript projects: ${paths.join(', ')}`)
  }

  const result = await $`${binary} --build ${projects} --noEmit --force --pretty false`
    .cwd(cwd)
    .quiet()
    .nothrow()

  if (result.exitCode === 0) {
    console.info(compiler, projects.length, 'projects,', total, 'source files checked')
  }

  return { exitCode: result.exitCode, stdout: result.text(), stderr: result.stderr.toString() }
}

if (import.meta.main) {
  for (const compiler of ['tsrs', 'tsc'] as const) {
    const result = await checkProjects(compiler, '.')

    if (result.exitCode !== 0) {
      console.error(result.stdout, result.stderr)
      process.exitCode = 1
    }
  }
}

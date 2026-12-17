import { mkdtempDisposable } from 'node:fs/promises'
import { basename, join } from 'node:path'

import { z } from 'zod'

import { cases, handler, valid, validServer } from './rule-cases.ts'

const report = z.object({
  diagnostics: z.array(z.object({ filename: z.string(), code: z.string() })),
  number_of_files: z.int(),
})

function lint(path: string, fix = false) {
  const args = ['--type-aware', '--deny-warnings', '--no-ignore=vcs', '-f', 'json']

  if (fix) {
    args.push('--fix')
  }

  const result = Bun.spawnSync(['bun', 'run', 'oxlint', ...args, path])
  const output = result.stdout.toString()
  const expected = fix ? 0 : 1

  if (result.exitCode !== expected || output.length === 0) {
    throw new Error(
      `Unexpected Oxlint exit ${result.exitCode}: ${result.stderr.toString()} ${output}`,
    )
  }

  return report.parse(JSON.parse(output))
}

function caseFile(name: string) {
  return name.endsWith('.ts') ? name : name + '.tsx'
}

async function checkDiagnostics(directory: string) {
  for (const [name, [, code]] of Object.entries(cases)) {
    await Bun.write(join(directory, caseFile(name)), code)
  }

  await Bun.write(join(directory, 'valid.tsx'), valid)
  await Bun.write(join(directory, 'handler.tsx'), handler)
  await Bun.write(join(directory, 'server', 'read.server.ts'), validServer)

  const result = lint(directory)
  const byFile = Map.groupBy(result.diagnostics, (item) => basename(item.filename))

  const codesFor = (file: string) => (byFile.get(file) ?? []).map((item) => item.code)

  const failures = ['valid.tsx', 'handler.tsx', 'read.server.ts'].flatMap(codesFor)

  if (result.number_of_files !== Object.keys(cases).length + 3) {
    throw new Error('Incomplete fixture coverage')
  }

  for (const [name, [expected]] of Object.entries(cases)) {
    const codes = codesFor(caseFile(name))

    if (!codes.includes(expected)) {
      failures.push(`${name}: expected ${expected}, received ${codes.join(', ')}`)
    }
  }

  if (failures.length > 0) {
    throw new Error(failures.join('\n'))
  }
}

async function expectFix(file: string, body: string, expected: string) {
  await Bun.write(file, body)
  lint(file, true)

  const fixed = await Bun.file(file).text()

  if (fixed !== expected) {
    throw new Error(`Unexpected spacing fix: ${fixed}`)
  }

  lint(file, true)

  if (fixed !== (await Bun.file(file).text())) {
    throw new Error('Non-idempotent fix')
  }
}

async function checkFixes(directory: string) {
  const inline = '<span>{value} <strong>{value}</strong></span>'
  const view = `import { z } from 'zod'
export const schema = z.string()

export function View(value: string) {
  const row = ${inline}
  return <section>
    <p>{row}</p>
    <p>{value}</p>
  </section>
}`

  await expectFix(
    join(directory, 'fix.tsx'),
    view,
    view
      .replace('export const schema', '\nexport const schema')
      .replace('  return', '\n  return')
      .replace('    <p>{value}', '\n    <p>{value}'),
  )
}

await using directory = await mkdtempDisposable('src/rules-tmp-')

await checkDiagnostics(directory.path)
await checkFixes(directory.path)
console.info(`${Object.keys(cases).length} negative cases, valid samples and fixes OK`)

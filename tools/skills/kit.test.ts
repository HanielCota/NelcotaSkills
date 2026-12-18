import { afterAll, expect, test } from 'bun:test'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { findKitDrift, planKitCopies } from './kit'

const root = await mkdtemp(join(tmpdir(), 'kit-'))

afterAll(() => rm(root, { recursive: true, force: true }))

const setUp = async (name: string) => {
  const kit = join(root, name, 'kit')
  const skills = join(root, name, 'skills')

  await mkdir(kit, { recursive: true })
  await writeFile(join(kit, 'result.ts'), 'export const ok = 1\n')
  await writeFile(join(kit, 'result.test.ts'), 'test\n')
  await mkdir(join(skills, 'uses-kit', 'scripts', 'kit'), { recursive: true })
  await mkdir(join(skills, 'plain', 'scripts'), { recursive: true })

  return { kit, skills }
}

test('only skills with a scripts/kit/ folder get a copy, and tests stay out', async () => {
  const { kit, skills } = await setUp('plan')
  const copies = await planKitCopies(kit, skills)

  expect(copies.map((copy) => `${copy.skill}/${copy.file}`)).toEqual(['uses-kit/result.ts'])
  expect(copies[0]?.expected).toEndWith('export const ok = 1\n')
  expect(copies[0]?.expected).toStartWith('// Copied from kit/result.ts')
})

test('a missing, edited or stray copy is reported until sync:kit runs', async () => {
  const { kit, skills } = await setUp('drift')
  const folder = join(skills, 'uses-kit', 'scripts', 'kit')

  expect((await findKitDrift(kit, skills)).map((issue) => issue.path)).toEqual([
    'skills/uses-kit/scripts/kit/result.ts',
  ])

  const [copy] = await planKitCopies(kit, skills)

  await writeFile(join(folder, 'result.ts'), copy?.expected ?? '')
  await writeFile(join(folder, 'extra.ts'), 'export {}\n')

  const issues = await findKitDrift(kit, skills)

  expect(issues.map((issue) => issue.path)).toEqual(['skills/uses-kit/scripts/kit/extra.ts'])
})

import { afterAll, expect, test } from 'bun:test'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { listSkillFiles } from './list-files'

const root = await mkdtemp(join(tmpdir(), 'skill-files-'))

afterAll(() => rm(root, { recursive: true, force: true }))

test('a skill ships its scripts without their tests, the showcase or hidden files', async () => {
  const files = [
    'SKILL.md',
    'scripts/measure.ts',
    'scripts/measure.test.ts',
    'scripts/view.test.tsx',
    'showcase/a/showcase.md',
    '.cache/x',
  ]

  for (const file of files) {
    await mkdir(join(root, file, '..'), { recursive: true })
    await writeFile(join(root, file), 'x')
  }

  const listed = await listSkillFiles(root)

  expect(listed.map((file) => file.path)).toEqual(['scripts/measure.ts', 'SKILL.md'])
})

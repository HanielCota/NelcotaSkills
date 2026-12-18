import { afterAll, expect, test } from 'bun:test'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { listSkillFiles } from './list-files'

const root = await mkdtemp(join(tmpdir(), 'skill-files-'))

afterAll(() => rm(root, { recursive: true, force: true }))

test('a skill lists everything the install copies, without hidden files', async () => {
  const files = ['SKILL.md', 'scripts/measure.ts', 'scripts/measure.test.ts', '.cache/x']

  for (const file of files) {
    await mkdir(join(root, file, '..'), { recursive: true })
    await writeFile(join(root, file), 'x')
  }

  const listed = await listSkillFiles(root)

  expect(listed.map((file) => file.path)).toEqual([
    'scripts/measure.test.ts',
    'scripts/measure.ts',
    'SKILL.md',
  ])
})

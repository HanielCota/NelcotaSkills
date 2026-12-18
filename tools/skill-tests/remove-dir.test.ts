import { expect, test } from 'bun:test'
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { removeDir } from './remove-dir.ts'

test('removes a folder and what it holds, and a missing folder is not an error', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'remove-dir-'))

  mkdirSync(join(dir, 'inner'))
  writeFileSync(join(dir, 'inner', 'file.txt'), 'x')

  await removeDir(dir)
  await removeDir(dir)

  expect(existsSync(dir)).toBe(false)
})

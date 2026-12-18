import { readdir, stat } from 'node:fs/promises'
import { join, relative, sep } from 'node:path'

import type { SkillFile } from '../domain/skill.types'

const toPosix = (path: string) => path.split(sep).join('/')

const isHidden = (path: string) => path.split('/').some((part) => part.startsWith('.'))

/** Lists the files a skill installs, sorted, without hidden files. */
export const listSkillFiles = async (directory: string): Promise<SkillFile[]> => {
  const entries = await readdir(directory, { recursive: true, withFileTypes: true })
  const paths = entries
    .filter((entry) => entry.isFile())
    .map((entry) => toPosix(relative(directory, join(entry.parentPath, entry.name))))
    .filter((path) => !isHidden(path))

  const files = await Promise.all(
    paths.map(async (path) => ({ path, size: (await stat(join(directory, path))).size })),
  )

  return files.sort((left, right) => left.path.localeCompare(right.path, 'en'))
}

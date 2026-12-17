import { readdir, stat } from 'node:fs/promises'
import { join, relative, sep } from 'node:path'

import type { SkillFile } from '../skill/skill.types'

export const SHOWCASE_FOLDER = 'showcase'

const toPosix = (path: string) => path.split(sep).join('/')

const isHidden = (path: string) => path.split('/').some((part) => part.startsWith('.'))

const isShowcase = (path: string) =>
  path === SHOWCASE_FOLDER || path.startsWith(`${SHOWCASE_FOLDER}/`)

// Tests of a skill's scripts run in this repository; the people who download it do not need them.
const isTest = (path: string) => /\.test\.tsx?$/.test(path)

/** Lists the files a skill ships, sorted, without hidden files, tests or the showcase folder. */
export const listSkillFiles = async (directory: string): Promise<SkillFile[]> => {
  const entries = await readdir(directory, { recursive: true, withFileTypes: true })
  const paths = entries
    .filter((entry) => entry.isFile())
    .map((entry) => toPosix(relative(directory, join(entry.parentPath, entry.name))))
    .filter((path) => !isHidden(path) && !isShowcase(path) && !isTest(path))

  const files = await Promise.all(
    paths.map(async (path) => ({ path, size: (await stat(join(directory, path))).size })),
  )

  return files.sort((left, right) => left.path.localeCompare(right.path, 'en'))
}

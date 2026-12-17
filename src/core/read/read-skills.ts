import { readdir } from 'node:fs/promises'
import { basename, join } from 'node:path'

import { failMany, ok, type Result } from '../result/result'
import type { Skill } from '../skill/skill.types'
import { readSkill } from './read-skill'

const listFolders = async (root: string) => {
  const entries = await readdir(root, { withFileTypes: true }).catch(() => [])

  return entries
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
    .map((entry) => entry.name)
    .sort((left, right) => left.localeCompare(right, 'en'))
}

/**
 * Reads every skill in the folder, sorted by name. A missing or empty folder has no skills.
 * Every problem is reported at once, so one run shows all that needs fixing.
 */
export const readSkills = async (root: string): Promise<Result<Skill[]>> => {
  const label = basename(root)
  const folders = await listFolders(root)
  const results = await Promise.all(
    folders.map((folder) => readSkill(join(root, folder), `${label}/${folder}`)),
  )
  const issues = results.flatMap((result) => (result.ok ? [] : result.issues))

  if (issues.length > 0) return failMany(issues)

  return ok(results.flatMap((result) => (result.ok ? [result.value] : [])))
}

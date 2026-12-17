import { readFile } from 'node:fs/promises'
import { basename, join } from 'node:path'

import { fail, failMany, ok, type Result } from '../result/result'
import type { Skill } from '../skill/skill.types'
import { skillFrontmatterSchema } from '../validate/skill.schema'
import { validateFrontmatter } from '../validate/validate-frontmatter'
import { listSkillFiles } from './list-files'
import { readPage } from './read-page'
import { readShowcases } from './read-showcases'

/** Reads one skill folder. `label` is the path shown in messages, such as skills/writer. */
export const readSkill = async (directory: string, label: string): Promise<Result<Skill>> => {
  const path = `${label}/SKILL.md`
  const text = await readFile(join(directory, 'SKILL.md'), 'utf8').catch(() => null)

  if (text === null) return fail(path, 'SKILL.md is missing')

  const header = validateFrontmatter(path, text, skillFrontmatterSchema)
  const [showcases, page] = await Promise.all([
    readShowcases(directory, label),
    readPage(directory, label),
  ])

  if (!header.ok || !showcases.ok || !page.ok) {
    return failMany([header, showcases, page].flatMap((part) => (part.ok ? [] : part.issues)))
  }

  const { name, description } = header.value.data
  const folder = basename(directory)

  if (name !== folder) {
    return fail(path, `name "${name}" must match the folder name "${folder}"`)
  }

  const files = await listSkillFiles(directory)

  return ok({
    name,
    description,
    directory,
    body: header.value.body,
    files,
    showcases: showcases.value,
    page: page.value,
  })
}

import { stat } from 'node:fs/promises'
import { basename, join } from 'node:path'

import { fail, failMany, ok, type Result } from '../domain/result'
import { skillFrontmatterSchema } from '../domain/skill.schema'
import type { Skill } from '../domain/skill.types'
import { validateFrontmatter } from '../domain/validate-frontmatter'
import { listSkillFiles } from './list-files'
import type { Place } from './place'
import { readCodexMetadata } from './read-codex-metadata'
import { readPage } from './read-page'
import { readRegularTextFile } from './read-regular-file'
import { readShowcases } from './read-showcases'

const SHOWCASE_FOLDER = 'showcase'

const isDirectory = async (path: string) => {
  const info = await stat(path).catch(() => null)

  return info?.isDirectory() === true
}

/**
 * Reads one skill folder and its examples, which live apart in `showcase`. Everything in the skill
 * folder is installed, so examples left inside it would land in every agent's skills folder.
 */
export const readSkill = async (skill: Place, showcase: Place): Promise<Result<Skill>> => {
  const path = `${skill.label}/SKILL.md`
  const text = await readRegularTextFile(join(skill.directory, 'SKILL.md'))

  if (text === null) return fail(path, 'SKILL.md is missing')

  if (await isDirectory(join(skill.directory, SHOWCASE_FOLDER))) {
    return fail(
      `${skill.label}/${SHOWCASE_FOLDER}`,
      `move it to ${showcase.label}, or the examples are installed with the skill`,
    )
  }

  const header = validateFrontmatter(path, text, skillFrontmatterSchema)
  const [showcases, page] = await Promise.all([readShowcases(showcase), readPage(showcase)])

  if (!header.ok || !showcases.ok || !page.ok) {
    return failMany([header, showcases, page].flatMap((part) => (part.ok ? [] : part.issues)))
  }

  const { name, description } = header.value.data
  const folder = basename(skill.directory)

  if (name !== folder) {
    return fail(path, `name "${name}" must match the folder name "${folder}"`)
  }

  const codex = await readCodexMetadata(skill, name)

  if (!codex.ok) return codex

  const files = await listSkillFiles(skill.directory)

  return ok({
    name,
    description,
    body: header.value.body,
    files,
    showcases: showcases.value,
    page: page.value,
  })
}

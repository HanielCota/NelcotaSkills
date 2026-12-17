import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

import { ok, type Result } from '../result/result'
import type { SkillPage } from '../skill/skill.types'
import { pageFrontmatterSchema } from '../validate/skill.schema'
import { validateFrontmatter } from '../validate/validate-frontmatter'
import { SHOWCASE_FOLDER } from './list-files'

const PAGE_FILE = 'pagina.md'

/** Reads showcase/pagina.md, the optional plain-language headline of the skill page. */
export const readPage = async (
  skillDirectory: string,
  label: string,
): Promise<Result<SkillPage | null>> => {
  const path = `${label}/${SHOWCASE_FOLDER}/${PAGE_FILE}`
  const text = await readFile(join(skillDirectory, SHOWCASE_FOLDER, PAGE_FILE), 'utf8').catch(
    () => null,
  )

  if (text === null) return ok(null)

  const header = validateFrontmatter(path, text, pageFrontmatterSchema)

  if (!header.ok) return header

  return ok(header.value.data)
}

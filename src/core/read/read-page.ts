import { join } from 'node:path'

import { ok, type Result } from '../result/result'
import type { Place, SkillPage } from '../skill/skill.types'
import { pageFrontmatterSchema } from '../validate/skill.schema'
import { validateFrontmatter } from '../validate/validate-frontmatter'
import { readRegularTextFile } from './read-regular-file'

const PAGE_FILE = 'pagina.md'

/** Reads showcase/<skill>/pagina.md, the optional plain-language headline of the skill page. */
export const readPage = async (showcase: Place): Promise<Result<SkillPage | null>> => {
  const path = `${showcase.label}/${PAGE_FILE}`
  const text = await readRegularTextFile(join(showcase.directory, PAGE_FILE))

  if (text === null) return ok(null)

  const header = validateFrontmatter(path, text, pageFrontmatterSchema)

  if (!header.ok) return header

  return ok(header.value.data)
}

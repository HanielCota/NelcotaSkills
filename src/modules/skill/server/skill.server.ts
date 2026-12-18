import { loadCatalog, renderMarkdown } from '#core'

import { toDetail } from '../skill.service'
import type { SkillDetail } from '../skill.types'

/** Runs at build time for each prerendered /skills/<name> page, on the catalog read once. */
export const readSkillDetail = async (name: string): Promise<SkillDetail | null> => {
  const skill = (await loadCatalog(process.env)).find(name)

  if (skill === null) return null

  return toDetail(skill, renderMarkdown(skill.body))
}

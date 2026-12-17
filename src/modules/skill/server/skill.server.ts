import { readSkills, renderMarkdown, resolveSkillsRoot } from '#core'

import { toDetail } from '../skill.service'
import type { SkillDetail } from '../skill.types'

/** Runs at build time for each prerendered /skills/<name> page. */
export const readSkillDetail = async (name: string): Promise<SkillDetail | null> => {
  const result = await readSkills(resolveSkillsRoot(process.env))

  if (!result.ok) throw new Error(`Invalid skills: ${JSON.stringify(result.issues)}`)

  const skill = result.value.find((entry) => entry.name === name)

  if (skill === undefined) return null

  return toDetail(skill, renderMarkdown(skill.body))
}

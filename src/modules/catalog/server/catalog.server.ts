import { loadSkills } from '#core'

import { toMenu, toSummary } from '../catalog.service'
import type { SkillsMenuData, SkillSummary } from '../catalog.types'

/** Runs at build time. tools/skills/build-assets.ts already stopped on invalid skills. */
export const readCatalog = async (): Promise<SkillSummary[]> => {
  const result = await loadSkills(process.env)

  if (!result.ok) throw new Error(`Invalid skills: ${JSON.stringify(result.issues)}`)

  return result.value.map(toSummary)
}

/** Only what the navbar menu shows, so every page does not carry the whole catalog. */
export const readSkillsMenu = async (): Promise<SkillsMenuData> => {
  return toMenu(await readCatalog())
}

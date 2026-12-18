import { loadCatalog } from '#core'

import { toMenu, toSummary } from '../catalog.service'
import type { SkillsMenuData, SkillSummary } from '../catalog.types'

/** Runs at build time, on the catalog read once. */
export const readCatalog = async (): Promise<SkillSummary[]> => {
  const { skills } = await loadCatalog(process.env)

  return skills.map(toSummary)
}

/** Only what the navbar menu shows, so every page does not carry the whole catalog. */
export const readSkillsMenu = async (): Promise<SkillsMenuData> => {
  return toMenu(await readCatalog())
}

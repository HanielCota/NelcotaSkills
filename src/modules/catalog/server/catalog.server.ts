import { readSkills, resolveSkillsRoot } from '#core'

import { toSummary } from '../catalog.service'
import type { SkillSummary } from '../catalog.types'

/** Runs at build time. tools/skills/build-bundles.ts already stopped on invalid skills. */
export const readCatalog = async (): Promise<SkillSummary[]> => {
  const result = await readSkills(resolveSkillsRoot(process.env))

  if (!result.ok) throw new Error(`Invalid skills: ${JSON.stringify(result.issues)}`)

  return result.value.map(toSummary)
}

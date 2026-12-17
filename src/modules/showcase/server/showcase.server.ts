import { readSkills, renderMarkdown, resolveSkillsRoot, showcaseAssetPath } from '#core'

import { toShowcaseView } from '../showcase.service'
import type { ShowcaseView } from '../showcase.types'

/** Runs at build time. A skill without showcase/ yields an empty list. */
export const readShowcaseViews = async (name: string): Promise<ShowcaseView[]> => {
  const result = await readSkills(resolveSkillsRoot(process.env))

  if (!result.ok) throw new Error(`Invalid skills: ${JSON.stringify(result.issues)}`)

  const skill = result.value.find((entry) => entry.name === name)

  if (skill === undefined) return []

  const assetPath = (slug: string, file: string) => showcaseAssetPath(name, slug, file)

  return skill.showcases.map((showcase) =>
    toShowcaseView(showcase, { renderMarkdown, assetPath }),
  )
}

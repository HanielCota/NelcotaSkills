import { loadSkills, renderMarkdown, showcaseAssetPath } from '#core'

import { toShowcaseView } from '../showcase.service'
import type { ShowcaseView } from '../showcase.types'

/** Runs at build time, on the catalog read once. A skill without showcase/ yields an empty list. */
export const readShowcaseViews = async (name: string): Promise<ShowcaseView[]> => {
  const result = await loadSkills(process.env)

  if (!result.ok) throw new Error(`Invalid skills: ${JSON.stringify(result.issues)}`)

  const skill = result.value.find((entry) => entry.name === name)

  if (skill === undefined) return []

  const assetPath = (slug: string, file: string, hash: string) =>
    showcaseAssetPath({ name, slug, file, hash })

  return skill.showcases.map((showcase) =>
    toShowcaseView(showcase, { renderMarkdown, assetPath }),
  )
}

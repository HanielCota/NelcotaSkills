import { loadSkills, publishedFiles, renderMarkdown, type ShowcaseSide } from '#core'

import { toShowcaseView } from '../showcase.service'
import type { ShowcaseView } from '../showcase.types'

/** Runs at build time, on the catalog read once. A skill without showcase/ yields an empty list. */
export const readShowcaseViews = async (name: string): Promise<ShowcaseView[]> => {
  const result = await loadSkills(process.env)

  if (!result.ok) throw new Error(`Invalid skills: ${JSON.stringify(result.issues)}`)

  const skill = result.value.find((entry) => entry.name === name)

  if (skill === undefined) return []

  // The same names tools/skills/build-assets.ts publishes the files under.
  const withFiles = (slug: string, side: ShowcaseSide) => {
    if (side.kind === 'markdown') return side

    return { ...side, files: publishedFiles(name, slug, side) }
  }

  return skill.showcases.map((showcase) =>
    toShowcaseView(
      {
        ...showcase,
        before: withFiles(showcase.slug, showcase.before),
        after: withFiles(showcase.slug, showcase.after),
      },
      { renderMarkdown },
    ),
  )
}

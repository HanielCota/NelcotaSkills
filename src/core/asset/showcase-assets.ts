import type { Skill } from '../skill/skill.types'

type ShowcaseAsset = {
  /** Absolute path of the image inside showcase/<skill>/. */
  source: string
  /** Public path, relative to the site root. */
  target: string
}

/** The public path of a showcase image. */
export const showcaseAssetPath = (name: string, slug: string, file: string) => {
  return `showcase/${name}/${slug}/${file}`
}

/** Lists the showcase images to publish, since only Markdown is rendered into the page. */
export const listShowcaseAssets = (skill: Skill): ShowcaseAsset[] => {
  return skill.showcases.flatMap((showcase) =>
    [showcase.before, showcase.after].flatMap((side) => {
      if (side.kind !== 'image') return []

      return [
        {
          source: side.source,
          target: showcaseAssetPath(skill.name, showcase.slug, side.file),
        },
      ]
    }),
  )
}

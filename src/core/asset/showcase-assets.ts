import type { Skill } from '../skill/skill.types'

type ShowcaseAsset = {
  /** Absolute path of the image inside showcase/<skill>/. */
  source: string
  /** Public path, relative to the site root. */
  target: string
}

/** Where a showcase picture or recording is published. */
type AssetPlace = {
  name: string
  slug: string
  file: string
  /** Hash of the file's bytes, from the skill reader. */
  hash: string
}

/** The file name with its content hash before the extension: antes.png becomes antes.<hash>.png. */
const hashedName = (file: string, hash: string) => {
  const dot = file.lastIndexOf('.')

  if (dot <= 0) return `${file}.${hash}`

  return `${file.slice(0, dot)}.${hash}${file.slice(dot)}`
}

/**
 * The public path of a showcase picture or recording. The name carries its content hash, so the
 * server can cache it for good: a changed file gets a new name.
 */
export const showcaseAssetPath = ({ name, slug, file, hash }: AssetPlace) => {
  return `showcase/${name}/${slug}/${hashedName(file, hash)}`
}

/** Lists the showcase images to publish, since only Markdown is rendered into the page. */
export const listShowcaseAssets = (skill: Skill): ShowcaseAsset[] => {
  return skill.showcases.flatMap((showcase) =>
    [showcase.before, showcase.after].flatMap((side) => {
      if (side.kind !== 'image') return []

      const place = { name: skill.name, slug: showcase.slug, file: side.file, hash: side.hash }

      return [{ source: side.source, target: showcaseAssetPath(place) }]
    }),
  )
}

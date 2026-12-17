import type { ShowcaseSide, Skill } from '../skill/skill.types'

/**
 * The widths a showcase picture is published at, so a phone does not download a 2560px
 * screenshot. The largest is also the cap: a wider picture is scaled down to it.
 */
const SHOWCASE_WIDTHS = [640, 1280, 1920, 2560] as const

const MAX_WIDTH = 2560

// A step this close to the picture's own width saves too little to be worth a file: scaled
// screenshots compress worse, so it can even come out larger than the full one.
const MIN_STEP_RATIO = 0.8

type MediaSide = Extract<ShowcaseSide, { kind: 'image' }>

/** One file a showcase picture or recording is published as. */
export type PublishedFile = {
  /** Public path, relative to the site root. */
  path: string
  /** The width a picture is resized to and encoded as WebP; null to publish the file as it is. */
  width: number | null
}

export type ShowcaseAsset = PublishedFile & {
  /** Absolute path of the original inside showcase/<skill>/. */
  source: string
}

/** The standard widths well below the picture's own, then its own width, at most the cap. */
export const publishedWidths = (width: number): number[] => {
  const top = Math.min(Math.max(Math.floor(width), 1), MAX_WIDTH)

  return [...SHOWCASE_WIDTHS.filter((standard) => standard <= top * MIN_STEP_RATIO), top]
}

/**
 * The files one showcase side is published as. The hash of the original is in every name, so
 * the server can let browsers keep them for good: a changed picture gets a new address.
 * Pictures become WebP at several widths; recordings, and pictures whose size could not be
 * read, are published as they are.
 */
export const publishedFiles = (
  name: string,
  slug: string,
  side: MediaSide,
): PublishedFile[] => {
  const stem = `showcase/${name}/${slug}/${side.file.replace(/\.[^.]+$/, '')}.${side.hash}`

  if (side.extension === 'webm' || side.size === null) {
    return [{ path: `${stem}.${side.extension}`, width: null }]
  }

  return publishedWidths(side.size.width).map((width) => ({
    path: `${stem}.${width}.webp`,
    width,
  }))
}

/** Lists the showcase files to publish, since only Markdown is rendered into the page. */
export const listShowcaseAssets = (skill: Skill): ShowcaseAsset[] => {
  return skill.showcases.flatMap((showcase) =>
    [showcase.before, showcase.after].flatMap((side) => {
      if (side.kind !== 'image') return []

      return publishedFiles(skill.name, showcase.slug, side).map((file) => ({
        ...file,
        source: side.source,
      }))
    }),
  )
}

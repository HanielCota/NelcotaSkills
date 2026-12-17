import type { ShowcaseView, SideView } from '../showcase.types'
import { TILE_SIZES } from './media-sizes'

type WarmSideProps = {
  side: SideView
}

/**
 * Fetches one side's file into the browser's cache without showing it: a hidden picture picks
 * the same width from its srcset as the tile will, and a recording is prefetched whole.
 */
const WarmSide = ({ side }: WarmSideProps) => {
  if (side.kind === 'markdown') return null

  if (side.kind === 'video') {
    return (
      <link
        rel="prefetch"
        href={side.src}
      />
    )
  }

  return (
    <img
      hidden
      src={side.src}
      srcSet={side.srcSet ?? undefined}
      sizes={side.srcSet === null ? undefined : TILE_SIZES}
      alt=""
      fetchPriority="low"
      decoding="async"
    />
  )
}

type NextMediaProps = {
  showcase: ShowcaseView | null
}

/**
 * The next example's pictures or recordings, fetched quietly while this one is on screen, so
 * the panel does not turn to empty boxes when the examples take turns.
 */
export const NextMedia = ({ showcase }: NextMediaProps) => {
  if (showcase === null) return null

  return (
    <>
      <WarmSide side={showcase.before} />

      <WarmSide side={showcase.after} />
    </>
  )
}

import { t } from '#shared/i18n'
import { useReducedMotion } from '#shared/motion'

import { useVideoPlayback } from '../hooks/use-video-playback'
import type { MediaSize } from '../showcase.types'
import { AnswerCard } from './answer-card'

type VideoTileProps = {
  src: string
  size: MediaSize | null
  label: string
  isAfter: boolean
  shouldPlay: boolean
  /** Visitors who asked for less motion get the player controls to start it themselves. */
  isReduced: boolean
}

/**
 * One answer as a recording of the real result being used, without sound. Its size keeps the box
 * ready before the file arrives, and only the first frame loads until it plays, so the recordings
 * do not compete with the top of the page.
 */
const VideoTile = ({ src, size, label, isAfter, shouldPlay, isReduced }: VideoTileProps) => {
  const ref = useVideoPlayback(shouldPlay)

  return (
    <AnswerCard isAfter={isAfter}>
      <video
        ref={ref}
        src={src}
        width={size?.width}
        height={size?.height}
        aria-label={label}
        muted
        loop
        playsInline
        preload="metadata"
        controls={isReduced}
        className="block w-full rounded-field bg-card"
      />
    </AnswerCard>
  )
}

type Recording = {
  src: string
  size: MediaSize | null
}

type VideoPairProps = {
  title: string
  before: Recording
  after: Recording
  /** Whether the panel is playing; visitors who asked for less motion start it themselves. */
  isPlaying: boolean
}

/** Both recordings side by side, started together so the same gesture lines up on each side. */
export const VideoPair = ({ title, before, after, isPlaying }: VideoPairProps) => {
  const isReduced = useReducedMotion()

  const shouldPlay = isPlaying && !isReduced

  return (
    <div className="grid animate-swap gap-2 sm:gap-3 xl:grid-cols-2">
      <VideoTile
        {...before}
        label={t('showcase.beforeImage', { title })}
        isAfter={false}
        shouldPlay={shouldPlay}
        isReduced={isReduced}
      />

      <VideoTile
        {...after}
        label={t('showcase.afterImage', { title })}
        isAfter
        shouldPlay={shouldPlay}
        isReduced={isReduced}
      />
    </div>
  )
}

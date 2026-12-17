import { t } from '#shared/i18n'
import { useReducedMotion } from '#shared/motion'

import { AnswerCard } from './answer-card'

type VideoTileProps = {
  src: string
  label: string
  isAfter: boolean
  shouldPlay: boolean
  /** Visitors who asked for less motion get the player controls to start it themselves. */
  isReduced: boolean
}

/** One answer as a recording of the real result being used, without sound. */
const VideoTile = ({ src, label, isAfter, shouldPlay, isReduced }: VideoTileProps) => {
  // The element is outside React, so a ref callback keeps it playing or paused with the panel.
  const follow = (video: HTMLVideoElement | null) => {
    if (video === null) return

    if (!shouldPlay) {
      video.pause()

      return
    }

    video.play().catch(() => video.pause())
  }

  return (
    <AnswerCard isAfter={isAfter}>
      <video
        ref={follow}
        src={src}
        aria-label={label}
        muted
        loop
        playsInline
        preload="auto"
        controls={isReduced}
        className="block w-full rounded-field"
      />
    </AnswerCard>
  )
}

type VideoPairProps = {
  title: string
  before: string
  after: string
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
        src={before}
        label={t('showcase.beforeImage', { title })}
        isAfter={false}
        shouldPlay={shouldPlay}
        isReduced={isReduced}
      />

      <VideoTile
        src={after}
        label={t('showcase.afterImage', { title })}
        isAfter
        shouldPlay={shouldPlay}
        isReduced={isReduced}
      />
    </div>
  )
}

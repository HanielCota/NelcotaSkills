import { t } from '#shared/i18n'
import { useReducedMotion } from '#shared/motion'

type VideoTileProps = {
  src: string
  label: string
  isAfter: boolean
  shouldPlay: boolean
  /** Visitors who asked for less motion get the player controls to start it themselves. */
  isReduced: boolean
}

/** One half of the panel: a labelled recording of the real result being used, without sound. */
const VideoTile = ({ src, label, isAfter, shouldPlay, isReduced }: VideoTileProps) => {
  const tone = isAfter ? 'bg-mint/12 text-mint' : 'bg-primary/6 text-text-muted'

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
    <figure
      aria-label={t(isAfter ? 'showcase.with' : 'showcase.without')}
      className="flex min-w-0 flex-col gap-3 p-2 sm:p-3"
    >
      <figcaption className={`mt-1 ml-1 w-fit rounded-pill px-2.5 py-1 text-note ${tone}`}>
        {t(isAfter ? 'showcase.with' : 'showcase.without')}
      </figcaption>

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
    </figure>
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
    <div className="grid animate-swap divide-y divide-line lg:grid-cols-2 lg:divide-x lg:divide-y-0">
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

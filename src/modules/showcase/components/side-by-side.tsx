import { useId, useState } from 'react'

import { t } from '#shared/i18n'

import type { MediaSize, ShowcaseView, ViewerSide } from '../showcase.types'
import { ImageTile } from './image-tile'
import { ImageViewer } from './image-viewer'
import { SidePanel } from './side-panel'
import { VideoPair } from './video-pair'

type SideBySideProps = {
  showcase: ShowcaseView
  /** Whether recordings should be playing right now. */
  isPlaying: boolean
}

type TextPairProps = {
  showcase: ShowcaseView
}

const TextPair = ({ showcase }: TextPairProps) => {
  return (
    <div className="grid animate-swap gap-2 sm:gap-3 xl:grid-cols-2">
      <SidePanel
        side={showcase.before}
        isAfter={false}
      />

      <SidePanel
        side={showcase.after}
        isAfter
      />
    </div>
  )
}

type ViewerImage = {
  src: string
  alt: string
  size: MediaSize | null
}

type ImagePairProps = {
  title: string
  before: ViewerImage
  after: ViewerImage
}

/**
 * Both screenshots, each opening the viewer on its own side. The viewer is in the page from the
 * start, closed, so the browser's command buttons can open it and closing can play out.
 */
const ImagePair = ({ title, before, after }: ImagePairProps) => {
  const [side, setSide] = useState<ViewerSide>('after')
  const viewerId = useId()

  return (
    <>
      <div className="grid animate-swap gap-2 sm:gap-3 xl:grid-cols-2">
        <ImageTile
          {...before}
          isAfter={false}
          viewerId={viewerId}
          onOpen={() => setSide('before')}
        />

        <ImageTile
          {...after}
          isAfter
          viewerId={viewerId}
          onOpen={() => setSide('after')}
        />
      </div>

      <ImageViewer
        id={viewerId}
        title={title}
        side={side}
        before={before}
        after={after}
        onSide={setSide}
      />
    </>
  )
}

/** Both answers to the same request: side by side on wide screens, stacked on narrow ones. */
export const SideBySide = ({ showcase, isPlaying }: SideBySideProps) => {
  const { before, after, title } = showcase

  if (before.kind === 'video' && after.kind === 'video') {
    return (
      <VideoPair
        title={title}
        before={{ src: before.src, size: before.size }}
        after={{ src: after.src, size: after.size }}
        isPlaying={isPlaying}
      />
    )
  }

  if (before.kind !== 'image' || after.kind !== 'image') return <TextPair showcase={showcase} />

  return (
    <ImagePair
      title={title}
      before={{ src: before.src, size: before.size, alt: t('showcase.beforeImage', { title }) }}
      after={{ src: after.src, size: after.size, alt: t('showcase.afterImage', { title }) }}
    />
  )
}

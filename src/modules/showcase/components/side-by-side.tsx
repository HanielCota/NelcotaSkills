import { useState } from 'react'

import { t } from '#shared/i18n'

import type { ShowcaseView, ViewerSide } from '../showcase.types'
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

type ViewerState = {
  side: ViewerSide
  isOpen: boolean
}

/** Both answers to the same request: side by side on wide screens, stacked on narrow ones. */
export const SideBySide = ({ showcase, isPlaying }: SideBySideProps) => {
  // Null until the first open; then the viewer stays mounted so closing can play out.
  const [viewer, setViewer] = useState<ViewerState | null>(null)

  const { before, after, title } = showcase

  if (before.kind === 'video' && after.kind === 'video') {
    return (
      <VideoPair
        title={title}
        before={before.src}
        after={after.src}
        isPlaying={isPlaying}
      />
    )
  }

  if (before.kind !== 'image' || after.kind !== 'image') return <TextPair showcase={showcase} />

  const images = {
    before: { src: before.src, alt: t('showcase.beforeImage', { title }) },
    after: { src: after.src, alt: t('showcase.afterImage', { title }) },
  }

  return (
    <>
      <div className="grid animate-swap gap-2 sm:gap-3 xl:grid-cols-2">
        <ImageTile
          {...images.before}
          isAfter={false}
          onOpen={() => setViewer({ side: 'before', isOpen: true })}
        />

        <ImageTile
          {...images.after}
          isAfter
          onOpen={() => setViewer({ side: 'after', isOpen: true })}
        />
      </div>

      {viewer !== null && (
        <ImageViewer
          title={title}
          side={viewer.side}
          isOpen={viewer.isOpen}
          before={images.before}
          after={images.after}
          onSide={(side) => setViewer({ side, isOpen: true })}
          onClose={() => setViewer({ ...viewer, isOpen: false })}
        />
      )}
    </>
  )
}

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
    <div className="grid animate-swap divide-y divide-line lg:grid-cols-2 lg:divide-x lg:divide-y-0">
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

/** Both results in one panel: halves side by side on wide screens, stacked on narrow ones. */
export const SideBySide = ({ showcase, isPlaying }: SideBySideProps) => {
  const [open, setOpen] = useState<ViewerSide | null>(null)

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
      <div className="grid animate-swap divide-y divide-line lg:grid-cols-2 lg:divide-x lg:divide-y-0">
        <ImageTile
          {...images.before}
          isAfter={false}
          onOpen={() => setOpen('before')}
        />

        <ImageTile
          {...images.after}
          isAfter
          onOpen={() => setOpen('after')}
        />
      </div>

      {open !== null && (
        <ImageViewer
          title={title}
          side={open}
          before={images.before}
          after={images.after}
          onSide={setOpen}
          onClose={() => setOpen(null)}
        />
      )}
    </>
  )
}

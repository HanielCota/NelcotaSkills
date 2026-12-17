import { useState } from 'react'

import { t } from '#shared/i18n'

import type { ShowcaseView, ViewerSide } from '../showcase.types'
import { ImageTile } from './image-tile'
import { ImageViewer } from './image-viewer'
import { SidePanel } from './side-panel'

type SideBySideProps = {
  showcase: ShowcaseView
}

const TextPair = ({ showcase }: SideBySideProps) => {
  return (
    <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_1px_minmax(0,1fr)] lg:gap-8">
      <SidePanel
        side={showcase.before}
        isAfter={false}
      />

      <div
        aria-hidden="true"
        className="self-stretch bg-border max-lg:hidden"
      />

      <SidePanel
        side={showcase.after}
        isAfter
      />
    </div>
  )
}

/** Both results at once: side by side on wide screens, one above the other on narrow ones. */
export const SideBySide = ({ showcase }: SideBySideProps) => {
  const [open, setOpen] = useState<ViewerSide | null>(null)

  const { before, after, title } = showcase

  if (before.kind !== 'image' || after.kind !== 'image') return <TextPair showcase={showcase} />

  const images = {
    before: { src: before.src, alt: t('showcase.beforeImage', { title }) },
    after: { src: after.src, alt: t('showcase.afterImage', { title }) },
  }

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_1px_minmax(0,1fr)]">
      <ImageTile
        {...images.before}
        isAfter={false}
        onOpen={() => setOpen('before')}
      />

      <div
        aria-hidden="true"
        className="self-stretch bg-border max-lg:hidden"
      />

      <ImageTile
        {...images.after}
        isAfter
        onOpen={() => setOpen('after')}
      />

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
    </div>
  )
}

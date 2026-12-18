import type { MediaSize } from '#contract'
import { t } from '#shared/i18n'
import { dialogCommand, Icon } from '#shared/ui'

import { useViewerKeys } from '../hooks/use-viewer-keys'
import type { ViewerSide } from '../showcase.types'
import { VIEWER_SIZES } from './media-sizes'

type ViewerImage = {
  src: string
  srcSet: string | null
  alt: string
  size: MediaSize | null
}

type ImageViewerProps = {
  /** The dialog's id, which the image tiles open it by. */
  id: string
  title: string
  side: ViewerSide
  before: ViewerImage
  after: ViewerImage
  onSide: (side: ViewerSide) => void
}

const SIDES: readonly ViewerSide[] = ['before', 'after']

const SideSwitch = ({ side, onSide }: Pick<ImageViewerProps, 'side' | 'onSide'>) => {
  return (
    <fieldset className="flex gap-1 rounded-pill border border-border bg-card p-1">
      <legend className="sr-only">{t('showcase.viewerSides')}</legend>

      {SIDES.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={option === side}
          onClick={() => onSide(option)}
          className="h-8 press rounded-pill px-3.5 text-note text-text-muted hover:text-text aria-pressed:bg-tint aria-pressed:text-text data-[after=true]:aria-pressed:text-mint"
          data-after={option === 'after'}
        >
          {t(option === 'after' ? 'showcase.with' : 'showcase.without')}
        </button>
      ))}
    </fieldset>
  )
}

const CloseButton = ({ id }: Pick<ImageViewerProps, 'id'>) => {
  return (
    <button
      type="button"
      {...dialogCommand(id, 'close')}
      aria-label={t('showcase.close')}
      className="grid size-10 press place-items-center rounded-full border border-border bg-card text-text hover:border-border-strong"
    >
      <Icon
        name="close"
        className="size-4"
      />
    </button>
  )
}

/**
 * Both screenshots in one large modal dialog on this page. The browser opens and closes it
 * (command buttons, Escape, a click on the backdrop); the switch or the arrow keys flip between
 * the two in place, so the difference shows without moving the eyes.
 */
export const ImageViewer = ({ id, title, side, before, after, onSide }: ImageViewerProps) => {
  const image = side === 'after' ? after : before

  const ref = useViewerKeys(onSide)

  return (
    <dialog
      ref={ref}
      id={id}
      aria-label={title}
      closedby="any"
      className="m-auto max-h-none max-w-none dialog-pop bg-transparent p-0 text-text backdrop:bg-bg/85 backdrop:backdrop-blur-sm"
    >
      <div className="flex w-[min(94vw,80rem)] flex-col gap-3 p-1">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SideSwitch
            side={side}
            onSide={onSide}
          />

          <p className="text-note text-text-muted max-sm:hidden">{t('showcase.viewerHint')}</p>

          <CloseButton id={id} />
        </div>

        <img
          src={image.src}
          srcSet={image.srcSet ?? undefined}
          sizes={image.srcSet === null ? undefined : VIEWER_SIZES}
          alt={image.alt}
          width={image.size?.width}
          height={image.size?.height}
          decoding="async"
          className="max-h-[82dvh] w-full rounded-field object-contain"
        />
      </div>
    </dialog>
  )
}

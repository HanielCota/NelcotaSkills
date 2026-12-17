import { t } from '#shared/i18n'
import { Icon } from '#shared/ui'

import { useModal } from '../hooks/use-modal'
import type { ViewerSide } from '../showcase.types'

type ViewerImage = {
  src: string
  alt: string
}

type ImageViewerProps = {
  title: string
  side: ViewerSide
  before: ViewerImage
  after: ViewerImage
  onSide: (side: ViewerSide) => void
  onClose: () => void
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
          className="h-8 rounded-pill px-3.5 text-note text-text-muted transition-colors hover:text-text aria-pressed:bg-primary/8 aria-pressed:text-text data-[after=true]:aria-pressed:text-mint"
          data-after={option === 'after'}
        >
          {t(option === 'after' ? 'showcase.with' : 'showcase.without')}
        </button>
      ))}
    </fieldset>
  )
}

const CloseButton = ({ onClose }: Pick<ImageViewerProps, 'onClose'>) => {
  return (
    <button
      type="button"
      onClick={onClose}
      aria-label={t('showcase.close')}
      className="grid size-10 place-items-center rounded-full border border-border bg-card text-text transition-colors hover:border-border-strong"
    >
      <Icon
        name="close"
        className="size-4"
      />
    </button>
  )
}

/**
 * Both screenshots in one large frame on this page. The switch or the arrow keys flip
 * between them in place, so the difference shows without moving the eyes.
 */
export const ImageViewer = ({
  title,
  side,
  before,
  after,
  onSide,
  onClose,
}: ImageViewerProps) => {
  const image = side === 'after' ? after : before

  const ref = useModal(onSide)

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onClose={onClose}
      className="m-auto max-h-none max-w-none bg-transparent p-0 text-text backdrop:bg-bg/85 backdrop:backdrop-blur-sm"
    >
      <div className="flex w-[min(94vw,80rem)] flex-col gap-3 p-1">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SideSwitch
            side={side}
            onSide={onSide}
          />

          <p className="text-note text-text-muted max-sm:hidden">{t('showcase.viewerHint')}</p>

          <CloseButton onClose={onClose} />
        </div>

        <img
          src={image.src}
          alt={image.alt}
          className={`max-h-[82dvh] w-full rounded-window border bg-card object-contain ${side === 'after' ? 'border-mint/50' : 'border-border'}`}
        />
      </div>
    </dialog>
  )
}

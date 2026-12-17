import { t } from '#shared/i18n'
import { Icon } from '#shared/ui'

import { AnswerCard } from './answer-card'

type ImageTileProps = {
  src: string
  alt: string
  isAfter: boolean
  onOpen: () => void
}

/** One answer as a screenshot. A click opens it large on this page. */
export const ImageTile = ({ src, alt, isAfter, onOpen }: ImageTileProps) => {
  return (
    <AnswerCard isAfter={isAfter}>
      <button
        type="button"
        onClick={onOpen}
        aria-label={t('showcase.zoomImage', { label: alt })}
        className="group relative block cursor-zoom-in overflow-hidden rounded-field"
      >
        <img
          src={src}
          alt={alt}
          className="block w-full"
        />

        <span className="absolute right-3 bottom-3 grid size-9 place-items-center rounded-full border border-edge bg-panel text-text transition-opacity pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100 pointer-fine:group-focus-visible:opacity-100">
          <Icon
            name="zoom"
            className="size-4"
          />
        </span>
      </button>
    </AnswerCard>
  )
}

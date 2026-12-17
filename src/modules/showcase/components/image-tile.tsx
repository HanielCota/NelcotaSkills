import { t } from '#shared/i18n'
import { Icon } from '#shared/ui'

type ImageTileProps = {
  src: string
  alt: string
  isAfter: boolean
  onOpen: () => void
}

/** One half of the panel: a labelled screenshot. A click opens it large on this page. */
export const ImageTile = ({ src, alt, isAfter, onOpen }: ImageTileProps) => {
  const label = isAfter ? 'bg-mint/12 text-mint' : 'bg-primary/6 text-text-muted'

  return (
    <figure
      aria-label={t(isAfter ? 'showcase.with' : 'showcase.without')}
      className="flex min-w-0 flex-col gap-3 p-2 sm:p-3"
    >
      <figcaption className={`mt-1 ml-1 w-fit rounded-pill px-2.5 py-1 text-note ${label}`}>
        {t(isAfter ? 'showcase.with' : 'showcase.without')}
      </figcaption>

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

        <span className="absolute right-3 bottom-3 grid size-9 place-items-center rounded-full border border-primary/10 bg-bg/75 text-text opacity-0 backdrop-blur transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
          <Icon
            name="zoom"
            className="size-4"
          />
        </span>
      </button>
    </figure>
  )
}

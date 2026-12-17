import { t } from '#shared/i18n'
import { Icon } from '#shared/ui'

type PanelBarProps = {
  isPlaying: boolean
  onToggle: () => void
  /** Position of the example on screen, counted from 1. */
  current: number
  total: number
}

/** The foot of the panel: pause or resume the examples, and where in the series this one is. */
export const PanelBar = ({ isPlaying, onToggle, current, total }: PanelBarProps) => {
  return (
    <div className="flex h-12 items-center justify-center gap-4 border-t border-line text-label">
      <button
        type="button"
        onClick={onToggle}
        className="inline-flex h-9 items-center gap-2 rounded-button px-2 text-text transition-colors hover:text-mint motion-reduce:hidden"
      >
        <Icon
          name={isPlaying ? 'pause' : 'play'}
          className="size-4"
        />

        {t(isPlaying ? 'showcase.pause' : 'showcase.play')}
      </button>

      <span
        aria-hidden="true"
        className="h-4 w-px bg-line motion-reduce:hidden"
      />

      <span className="text-text-muted tabular-nums">
        {t('showcase.position', { current, total })}
      </span>
    </div>
  )
}

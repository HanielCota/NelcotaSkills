import { t } from '#shared/i18n'
import { Icon } from '#shared/ui'

type PanelControlsProps = {
  isPlaying: boolean
  onToggle: () => void
}

/** Pauses or resumes the examples taking turns on their own. */
export const PanelControls = ({ isPlaying, onToggle }: PanelControlsProps) => {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="inline-flex h-9 items-center gap-1.5 rounded-pill px-3 text-note text-text-muted transition-colors hover:text-text motion-reduce:hidden"
    >
      <Icon
        name={isPlaying ? 'pause' : 'play'}
        className="size-3.5"
      />

      {t(isPlaying ? 'showcase.pause' : 'showcase.play')}
    </button>
  )
}

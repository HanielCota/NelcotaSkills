import { DownloadButton } from '#modules/download'
import { t } from '#shared/i18n'

type DownloadBarProps = {
  name: string
  totals: string
  /** Shown only while no other download button is in view. */
  isVisible: boolean
}

/** A small bar at the foot of the screen, so the download is one click away anywhere on the page. */
export const DownloadBar = ({ name, totals, isVisible }: DownloadBarProps) => {
  const state = isVisible
    ? 'translate-y-0 opacity-100'
    : 'pointer-events-none translate-y-4 opacity-0'

  return (
    <aside
      aria-label={t('skill.barLabel')}
      inert={!isVisible}
      className={`fixed inset-x-0 bottom-4 z-30 flex justify-center px-4 transition duration-300 ${state}`}
    >
      <div className="flex max-w-full items-center gap-4 rounded-pill border border-line bg-panel/90 py-1.5 pr-1.5 pl-5 shadow-[0_12px_32px_-12px_var(--color-bg)] backdrop-blur-xl">
        <div className="min-w-0">
          <p className="truncate font-mono text-label text-text">{name}</p>

          <p className="text-note text-text-muted max-sm:hidden">{totals}</p>
        </div>

        <DownloadButton name={name} />
      </div>
    </aside>
  )
}

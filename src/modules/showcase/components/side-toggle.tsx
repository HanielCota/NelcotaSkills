import { t } from '#shared/i18n'

export type Side = 'before' | 'after'

type SideToggleProps = {
  value: Side
  onChange: (side: Side) => void
}

const OPTIONS = [
  { side: 'before', label: 'showcase.without' },
  { side: 'after', label: 'showcase.with' },
] as const

/** Picks the visible result on small screens. Desktop shows both side by side. */
export const SideToggle = ({ value, onChange }: SideToggleProps) => {
  return (
    <fieldset className="inline-flex w-fit rounded-field border border-border-strong bg-surface p-1 lg:hidden">
      <legend className="sr-only">{t('showcase.sideChoice')}</legend>

      {OPTIONS.map((option) => {
        const isActive = option.side === value
        const activeTone =
          option.side === 'after' ? 'bg-mint text-on-primary' : 'bg-border text-text'

        return (
          <button
            key={option.side}
            type="button"
            aria-pressed={isActive}
            onClick={() => onChange(option.side)}
            className={`rounded-button px-3 py-1.5 text-label transition-colors ${isActive ? activeTone : 'text-text-muted hover:text-text'}`}
          >
            {t(option.label)}
          </button>
        )
      })}
    </fieldset>
  )
}

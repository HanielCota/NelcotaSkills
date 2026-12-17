import { t } from '#shared/i18n'

import type { ShowcaseView } from '../showcase.types'

type ExamplePickerProps = {
  showcases: readonly ShowcaseView[]
  value: string
  onChange: (slug: string) => void
}

/** Switches between examples. One example needs no picker, only its title. */
export const ExamplePicker = ({ showcases, value, onChange }: ExamplePickerProps) => {
  if (showcases.length === 1) {
    return <h3 className="text-subtitle text-text">{showcases[0]?.title}</h3>
  }

  return (
    <fieldset className="flex flex-wrap gap-2">
      <legend className="sr-only">{t('showcase.examples')}</legend>

      {showcases.map((showcase) => (
        <button
          key={showcase.slug}
          type="button"
          aria-pressed={showcase.slug === value}
          onClick={() => onChange(showcase.slug)}
          className="rounded-button border border-border-strong px-3 py-1.5 text-label text-text-muted transition-colors hover:text-text aria-pressed:border-mint/50 aria-pressed:bg-mint/10 aria-pressed:text-mint"
        >
          {showcase.title}
        </button>
      ))}
    </fieldset>
  )
}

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
    <fieldset className="flex w-fit max-w-full flex-wrap gap-1 rounded-field border border-border bg-card p-1">
      <legend className="sr-only">{t('showcase.examples')}</legend>

      {showcases.map((showcase) => (
        <button
          key={showcase.slug}
          type="button"
          aria-pressed={showcase.slug === value}
          onClick={() => onChange(showcase.slug)}
          className="h-8 rounded-button px-3 text-note text-text-muted transition-colors hover:text-text aria-pressed:bg-primary/8 aria-pressed:text-text"
        >
          {showcase.title}
        </button>
      ))}
    </fieldset>
  )
}

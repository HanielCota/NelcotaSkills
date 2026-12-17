import { t } from '#shared/i18n'

import type { ShowcaseView } from '../showcase.types'

type ExamplePickerProps = {
  showcases: readonly ShowcaseView[]
  value: string
  onChange: (slug: string) => void
}

/** Switches between examples as plain text tabs. One example needs no picker, only its title. */
export const ExamplePicker = ({ showcases, value, onChange }: ExamplePickerProps) => {
  if (showcases.length === 1) {
    return <h3 className="pb-4 text-label text-text">{showcases[0]?.title}</h3>
  }

  return (
    <fieldset className="flex flex-wrap gap-x-7">
      <legend className="sr-only">{t('showcase.examples')}</legend>

      {showcases.map((showcase) => (
        <button
          key={showcase.slug}
          type="button"
          aria-pressed={showcase.slug === value}
          onClick={() => onChange(showcase.slug)}
          className="-mb-px h-11 border-b border-transparent text-label text-text-muted transition-colors hover:text-text aria-pressed:border-text aria-pressed:text-text"
        >
          {showcase.title}
        </button>
      ))}
    </fieldset>
  )
}

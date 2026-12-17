import { t } from '#shared/i18n'

import type { ShowcaseView } from '../showcase.types'

type ExamplePickerProps = {
  showcases: readonly ShowcaseView[]
  value: string
  onChange: (slug: string) => void
  /** Whether the examples are taking turns on their own. */
  isPlaying: boolean
  /** Called when the current example has had its time on screen. */
  onDone: () => void
}

type ProgressProps = {
  isPlaying: boolean
  onDone: () => void
}

/**
 * The current tab's underline fills up while its example is on screen, then hands over. It holds
 * while paused or while the pointer rests on the section; without motion it is simply full.
 */
const Progress = ({ isPlaying, onDone }: ProgressProps) => {
  const state = isPlaying ? '' : '[animation-play-state:paused]'

  return (
    <span
      aria-hidden="true"
      onAnimationEnd={onDone}
      className={`absolute inset-x-0 -bottom-px h-px origin-left animate-progress bg-text group-hover/showcase:[animation-play-state:paused] motion-reduce:animate-none ${state}`}
    />
  )
}

/** Switches between examples as plain text tabs. One example needs no picker, only its title. */
export const ExamplePicker = ({
  showcases,
  value,
  onChange,
  isPlaying,
  onDone,
}: ExamplePickerProps) => {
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
          className="relative -mb-px h-11 text-label text-text-muted transition-colors hover:text-text aria-pressed:text-text"
        >
          {showcase.title}

          {showcase.slug === value && (
            <Progress
              isPlaying={isPlaying}
              onDone={onDone}
            />
          )}
        </button>
      ))}
    </fieldset>
  )
}

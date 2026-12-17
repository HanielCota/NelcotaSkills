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
 * The current pill's underline fills up while its example is on screen, then hands over. It holds
 * while paused or while the pointer rests on the section; without motion it is simply full.
 */
const Progress = ({ isPlaying, onDone }: ProgressProps) => {
  const state = isPlaying ? '' : '[animation-play-state:paused]'

  return (
    <span
      aria-hidden="true"
      onAnimationEnd={onDone}
      className={`absolute inset-x-0 bottom-0 h-0.5 origin-left animate-progress bg-mint/70 group-hover/showcase:[animation-play-state:paused] motion-reduce:animate-none ${state}`}
    />
  )
}

/** The examples as pills above the conversation. One example needs no picker, only its title. */
export const ExamplePicker = ({
  showcases,
  value,
  onChange,
  isPlaying,
  onDone,
}: ExamplePickerProps) => {
  if (showcases.length === 1) {
    return <h3 className="flex h-9 items-center text-label text-text">{showcases[0]?.title}</h3>
  }

  return (
    <fieldset className="flex min-w-0 scrollbar-none gap-1.5 max-sm:w-full max-sm:overflow-x-auto sm:flex-wrap sm:justify-center">
      <legend className="sr-only">{t('showcase.examples')}</legend>

      {showcases.map((showcase) => (
        <button
          key={showcase.slug}
          type="button"
          aria-pressed={showcase.slug === value}
          onClick={() => onChange(showcase.slug)}
          className="relative h-9 shrink-0 overflow-hidden rounded-pill border border-primary/14 bg-bg/40 px-3.5 text-label whitespace-nowrap text-text-muted transition-colors hover:text-text aria-pressed:border-mint/55 aria-pressed:bg-mint/8 aria-pressed:text-text"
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

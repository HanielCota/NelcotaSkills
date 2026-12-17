import { t, type TranslationKey } from '#shared/i18n'
import { Icon, SectionHeading } from '#shared/ui'

import { useTabs } from '../hooks/use-tabs'
import { InstallWindow, STEP_COUNT } from './install-window'

type Step = {
  title: TranslationKey
  body: TranslationKey
}

const STEPS: readonly Step[] = [
  { title: 'howTo.step1Title', body: 'howTo.step1Body' },
  { title: 'howTo.step2Title', body: 'howTo.step2Body' },
  { title: 'howTo.step3Title', body: 'howTo.step3Body' },
]

const stepTabId = (index: number) => `install-step-${index + 1}`

type StepMarkerProps = {
  number: number
  isDone: boolean
}

/** The step number, or a check once the visitor has moved past it. */
const StepMarker = ({ number, isDone }: StepMarkerProps) => {
  if (isDone) {
    return (
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-mint/40 text-mint">
        <Icon
          name="check"
          className="size-4"
        />
      </span>
    )
  }

  return (
    <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border-strong font-mono text-note text-text-muted transition-colors group-aria-selected:border-mint group-aria-selected:bg-mint group-aria-selected:text-bg">
      {number}
    </span>
  )
}

type StepListProps = {
  tabs: ReturnType<typeof useTabs>
}

/** The steps as vertical tabs: picking one plays its scene in the window. */
const StepList = ({ tabs }: StepListProps) => {
  return (
    <div
      role="tablist"
      aria-label={t('howTo.stepsLabel')}
      aria-orientation="vertical"
      className="flex flex-col gap-1"
    >
      {STEPS.map((step, index) => (
        <button
          key={step.title}
          ref={tabs.register(index)}
          id={stepTabId(index)}
          type="button"
          role="tab"
          aria-selected={index === tabs.selected}
          aria-controls="install-stage"
          tabIndex={index === tabs.selected ? 0 : -1}
          onClick={() => tabs.setSelected(index)}
          onKeyDown={tabs.onKeyDown}
          className="group flex w-full gap-4 rounded-card p-4 text-left transition-colors hover:bg-primary/3 aria-selected:bg-primary/5"
        >
          <StepMarker
            number={index + 1}
            isDone={index < tabs.selected}
          />

          <span className="flex flex-col pt-1">
            <span className="text-headline text-text">{t(step.title)}</span>

            <span className="mt-1.5 hidden text-body text-text/60 transition-colors group-aria-selected:block group-aria-selected:text-text/80 lg:block">
              {t(step.body)}
            </span>
          </span>
        </button>
      ))}
    </div>
  )
}

export const HowTo = () => {
  const tabs = useTabs(STEP_COUNT)

  return (
    <section
      id="como-usar"
      aria-labelledby="how-to-title"
      className="mx-auto max-w-page scroll-mt-24 px-6 pt-32"
    >
      <SectionHeading
        id="how-to-title"
        title={t('howTo.title')}
        hint={t('howTo.hint')}
      />

      <div className="mt-12 reveal rounded-frame border border-primary/12 bg-primary/4 p-2 shadow-[0_24px_80px_-32px_var(--color-bg)] backdrop-blur-md">
        <div className="grid gap-6 rounded-window border border-border bg-card/95 p-3 sm:p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-8">
          <StepList tabs={tabs} />

          <div
            id="install-stage"
            role="tabpanel"
            aria-labelledby={stepTabId(tabs.selected)}
            className="min-w-0"
          >
            <InstallWindow
              step={tabs.selected}
              onStepChange={tabs.setSelected}
            />
          </div>
        </div>
      </div>
    </section>
  )
}

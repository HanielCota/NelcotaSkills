import { t, type TranslationKey } from '#shared/i18n'
import { SectionHeading } from '#shared/ui'

import { InstallWindow } from './install-window'

type Step = {
  title: TranslationKey
  body: TranslationKey
}

const STEPS: readonly Step[] = [
  { title: 'howTo.step1Title', body: 'howTo.step1Body' },
  { title: 'howTo.step2Title', body: 'howTo.step2Body' },
  { title: 'howTo.step3Title', body: 'howTo.step3Body' },
]

type StepItemProps = {
  step: Step
  number: number
}

/** A numbered step, joined to the next one by a thin line. */
const StepItem = ({ step, number }: StepItemProps) => {
  return (
    <li className="relative flex reveal gap-5 pb-10 last:pb-0">
      <span
        aria-hidden="true"
        className="absolute top-10 bottom-2 left-4 w-px bg-border in-[li:last-child]:hidden"
      />

      <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-mint/30 bg-mint/8 font-mono text-note text-mint">
        {number}
      </span>

      <div className="pt-1">
        <h3 className="text-headline text-text">{t(step.title)}</h3>

        <p className="mt-2 max-w-md text-body text-text/75">{t(step.body)}</p>
      </div>
    </li>
  )
}

export const HowTo = () => {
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

      <div className="mt-12 rounded-frame border border-primary/12 bg-primary/4 p-2 shadow-[0_24px_80px_-32px_var(--color-bg)] backdrop-blur-md">
        <div className="grid items-center gap-10 rounded-window border border-border bg-card/95 p-6 sm:p-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:gap-14">
          <ol>
            {STEPS.map((step, index) => (
              <StepItem
                key={step.title}
                step={step}
                number={index + 1}
              />
            ))}
          </ol>

          <div className="min-w-0 reveal">
            <InstallWindow />
          </div>
        </div>
      </div>
    </section>
  )
}

import { t, type TranslationKey } from '#shared/i18n'
import { SectionHeading } from '#shared/ui'

type Step = {
  title: TranslationKey
  body: TranslationKey
  code?: TranslationKey
}

const STEPS: readonly Step[] = [
  { title: 'howTo.step1Title', body: 'howTo.step1Body' },
  { title: 'howTo.step2Title', body: 'howTo.step2Body', code: 'howTo.step2Code' },
  { title: 'howTo.step3Title', body: 'howTo.step3Body' },
]

type StepCardProps = {
  step: Step
  number: number
}

const StepCard = ({ step, number }: StepCardProps) => {
  return (
    <li className="flex reveal flex-col rounded-card border border-border bg-card p-6">
      <span className="font-mono text-note text-mint">{t('howTo.stepLabel', { number })}</span>

      <h3 className="mt-4 text-subtitle text-text">{t(step.title)}</h3>

      <p className="mt-2 text-body text-text-muted">{t(step.body)}</p>

      {step.code !== undefined && (
        <code className="mt-5 block overflow-x-auto rounded-field border border-border bg-surface px-3 py-2 font-mono text-note text-text">
          {t(step.code)}
        </code>
      )}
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
        lead={t('howTo.lead')}
        tail={t('howTo.tail')}
        hint={t('howTo.hint')}
      />

      <ol className="mt-12 grid gap-4 md:grid-cols-3">
        {STEPS.map((step, index) => (
          <StepCard
            key={step.title}
            step={step}
            number={index + 1}
          />
        ))}
      </ol>
    </section>
  )
}

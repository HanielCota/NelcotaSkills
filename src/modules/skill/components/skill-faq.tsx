import { t, type TranslationKey } from '#shared/i18n'
import { SectionHeading } from '#shared/ui'

const QUESTIONS: readonly (readonly [TranslationKey, TranslationKey])[] = [
  ['skill.faqWhatQuestion', 'skill.faqWhatAnswer'],
  ['skill.faqCodeQuestion', 'skill.faqCodeAnswer'],
  ['skill.faqNameQuestion', 'skill.faqNameAnswer'],
  ['skill.faqEditedQuestion', 'skill.faqEditedAnswer'],
]

/** The questions someone who never used a skill asks, as cards already open: nothing to click. */
export const SkillFaq = () => {
  return (
    <section
      aria-labelledby="faq-title"
      className="flex flex-col gap-12"
    >
      <SectionHeading
        id="faq-title"
        title={t('skill.faqTitle')}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {QUESTIONS.map(([question, answer]) => (
          <article
            key={question}
            className="flex flex-col gap-3 rounded-card border border-line bg-surface p-6"
          >
            <h3 className="text-headline text-text">{t(question)}</h3>

            <p className="text-body text-text-muted">{t(answer)}</p>
          </article>
        ))}
      </div>
    </section>
  )
}

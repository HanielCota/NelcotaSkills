import { t, type TranslationKey } from '#shared/i18n'

const QUESTIONS: readonly (readonly [TranslationKey, TranslationKey])[] = [
  ['skill.faqWhatQuestion', 'skill.faqWhatAnswer'],
  ['skill.faqCodeQuestion', 'skill.faqCodeAnswer'],
  ['skill.faqNameQuestion', 'skill.faqNameAnswer'],
  ['skill.faqEditedQuestion', 'skill.faqEditedAnswer'],
]

/** The questions someone who never used a skill asks before installing one. */
export const SkillFaq = () => {
  return (
    <section
      aria-labelledby="faq-title"
      className="flex flex-col gap-6"
    >
      <h2
        id="faq-title"
        className="text-heading text-text"
      >
        {t('skill.faqTitle')}
      </h2>

      <div className="grid gap-x-12 md:grid-cols-2">
        {QUESTIONS.map(([question, answer]) => (
          <div
            key={question}
            className="flex flex-col gap-2 border-t border-line py-6"
          >
            <h3 className="text-headline text-text">{t(question)}</h3>

            <p className="text-body text-text-muted">{t(answer)}</p>
          </div>
        ))}
      </div>
    </section>
  )
}

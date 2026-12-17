import { t } from '#shared/i18n'
import { Icon, TrustedHtml } from '#shared/ui'

type SkillInstructionsProps = {
  html: string
}

/** SKILL.md as a document window. */
export const SkillInstructions = ({ html }: SkillInstructionsProps) => {
  return (
    <section
      aria-labelledby="instructions-title"
      className="min-w-0 overflow-hidden rounded-window border border-border bg-surface"
    >
      <div className="flex items-center gap-2 border-b border-border px-5 py-3">
        <Icon
          name="file"
          className="size-4 text-text-muted"
        />

        <h2
          id="instructions-title"
          className="font-mono text-note text-text"
        >
          {t('skill.instructionsTitle')}
        </h2>

        <p className="ml-auto hidden text-note text-text-muted sm:block">
          {t('skill.instructionsHint')}
        </p>
      </div>

      <TrustedHtml
        html={html}
        className="markdown px-5 py-6 sm:px-8 sm:py-8"
      />
    </section>
  )
}

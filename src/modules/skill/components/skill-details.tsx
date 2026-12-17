import { t } from '#shared/i18n'
import { TrustedHtml } from '#shared/ui'

import type { SkillDetail } from '../skill.types'
import { FileList } from './file-list'

type SkillDetailsProps = {
  skill: SkillDetail
  hasShowcase: boolean
}

type IntroProps = {
  hasShowcase: boolean
}

const Intro = ({ hasShowcase }: IntroProps) => {
  return (
    <div className="flex flex-col gap-3">
      <h2
        id="details-title"
        className="text-subtitle text-text"
      >
        {t('skill.detailsTitle')}
      </h2>

      <p className="text-body text-text-muted">{t('skill.detailsHint')}</p>

      {hasShowcase && (
        <p className="text-note text-text-muted">{t('skill.filesHintShowcase')}</p>
      )}
    </div>
  )
}

type InstructionsProps = {
  html: string
}

/**
 * The whole SKILL.md behind a native disclosure. It is in the page from the start, folded, so the
 * browser's find-in-page and search engines reach it; the browser handles opening and closing.
 */
const Instructions = ({ html }: InstructionsProps) => {
  return (
    <details className="group border-t border-line">
      <summary className="mt-6 w-fit list-none text-label text-mint underline underline-offset-4 transition-colors hover:text-text [&::-webkit-details-marker]:hidden">
        <span className="group-open:hidden">{t('skill.instructionsMore')}</span>

        <span className="hidden group-open:inline">{t('skill.instructionsLess')}</span>
      </summary>

      <TrustedHtml
        html={html}
        className="markdown max-w-3xl py-8"
      />
    </details>
  )
}

/** The last stop, for whoever wants to look inside: the files at a glance, the SKILL.md on request. */
export const SkillDetails = ({ skill, hasShowcase }: SkillDetailsProps) => {
  return (
    <section
      aria-labelledby="details-title"
      className="flex flex-col gap-10"
    >
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)] lg:gap-20">
        <Intro hasShowcase={hasShowcase} />

        <FileList files={skill.files} />
      </div>

      <Instructions html={skill.html} />
    </section>
  )
}

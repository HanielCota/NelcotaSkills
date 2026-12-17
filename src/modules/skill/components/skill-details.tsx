import { t } from '#shared/i18n'

import type { SkillDetail } from '../skill.types'
import { FileList } from './file-list'
import { SkillInstructions } from './skill-instructions'

type SkillDetailsProps = {
  skill: SkillDetail
  hasShowcase: boolean
}

/** The last stop, for whoever wants to look inside before installing. */
export const SkillDetails = ({ skill, hasShowcase }: SkillDetailsProps) => {
  return (
    <section
      aria-labelledby="details-title"
      className="flex flex-col gap-10"
    >
      <div className="flex max-w-2xl flex-col gap-3">
        <h2
          id="details-title"
          className="text-heading text-text"
        >
          {t('skill.detailsTitle')}
        </h2>

        <p className="text-body text-text-muted">{t('skill.detailsHint')}</p>
      </div>

      <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:gap-16">
        <SkillInstructions html={skill.html} />

        <FileList
          files={skill.files}
          hasShowcase={hasShowcase}
        />
      </div>
    </section>
  )
}

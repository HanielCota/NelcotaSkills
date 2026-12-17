import { useState } from 'react'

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
  isReading: boolean
  onToggle: () => void
}

const Intro = ({ hasShowcase, isReading, onToggle }: IntroProps) => {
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

      <button
        type="button"
        aria-expanded={isReading}
        aria-controls="skill-instructions"
        onClick={onToggle}
        className="mt-1 w-fit text-label text-mint underline underline-offset-4 transition-colors hover:text-text"
      >
        {t(isReading ? 'skill.instructionsLess' : 'skill.instructionsMore')}
      </button>
    </div>
  )
}

/** The last stop, for whoever wants to look inside: the files at a glance, the SKILL.md on request. */
export const SkillDetails = ({ skill, hasShowcase }: SkillDetailsProps) => {
  const [isReading, setIsReading] = useState(false)

  return (
    <section
      aria-labelledby="details-title"
      className="flex flex-col gap-10"
    >
      <div className="grid reveal gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)] lg:gap-20">
        <Intro
          hasShowcase={hasShowcase}
          isReading={isReading}
          onToggle={() => setIsReading(!isReading)}
        />

        <FileList files={skill.files} />
      </div>

      <div
        id="skill-instructions"
        hidden={!isReading}
        className="border-t border-line"
      >
        {isReading && (
          <TrustedHtml
            html={skill.html}
            className="markdown max-w-3xl py-8"
          />
        )}
      </div>
    </section>
  )
}

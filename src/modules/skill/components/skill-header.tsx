import type { RefCallback } from 'react'

import { DownloadButton } from '#modules/download'
import { t } from '#shared/i18n'
import { scrollToSection } from '#shared/motion'

import { skillTotals } from '../skill.service'
import type { SkillDetail } from '../skill.types'
import { SkillDescription } from './skill-description'

type SkillHeaderProps = {
  skill: SkillDetail
  /** Watches the download button, so a bar can take over once it scrolls away. */
  actionsRef: RefCallback<HTMLDivElement>
}

type SummaryProps = {
  skill: SkillDetail
}

/** The skill's own plain line when it has one, else its description, which folds when long. */
const Summary = ({ skill }: SummaryProps) => {
  if (skill.summary === null) return <SkillDescription text={skill.description} />

  return <p className="max-w-2xl text-body text-text-soft sm:text-subtitle">{skill.summary}</p>
}

/**
 * What the skill does in plain words, over the photo, with the download right under it. The
 * conversation that proves it sits just below, still on the photo.
 */
export const SkillHeader = ({ skill, actionsRef }: SkillHeaderProps) => {
  return (
    <header className="mx-auto flex max-w-4xl flex-col items-center gap-5 px-3 pt-30 pb-14 text-center sm:px-2 sm:pt-36">
      {/* The skill card's title morphs into this pill, so the pill stays out of the rise below. */}
      <p
        className="max-w-full rounded-pill border border-line bg-scrim px-3 py-1.5 font-mono text-note wrap-break-word text-text"
        style={{ viewTransitionName: `skill-${skill.name}` }}
      >
        {skill.name}
      </p>

      <div className="flex animate-rise flex-col items-center gap-5">
        <h1 className="text-title text-balance text-text">
          {skill.headline ?? t('skill.headline')}
        </h1>

        <Summary skill={skill} />

        <div
          ref={actionsRef}
          className="mt-2 flex flex-col items-center gap-2.5"
        >
          <div className="flex flex-wrap justify-center gap-3">
            <DownloadButton name={skill.name} />

            <a
              href="#instalar"
              onClick={(event) => {
                if (scrollToSection('instalar')) event.preventDefault()
              }}
              className="inline-flex h-button press items-center rounded-button border border-line bg-scrim px-3.5 text-button text-text hover:border-text-muted"
            >
              {t('skill.installLink')}
            </a>
          </div>

          <p className="text-note text-text-soft">{skillTotals(skill)}</p>
        </div>
      </div>
    </header>
  )
}

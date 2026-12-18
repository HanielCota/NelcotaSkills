import type { RefCallback } from 'react'

import { installCommand } from '#contract'
import { InstallCommand } from '#modules/install'
import { t } from '#shared/i18n'

import { skillTotals } from '../skill.service'
import type { SkillDetail } from '../skill.types'
import { SkillDescription } from './skill-description'

type SkillHeaderProps = {
  skill: SkillDetail
  /** Watches the install command, so a bar can take over once it scrolls away. */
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
 * What the skill does in plain words, over the photo, with the install command right under it. The
 * conversation that proves it sits just below, still on the photo.
 */
export const SkillHeader = ({ skill, actionsRef }: SkillHeaderProps) => {
  return (
    <header className="mx-auto flex max-w-4xl flex-col items-center gap-5 pt-30 pb-14 text-center sm:pt-36">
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
          className="mt-2 flex w-full max-w-2xl flex-col items-center gap-3"
        >
          <InstallCommand command={installCommand(skill.name)} />

          <p className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-note text-text-soft">
            {skillTotals(skill)}

            <a
              href="#instalar"
              className="text-mint underline underline-offset-4 transition-colors hover:text-text"
            >
              {t('skill.installLink')}
            </a>
          </p>
        </div>
      </div>
    </header>
  )
}

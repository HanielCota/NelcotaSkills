import { Link } from '@tanstack/react-router'
import { ViewTransition } from 'react'

import { DownloadButton, formatSize } from '#modules/download'
import { t } from '#shared/i18n'
import { HeroBackdrop, Icon } from '#shared/ui'

import type { SkillDetail } from '../skill.types'
import { SkillDescription } from './skill-description'

type SkillHeaderProps = {
  skill: SkillDetail
}

const totals = (skill: SkillDetail) => {
  const size = formatSize(skill.totalSize)

  if (skill.files.length === 1) return t('skill.totalOne', { size })

  return t('skill.total', { count: skill.files.length, size })
}

/** The skill's own hero, built like the home page's: centered over the garden. */
export const SkillHeader = ({ skill }: SkillHeaderProps) => {
  return (
    <header className="relative isolate -mx-6 flex min-h-[max(34rem,36vw)] flex-col items-center justify-center px-6 pt-28 pb-20 text-center">
      <HeroBackdrop fit="section" />

      <Link
        to="/"
        hash="skills"
        activeOptions={{ includeHash: true }}
        className="inline-flex animate-rise items-center gap-2 rounded-pill border border-primary/10 bg-bg/40 px-3.5 py-1.5 text-note text-text backdrop-blur transition-colors hover:border-primary/25"
      >
        <Icon
          name="back"
          className="size-3.5"
        />

        {t('skill.back')}
      </Link>

      <ViewTransition name={`skill-${skill.name}`}>
        <h1 className="mt-7 max-w-4xl animate-rise font-mono text-heading wrap-break-word text-text [animation-delay:80ms] sm:text-title">
          {skill.name}
        </h1>
      </ViewTransition>

      <div className="max-w-2xl animate-rise [animation-delay:160ms]">
        <SkillDescription text={skill.description} />
      </div>

      <div className="mt-9 flex animate-rise flex-col items-center gap-3 [animation-delay:240ms]">
        <DownloadButton name={skill.name} />

        <p className="text-note text-text/75">{totals(skill)}</p>
      </div>
    </header>
  )
}

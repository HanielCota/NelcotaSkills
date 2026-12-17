import { Link } from '@tanstack/react-router'
import { ViewTransition } from 'react'

import { DownloadButton, formatSize } from '#modules/download'
import { t } from '#shared/i18n'
import { HeroBackdrop, Icon } from '#shared/ui'

import type { SkillDetail } from '../skill.types'

type SkillHeaderProps = {
  skill: SkillDetail
}

const totals = (skill: SkillDetail) => {
  const size = formatSize(skill.totalSize)

  if (skill.files.length === 1) return t('skill.totalOne', { size })

  return t('skill.total', { count: skill.files.length, size })
}

export const SkillHeader = ({ skill }: SkillHeaderProps) => {
  return (
    <header className="relative isolate -mx-6 px-6 pt-36 pb-16 sm:pt-44">
      <HeroBackdrop />

      <div className="mx-auto flex max-w-page flex-col gap-8">
        <Link
          to="/"
          hash="skills"
          className="inline-flex w-fit items-center gap-2 rounded-button text-label text-text/80 transition-colors hover:text-text"
        >
          <Icon
            name="back"
            className="size-4"
          />

          {t('skill.back')}
        </Link>

        <div className="flex flex-col gap-8">
          <div className="max-w-2xl">
            <ViewTransition name={`skill-${skill.name}`}>
              <h1 className="font-mono text-title wrap-break-word text-text">{skill.name}</h1>
            </ViewTransition>

            <p className="mt-5 text-body text-text/80">{skill.description}</p>
          </div>

          <div className="flex flex-col items-start gap-3">
            <DownloadButton name={skill.name} />

            <p className="flex items-center gap-1.5 text-note text-text/80">
              <Icon
                name="zip"
                className="size-4"
              />

              {totals(skill)}
            </p>
          </div>
        </div>
      </div>
    </header>
  )
}

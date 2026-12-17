import { Link } from '@tanstack/react-router'
import { ViewTransition } from 'react'

import { t } from '#shared/i18n'
import { HeroBackdrop, Icon } from '#shared/ui'

import type { SkillDetail } from '../skill.types'
import { DownloadPanel } from './download-panel'
import { SkillDescription } from './skill-description'

type SkillHeaderProps = {
  skill: SkillDetail
}

export const SkillHeader = ({ skill }: SkillHeaderProps) => {
  return (
    <header className="relative isolate -mx-6 px-6 pt-32 pb-20 sm:pt-40">
      <HeroBackdrop fit="section" />

      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 -z-10 h-full bg-card/55 lg:bg-transparent lg:bg-linear-to-r lg:from-card/85 lg:via-card/45 lg:to-transparent"
      />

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

        <div className="grid items-end gap-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="max-w-2xl">
            <ViewTransition name={`skill-${skill.name}`}>
              <h1 className="font-mono text-heading wrap-break-word text-text sm:text-title">
                {skill.name}
              </h1>
            </ViewTransition>

            <SkillDescription text={skill.description} />
          </div>

          <DownloadPanel skill={skill} />
        </div>
      </div>
    </header>
  )
}

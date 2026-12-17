import { Link } from '@tanstack/react-router'
import { ViewTransition } from 'react'

import { t } from '#shared/i18n'
import { FeatureCard, GlassWindow, Icon } from '#shared/ui'

import type { SkillSummary } from '../catalog.types'

type SkillCardProps = {
  skill: SkillSummary
  isWide?: boolean
}

const countMoreFiles = (count: number) => {
  if (count === 1) return t('catalog.moreFilesOne')

  return t('catalog.moreFilesOther', { count })
}

/** The skill folder as the card picture: what lands in the agent's skills folder. */
const FolderPicture = ({ skill }: SkillCardProps) => {
  const otherFiles = skill.fileCount - 1

  return (
    <GlassWindow className="flex flex-col gap-2.5 font-mono text-note">
      <span className="flex items-center gap-2 text-text">
        <Icon
          name="folder"
          className="size-4 shrink-0 text-mint"
        />

        <span className="truncate">{t('catalog.folderName', { name: skill.name })}</span>
      </span>

      <span className="flex items-center gap-2 pl-6 text-text/80">
        <Icon
          name="file"
          className="size-4 shrink-0"
        />

        {t('catalog.skillFile')}
      </span>

      {otherFiles > 0 && (
        <span className="pl-6 text-text-muted">{countMoreFiles(otherFiles)}</span>
      )}
    </GlassWindow>
  )
}

const Meta = ({ skill }: SkillCardProps) => {
  return (
    <div className="mt-5 flex items-center justify-between gap-3 text-note text-text-muted">
      <span>
        {skill.showcaseCount > 0 && (
          <span className="rounded-pill border border-mint/30 bg-mint/10 px-2.5 py-0.5 text-mint">
            {t('catalog.showcase')}
          </span>
        )}
      </span>

      <span className="flex items-center gap-1.5 transition-colors group-hover:text-text">
        {t('catalog.viewSkill')}

        <Icon
          name="arrow"
          className="size-4 transition-transform group-hover:translate-x-1"
        />
      </span>
    </div>
  )
}

export const SkillCard = ({ skill, isWide = false }: SkillCardProps) => {
  return (
    <FeatureCard
      art={<FolderPicture skill={skill} />}
      isWide={isWide}
    >
      <ViewTransition name={`skill-${skill.name}`}>
        <h3 className="font-mono text-headline text-text">
          <Link
            to="/skills/$name"
            params={{ name: skill.name }}
            aria-label={t('catalog.openSkill', { name: skill.name })}
            className="after:absolute after:inset-0 after:rounded-window focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-mint"
          >
            {skill.name}
          </Link>
        </h3>
      </ViewTransition>

      <p className="mt-2 line-clamp-3 grow text-body text-text-muted md:grow-0">
        {skill.description}
      </p>

      <Meta skill={skill} />
    </FeatureCard>
  )
}

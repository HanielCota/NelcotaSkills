import { Link } from '@tanstack/react-router'
import { ViewTransition } from 'react'

import { t } from '#shared/i18n'
import { Icon } from '#shared/ui'

import type { SkillSummary } from '../catalog.types'

type SkillCardProps = {
  skill: SkillSummary
}

const countFiles = (count: number) => {
  if (count === 1) return t('catalog.filesOne')

  return t('catalog.filesOther', { count })
}

export const SkillCard = ({ skill }: SkillCardProps) => {
  const hasShowcase = skill.showcaseCount > 0

  return (
    <article className="group relative flex h-full flex-col rounded-card border border-border bg-card p-6 transition-colors hover:border-border-strong hover:bg-surface">
      <ViewTransition name={`skill-${skill.name}`}>
        <h3 className="font-mono text-subtitle tracking-tight text-text">
          <Link
            to="/skills/$name"
            params={{ name: skill.name }}
            aria-label={t('catalog.openSkill', { name: skill.name })}
            className="after:absolute after:inset-0 after:rounded-card focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-mint"
          >
            {skill.name}
          </Link>
        </h3>
      </ViewTransition>

      <p className="mt-3 line-clamp-3 grow text-body text-text-muted">{skill.description}</p>

      <div className="mt-6 flex items-center justify-between gap-3 text-note text-text-muted">
        <span className="flex items-center gap-3">
          <span>{countFiles(skill.fileCount)}</span>

          {hasShowcase && (
            <span className="rounded-pill border border-mint/30 bg-mint/10 px-2.5 py-0.5 text-mint">
              {t('catalog.showcase')}
            </span>
          )}
        </span>

        <Icon
          name="arrow"
          className="size-4 transition-transform group-hover:translate-x-1 group-hover:text-text"
        />
      </div>
    </article>
  )
}

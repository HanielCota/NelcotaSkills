import { Link } from '@tanstack/react-router'
import { ViewTransition } from 'react'

import { t } from '#shared/i18n'
import { FeatureCard, GlassWindow, Icon } from '#shared/ui'

import type { SkillSummary } from '../catalog.types'

type SkillCardProps = {
  skill: SkillSummary
}

const countFiles = (count: number) => {
  if (count === 1) return t('catalog.filesOne')

  return t('catalog.filesOther', { count })
}

/** The skill's own frontmatter, shown as the card picture. */
const Frontmatter = ({ skill }: SkillCardProps) => {
  return (
    <GlassWindow className="font-mono text-note leading-6 text-text/70">
      <span className="block">{t('preview.fence')}</span>

      <span className="block truncate text-text">
        {t('preview.nameField', { value: skill.name })}
      </span>

      <span className="line-clamp-3 text-text/80">
        {t('preview.descriptionField', { value: skill.description })}
      </span>

      <span className="block">{t('preview.fence')}</span>
    </GlassWindow>
  )
}

const Meta = ({ skill }: SkillCardProps) => {
  return (
    <div className="mt-5 flex items-center justify-between gap-3 text-note text-text-muted">
      <span className="flex items-center gap-3">
        {countFiles(skill.fileCount)}

        {skill.showcaseCount > 0 && (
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
  )
}

export const SkillCard = ({ skill }: SkillCardProps) => {
  return (
    <FeatureCard art={<Frontmatter skill={skill} />}>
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

      <p className="mt-2 line-clamp-2 grow text-body text-text-muted">{skill.description}</p>

      <Meta skill={skill} />
    </FeatureCard>
  )
}

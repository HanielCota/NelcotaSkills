import { Link } from '@tanstack/react-router'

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
    <GlassWindow className="flex flex-col gap-1.5 font-mono text-note">
      <span className="truncate text-mint">
        {t('catalog.folderName', { name: skill.name })}
      </span>

      <span className="pl-4 text-text">{t('catalog.skillFile')}</span>

      {otherFiles > 0 && (
        <span className="pl-4 text-text-muted">{countMoreFiles(otherFiles)}</span>
      )}
    </GlassWindow>
  )
}

const Meta = ({ skill }: SkillCardProps) => {
  return (
    <div className="mt-5 flex h-6.5 items-center justify-between gap-3 text-note text-text-muted">
      <span>
        {skill.showcaseCount > 0 && (
          <span className="rounded-pill border border-mint-edge bg-mint-tint px-2.5 py-0.5 text-mint">
            {t('catalog.showcase')}
          </span>
        )}
      </span>

      <span className="flex items-center gap-1.5 transition-colors group-hover:text-text">
        <span className="text-trim">{t('catalog.viewSkill')}</span>

        <Icon
          name="arrow"
          className="size-4 transition-transform group-hover:translate-x-1"
        />
      </span>
    </div>
  )
}

export const SkillCard = ({ skill, isWide = false }: SkillCardProps) => {
  // Grows in every grid card, so the badge and the link line up at the bottom of a row.
  const descriptionSize = isWide ? 'grow md:grow-0' : 'grow'

  return (
    <FeatureCard
      art={<FolderPicture skill={skill} />}
      isWide={isWide}
    >
      {/* Shares its view transition name with the skill page's name pill, which it morphs into. */}
      <h3
        className="font-mono text-headline text-text"
        style={{ viewTransitionName: `skill-${skill.name}` }}
      >
        <Link
          to="/skills/$name"
          params={{ name: skill.name }}
          viewTransition
          aria-label={t('catalog.openSkill', { name: skill.name })}
          className="after:absolute after:inset-0 after:rounded-window focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-mint"
        >
          {skill.name}
        </Link>
      </h3>

      <p className={`mt-2 line-clamp-3 text-body text-text-muted ${descriptionSize}`}>
        {skill.headline ?? skill.description}
      </p>

      <Meta skill={skill} />
    </FeatureCard>
  )
}

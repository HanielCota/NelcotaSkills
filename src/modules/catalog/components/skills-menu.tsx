import { Link } from '@tanstack/react-router'
import { useId } from 'react'

import { AGENTS, type Agent } from '#modules/install'
import { t } from '#shared/i18n'
import { backgroundOf, HERO_IMAGE } from '#shared/illustration'
import { sectionLink } from '#shared/router'
import { Icon } from '#shared/ui'

import type { SkillsMenuData, SkillSummary } from '../catalog.types'

type SkillsMenuProps = {
  menu: SkillsMenuData
}

type SkillColumnProps = {
  /** Already cut to the few the menu lists. */
  skills: readonly SkillSummary[]
}

type SkillRowProps = {
  skill: SkillSummary
}

type AgentRowProps = {
  agent: Agent
}

type FeaturedCardProps = {
  skill: SkillSummary | null
}

const ROW = 'flex gap-3 rounded-field px-3 py-2.5 transition-colors hover:bg-tint'

const COLUMN_TITLE = 'px-3 pt-1 pb-2 text-label text-text-muted'

const SkillRow = ({ skill }: SkillRowProps) => {
  return (
    <li>
      <Link
        to="/skills/$name"
        params={{ name: skill.name }}
        className={ROW}
      >
        <Icon
          name="folder"
          className="mt-0.5 size-5 shrink-0 text-text-muted"
        />

        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="truncate font-mono text-label text-text">{skill.name}</span>

          <span className="line-clamp-2 text-note text-text-muted">
            {skill.headline ?? skill.description}
          </span>
        </span>
      </Link>
    </li>
  )
}

const SkillColumn = ({ skills }: SkillColumnProps) => {
  const titleId = useId()

  return (
    <div className="flex flex-col">
      <p
        id={titleId}
        className={COLUMN_TITLE}
      >
        {t('app.catalogLink')}
      </p>

      {skills.length === 0 && (
        <p className="px-3 py-2.5 text-note text-text-muted">{t('catalog.countZero')}</p>
      )}

      <ul aria-labelledby={titleId}>
        {skills.map((skill) => (
          <SkillRow
            key={skill.name}
            skill={skill}
          />
        ))}
      </ul>

      <Link
        {...sectionLink('skills')}
        className="mt-auto flex items-center gap-1.5 px-3 pt-3 pb-1 text-note text-text-muted transition-colors hover:text-text"
      >
        <span className="text-trim">{t('catalog.menuAll')}</span>

        <Icon
          name="arrow"
          className="size-4"
        />
      </Link>
    </div>
  )
}

const AgentRow = ({ agent }: AgentRowProps) => {
  return (
    <li>
      <Link
        {...sectionLink('como-usar')}
        aria-label={t(agent.label)}
        className={ROW}
      >
        <img
          src={agent.logo}
          alt=""
          fetchPriority="low"
          className="mt-0.5 size-5 shrink-0"
        />

        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="text-label text-text">{t(agent.label)}</span>

          <span className="truncate font-mono text-note text-text-muted">
            {t(agent.folder)}
          </span>
        </span>
      </Link>
    </li>
  )
}

const AgentColumn = () => {
  const titleId = useId()

  return (
    <div>
      <p
        id={titleId}
        className={COLUMN_TITLE}
      >
        {t('catalog.menuAgents')}
      </p>

      <ul aria-labelledby={titleId}>
        {AGENTS.map((agent) => (
          <AgentRow
            key={agent.id}
            agent={agent}
          />
        ))}
      </ul>
    </div>
  )
}

/** The skill with the most before and after examples, over the garden picture. */
const FeaturedCard = ({ skill }: FeaturedCardProps) => {
  if (skill === null) return null

  return (
    <Link
      to="/skills/$name"
      params={{ name: skill.name }}
      className="group relative isolate flex min-h-72 flex-col justify-end overflow-hidden rounded-card p-5 max-lg:hidden"
    >
      <span
        aria-hidden="true"
        style={backgroundOf(HERO_IMAGE)}
        className="absolute inset-0 -z-10 bg-size-[auto_160%] bg-position-[0%_60%] after:absolute after:inset-0 after:bg-linear-to-t after:from-bg after:via-bg/55 after:to-bg/5"
      />

      {skill.showcaseCount > 0 && (
        <span className="absolute top-5 left-5 rounded-pill bg-primary px-2.5 py-0.5 text-note text-on-primary">
          {t('catalog.showcase')}
        </span>
      )}

      <span className="text-headline text-text">{skill.headline ?? skill.name}</span>

      <span className="mt-2 line-clamp-3 text-note text-text-soft">
        {skill.summary ?? skill.description}
      </span>

      <span className="mt-4 flex items-center gap-1.5 text-button text-text">
        <span className="text-trim">{t('catalog.viewSkill')}</span>

        <Icon
          name="arrow"
          className="size-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
        />
      </span>
    </Link>
  )
}

/** What the Skills item of the navbar drops: the skills, where they install, and one to try. */
export const SkillsMenu = ({ menu }: SkillsMenuProps) => {
  return (
    <div className="grid grid-cols-2 gap-2 lg:grid-cols-[1fr_1fr_18rem]">
      <SkillColumn skills={menu.skills} />

      <AgentColumn />

      <FeaturedCard skill={menu.featured} />
    </div>
  )
}

import { Link } from '@tanstack/react-router'

import { t } from '#shared/i18n'
import { Icon, SectionHeading } from '#shared/ui'

import type { SkillSummary } from '../catalog.types'
import { useSkillSearch } from '../hooks/use-skill-search'
import { EmptyCatalog } from './empty-catalog'
import { NoResults } from './no-results'
import { SearchField } from './search-field'
import { SkillCard } from './skill-card'

type SkillBrowserProps = {
  skills: readonly SkillSummary[]
}

const countResults = (count: number) => {
  if (count === 1) return t('catalog.resultsOne')

  return t('catalog.resultsOther', { count })
}

const SkillGrid = ({ skills }: SkillBrowserProps) => {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {skills.map((skill) => (
        <li
          key={skill.name}
          className="reveal"
        >
          <SkillCard skill={skill} />
        </li>
      ))}
    </ul>
  )
}

export const SkillBrowser = ({ skills }: SkillBrowserProps) => {
  const { query, setQuery, results, isSearching } = useSkillSearch(skills)

  if (skills.length === 0) return <EmptyCatalog />

  const hasResults = results.length > 0

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchField
          value={query}
          onChange={setQuery}
        />

        <p
          className="text-note text-text-muted"
          aria-live="polite"
        >
          {isSearching && countResults(results.length)}
        </p>
      </div>

      {hasResults && <SkillGrid skills={results} />}

      {!hasResults && (
        <NoResults
          query={query}
          onClear={() => setQuery('')}
        />
      )}
    </div>
  )
}

type CatalogSectionProps = SkillBrowserProps

const HowToLink = () => {
  return (
    <Link
      to="/"
      hash="como-usar"
      className="inline-flex w-fit items-center gap-1.5 text-note font-medium text-text transition-colors hover:text-mint"
    >
      {t('catalog.sectionLink')}

      <Icon
        name="external"
        className="size-3.5"
      />
    </Link>
  )
}

export const CatalogSection = ({ skills }: CatalogSectionProps) => {
  return (
    <section
      id="skills"
      aria-labelledby="skills-title"
      className="mx-auto max-w-page scroll-mt-24 px-6 pt-36"
    >
      <SectionHeading
        id="skills-title"
        title={t('catalog.sectionTitle')}
        hint={t('catalog.sectionHint')}
        aside={<HowToLink />}
      />

      <div className="mt-12">
        <SkillBrowser skills={skills} />
      </div>
    </section>
  )
}

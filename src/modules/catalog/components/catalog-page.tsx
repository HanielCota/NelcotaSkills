import { GardenBackdrop } from '#shared/ui'

import type { SkillSummary } from '../catalog.types'
import { CatalogHero } from './catalog-hero'
import { HowTo } from './how-to'
import { CatalogSection } from './skill-browser'

type CatalogPageProps = {
  skills: readonly SkillSummary[]
}

export const CatalogPage = ({ skills }: CatalogPageProps) => {
  return (
    <>
      <CatalogHero
        count={skills.length}
        hasShowcase={skills.some((skill) => skill.showcaseCount > 0)}
      />

      <div className="relative isolate">
        <GardenBackdrop />

        <CatalogSection skills={skills} />

        <HowTo />
      </div>
    </>
  )
}

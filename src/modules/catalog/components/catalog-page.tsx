import { GardenBackdrop } from '#shared/ui'

import type { SkillSummary } from '../catalog.types'
import { CatalogHero } from './catalog-hero'
import { HowTo } from './how-to'
import { CatalogSection } from './skill-browser'
import { WorksWith } from './works-with'

type CatalogPageProps = {
  skills: readonly SkillSummary[]
}

export const CatalogPage = ({ skills }: CatalogPageProps) => {
  return (
    <>
      <CatalogHero count={skills.length} />

      <WorksWith />

      <div className="relative isolate pb-24">
        <GardenBackdrop />

        <CatalogSection skills={skills} />

        <HowTo />
      </div>
    </>
  )
}

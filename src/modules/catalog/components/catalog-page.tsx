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

      <CatalogSection skills={skills} />

      <HowTo />
    </>
  )
}

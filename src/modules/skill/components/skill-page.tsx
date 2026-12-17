import type { ReactNode } from 'react'

import type { SkillDetail } from '../skill.types'
import { FileList } from './file-list'
import { InstallCard } from './install-card'
import { SkillHeader } from './skill-header'
import { SkillInstructions } from './skill-instructions'

type SkillPageProps = {
  skill: SkillDetail
  /** The before and after section, when the skill has one. */
  showcase?: ReactNode
}

export const SkillPage = ({ skill, showcase }: SkillPageProps) => {
  return (
    <article className="flex flex-col gap-6 px-6">
      <SkillHeader skill={skill} />

      <div className="mx-auto flex w-full max-w-[calc(var(--container-page)-3rem)] flex-col gap-24 pb-8">
        {showcase}

        <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:gap-16">
          <SkillInstructions html={skill.html} />

          <aside className="flex flex-col gap-12 max-lg:order-first lg:sticky lg:top-24">
            <FileList
              files={skill.files}
              hasShowcase={Boolean(showcase)}
            />

            <InstallCard />
          </aside>
        </div>
      </div>
    </article>
  )
}

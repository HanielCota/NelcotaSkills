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
    <article className="mx-auto flex max-w-page flex-col gap-16 px-6 pt-16 sm:pt-24">
      <SkillHeader skill={skill} />

      {showcase}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <SkillInstructions html={skill.html} />

        <aside className="flex flex-col gap-4 lg:sticky lg:top-24">
          <FileList files={skill.files} />

          <InstallCard />
        </aside>
      </div>
    </article>
  )
}

import type { ReactNode } from 'react'

import { formatSize } from '#modules/download'
import { useOnScreen } from '#shared/motion'
import { HeroBackdrop } from '#shared/ui'

import { skillTotals } from '../skill.service'
import type { SkillDetail } from '../skill.types'
import { DownloadBar } from './download-bar'
import { InstallSteps } from './install-steps'
import { SkillDetails } from './skill-details'
import { SkillFaq } from './skill-faq'
import { SkillHeader } from './skill-header'
import { SkillInvite } from './skill-invite'

type SkillPageProps = {
  skill: SkillDetail
  /** The before and after section, when the skill has one. */
  showcase?: ReactNode
}

/**
 * Ordered by what a newcomer asks: what does it do, does it really work, how do I install it,
 * what if I still have doubts. The promise and its proof share the photo at the top.
 */
export const SkillPage = ({ skill, showcase }: SkillPageProps) => {
  const top = useOnScreen<HTMLDivElement>()
  const install = useOnScreen<HTMLDivElement>()
  const invite = useOnScreen<HTMLElement>()

  const totals = skillTotals(skill)

  return (
    <article className="flex flex-col px-6">
      <div className="relative isolate -mx-6 flex flex-col px-3 pb-8 sm:px-4">
        <HeroBackdrop fit="section" />

        <SkillHeader
          skill={skill}
          actionsRef={top.ref}
        />

        {showcase}
      </div>

      <div className="mx-auto flex w-full max-w-[calc(var(--container-wide)-3rem)] flex-col gap-28 pt-20 pb-8">
        <div ref={install.ref}>
          <InstallSteps
            name={skill.name}
            size={formatSize(skill.totalSize)}
          />
        </div>

        <SkillFaq />

        <SkillInvite
          name={skill.name}
          totals={totals}
          bandRef={invite.ref}
        />

        <SkillDetails
          skill={skill}
          hasShowcase={Boolean(showcase)}
        />
      </div>

      <DownloadBar
        name={skill.name}
        totals={totals}
        isVisible={!top.isOnScreen && !install.isOnScreen && !invite.isOnScreen}
      />
    </article>
  )
}

import { Link } from '@tanstack/react-router'

import { InstallCommand, installCommand } from '#modules/install'
import { t } from '#shared/i18n'
import { sectionLink } from '#shared/ui'

import type { Agent } from './install-agents'

type AgentSceneProps = {
  agent: Agent
}

/** Step 1: what a skill is on disk, and the way to the catalog. */
export const PickScene = () => {
  return (
    <div className="flex flex-col gap-5">
      {/* An outline, not a border: it takes no room, so the text starts on the same line as the button's. */}
      <div className="rounded-field bg-card px-3.5 py-3 font-mono text-note leading-7 outline -outline-offset-1 outline-border">
        <p className="font-sans text-text-muted">{t('howTo.skillFolder')}</p>

        <p className="text-mint">{t('howTo.treeFolder')}</p>

        <p className="pl-4 text-text">{t('howTo.treeFile')}</p>

        <p className="pl-4 text-text-muted">{t('howTo.treeRefs')}</p>
      </div>

      <Link
        {...sectionLink('skills')}
        className="inline-flex h-button w-fit press items-center rounded-button button-primary px-3.5 text-button hover:opacity-90"
      >
        {t('howTo.pickSkill')}
      </Link>
    </div>
  )
}

/** Step 2: the command for the chosen agent, and where the skill lands. */
export const CommandScene = ({ agent }: AgentSceneProps) => {
  return (
    <div className="flex flex-col gap-5">
      <InstallCommand command={installCommand(t('howTo.skillName'), agent.id)} />

      <div className="px-1 font-mono text-note leading-7">
        <p className="text-text-muted">{t(agent.folder)}</p>

        <p className="pl-4 text-mint">{t('howTo.treeFolder')}</p>

        <p className="pl-8 text-text">{t('howTo.treeFile')}</p>
      </div>
    </div>
  )
}

/** Step 3: an ordinary request, and the agent picking the skill on its own. */
export const ChatScene = ({ agent }: AgentSceneProps) => {
  return (
    <div className="flex flex-col gap-4">
      <p className="max-w-80 self-end rounded-field rounded-br-none bg-tint px-3.5 py-2.5 text-note text-text">
        {t('howTo.prompt')}
      </p>

      <div className="flex items-start gap-3">
        <img
          src={agent.logo}
          alt=""
          loading="lazy"
          width={20}
          height={20}
          className="mt-1 size-5 shrink-0"
        />

        <div className="flex flex-col items-start gap-2">
          <p className="inline-flex items-center rounded-pill border border-mint-edge bg-mint-tint px-3 py-1 font-mono text-note text-mint">
            {t('howTo.usingSkill')}
          </p>

          <p className="text-note text-text-muted">{t('howTo.reply')}</p>
        </div>
      </div>
    </div>
  )
}

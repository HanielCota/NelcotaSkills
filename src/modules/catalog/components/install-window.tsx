import { t } from '#shared/i18n'
import { Icon } from '#shared/ui'

import { useTabs } from '../hooks/use-tabs'
import { AGENTS, type Agent } from './install-agents'
import { ChatScene, DownloadScene, FolderScene } from './install-scenes'

export const STEP_COUNT = 3

const agentTabId = (agent: Agent) => `install-tab-${agent.id}`

type AgentTabsProps = {
  selected: number
  onSelect: (index: number) => void
  tabs: ReturnType<typeof useTabs>
}

const AgentTabs = ({ selected, onSelect, tabs }: AgentTabsProps) => {
  return (
    <div
      role="tablist"
      aria-label={t('howTo.agentsLabel')}
      className="flex scrollbar-none gap-1 overflow-x-auto border-b border-primary/8 p-1.5"
    >
      {AGENTS.map((item, index) => (
        <button
          key={item.id}
          ref={tabs.register(index)}
          id={agentTabId(item)}
          type="button"
          role="tab"
          aria-selected={index === selected}
          aria-controls="install-panel"
          tabIndex={index === selected ? 0 : -1}
          onClick={() => onSelect(index)}
          onKeyDown={tabs.onKeyDown}
          className="group inline-flex h-8 shrink-0 items-center gap-2 rounded-field px-3 text-note whitespace-nowrap text-text-muted transition-colors hover:text-text aria-selected:bg-primary/8 aria-selected:text-text"
        >
          <img
            src={item.logo}
            alt=""
            width={16}
            height={16}
            className="size-4 shrink-0 opacity-60 grayscale transition group-hover:opacity-100 group-hover:grayscale-0 group-aria-selected:opacity-100 group-aria-selected:grayscale-0"
          />

          {t(item.label)}
        </button>
      ))}
    </div>
  )
}

type SceneProps = {
  step: number
  agent: Agent
}

const Scene = ({ step, agent }: SceneProps) => {
  if (step === 0) return <DownloadScene />

  if (step === 1) return <FolderScene agent={agent} />

  return <ChatScene agent={agent} />
}

type InstallWindowProps = {
  /** The step on show, from 0. */
  step: number
  onStepChange: (step: number) => void
}

/** The install as it happens on screen, one scene per step, for the chosen agent. */
export const InstallWindow = ({ step, onStepChange }: InstallWindowProps) => {
  const tabs = useTabs(AGENTS.length)

  const agent = AGENTS[tabs.selected]

  if (agent === undefined) return null

  const isLast = step === STEP_COUNT - 1

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-window border border-border-strong bg-surface">
      <AgentTabs
        selected={tabs.selected}
        onSelect={tabs.setSelected}
        tabs={tabs}
      />

      <div
        id="install-panel"
        role="tabpanel"
        aria-labelledby={agentTabId(agent)}
        className="grow px-5 py-6 sm:px-8 sm:py-7"
      >
        <div
          key={step}
          className="animate-rise [animation-duration:420ms]"
        >
          <Scene
            step={step}
            agent={agent}
          />
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-primary/8 px-4 py-3">
        <p className="font-mono text-note text-text-muted">
          {t('howTo.stepCount', { current: step + 1, total: STEP_COUNT })}
        </p>

        <button
          type="button"
          onClick={() => onStepChange(isLast ? 0 : step + 1)}
          className="inline-flex h-8 items-center gap-1.5 rounded-button px-2.5 text-note text-text transition-colors hover:bg-primary/6"
        >
          {t(isLast ? 'howTo.restart' : 'howTo.next')}

          <Icon
            name={isLast ? 'replay' : 'arrow'}
            className="size-4"
          />
        </button>
      </div>
    </div>
  )
}

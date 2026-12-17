import { t, type TranslationKey } from '#shared/i18n'

import { useTabs } from '../hooks/use-tabs'

type Agent = {
  id: string
  label: TranslationKey
  /** The agent's skills folder, or null when skills are uploaded in an app. */
  folder: TranslationKey | null
  /** The official logo, from public/brands. */
  logo: string
}

const AGENTS: readonly Agent[] = [
  {
    id: 'claude-code',
    label: 'howTo.agentClaudeCode',
    folder: 'howTo.folderClaudeCode',
    logo: '/brands/claude.svg',
  },
  {
    id: 'codex',
    label: 'howTo.agentCodex',
    folder: 'howTo.folderCodex',
    logo: '/brands/codex.svg',
  },
  {
    id: 'gemini',
    label: 'howTo.agentGemini',
    folder: 'howTo.folderGemini',
    logo: '/brands/gemini.svg',
  },
  { id: 'claude-app', label: 'howTo.agentClaudeApp', folder: null, logo: '/brands/claude.svg' },
]

type FolderSetupProps = {
  folder: TranslationKey
}

/** The unzip command and the tree it leaves behind. */
const FolderSetup = ({ folder }: FolderSetupProps) => {
  return (
    <div className="font-mono text-note leading-7">
      <p className="text-text">
        <span className="text-text-muted">{t('howTo.shellPrompt')}</span>

        {t('howTo.unzipLine', { folder: t(folder) })}
      </p>

      <p className="mt-4 text-text-muted">{t(folder)}</p>

      <p className="pl-4 text-mint">{t('howTo.treeFolder')}</p>

      <p className="pl-8 text-text">{t('howTo.treeFile')}</p>
    </div>
  )
}

/** Apps take the archive itself, from their settings. */
const AppSetup = () => {
  return (
    <div className="text-note leading-7">
      <p className="font-mono text-text">{t('howTo.appPath')}</p>

      <p className="mt-1 text-text-muted">{t('howTo.appUpload')}</p>
    </div>
  )
}

/** An ordinary request, and the agent picking the skill on its own. */
const AgentReply = () => {
  return (
    <div className="mt-6 flex flex-col items-start gap-3 border-t border-primary/8 pt-6">
      <p className="max-w-72 rounded-field rounded-br-none bg-primary/8 px-3 py-2 text-note text-text">
        {t('howTo.prompt')}
      </p>

      <p className="inline-flex items-center gap-2 rounded-pill border border-mint/30 px-3 py-1 font-mono text-note text-mint">
        <span className="size-1.5 rounded-full bg-mint" />

        {t('howTo.usingSkill')}
      </p>
    </div>
  )
}

const tabId = (agent: Agent) => `install-tab-${agent.id}`

/** One window for the whole install, with a tab for each agent's folder. */
export const InstallWindow = () => {
  const { selected, setSelected, onKeyDown, register } = useTabs(AGENTS.length)

  const agent = AGENTS[selected]

  if (agent === undefined) return null

  return (
    <div className="overflow-hidden rounded-window border border-border-strong bg-surface shadow-[0_24px_80px_-32px_var(--color-bg)] backdrop-blur-md">
      <div
        role="tablist"
        aria-label={t('howTo.agentsLabel')}
        className="flex gap-1 overflow-x-auto border-b border-primary/8 p-1.5"
      >
        {AGENTS.map((item, index) => (
          <button
            key={item.id}
            ref={register(index)}
            id={tabId(item)}
            type="button"
            role="tab"
            aria-selected={index === selected}
            aria-controls="install-panel"
            tabIndex={index === selected ? 0 : -1}
            onClick={() => setSelected(index)}
            onKeyDown={onKeyDown}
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

      <div
        id="install-panel"
        role="tabpanel"
        aria-labelledby={tabId(agent)}
        className="px-6 py-6 sm:px-7"
      >
        {agent.folder === null && <AppSetup />}

        {agent.folder !== null && <FolderSetup folder={agent.folder} />}

        <AgentReply />
      </div>
    </div>
  )
}

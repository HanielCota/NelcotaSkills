import { Link } from '@tanstack/react-router'

import { t, type TranslationKey } from '#shared/i18n'
import { Icon } from '#shared/ui'

import { useCopy } from '../hooks/use-copy'
import type { Agent } from './install-agents'

type AgentSceneProps = {
  agent: Agent
}

/** Step 1: the archive, what is inside it, and the way to the catalog. */
export const DownloadScene = () => {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-field border border-mint/25 bg-mint/8 text-mint">
          <Icon
            name="zip"
            className="size-5"
          />
        </span>

        <p className="font-mono text-label text-text">{t('howTo.zipName')}</p>
      </div>

      <div className="rounded-field border border-border bg-card px-4 py-3 font-mono text-note leading-7">
        <p className="font-sans text-text-muted">{t('howTo.zipContents')}</p>

        <p className="text-mint">{t('howTo.treeFolder')}</p>

        <p className="pl-4 text-text">{t('howTo.treeFile')}</p>

        <p className="pl-4 text-text-muted">{t('howTo.treeRefs')}</p>
      </div>

      <Link
        to="/"
        hash="skills"
        className="inline-flex h-button w-fit items-center gap-2 rounded-button button-primary px-3.5 text-button transition-opacity hover:opacity-90"
      >
        <Icon
          name="download"
          className="size-4"
        />

        {t('howTo.pickSkill')}
      </Link>
    </div>
  )
}

type CommandProps = {
  folder: TranslationKey
}

/** The unzip line for one agent, with a button that copies it. */
const Command = ({ folder }: CommandProps) => {
  const { isCopied, copy } = useCopy()

  const command = t('howTo.unzipFull', { folder: t(folder) })

  return (
    <div className="flex items-start gap-3 rounded-field border border-border bg-card py-2 pr-2 pl-4">
      <code className="min-w-0 grow py-1.5 font-mono text-note leading-6 wrap-break-word text-text">
        <span className="text-text-muted">{t('howTo.shellPrompt')}</span>

        {command}
      </code>

      <button
        type="button"
        aria-label={t(isCopied ? 'howTo.copied' : 'howTo.copy')}
        title={t(isCopied ? 'howTo.copied' : 'howTo.copy')}
        onClick={() => void copy(command)}
        className="flex size-9 shrink-0 items-center justify-center rounded-button border border-border-strong text-text transition-colors hover:bg-primary/6"
      >
        <Icon
          name={isCopied ? 'check' : 'copy'}
          className={isCopied ? 'size-4 text-mint' : 'size-4'}
        />
      </button>

      <span
        aria-live="polite"
        className="sr-only"
      >
        {isCopied && t('howTo.copied')}
      </span>
    </div>
  )
}

/** Step 2: where the folder goes, for the chosen agent. */
export const FolderScene = ({ agent }: AgentSceneProps) => {
  if (agent.folder === null) {
    return (
      <div className="rounded-field border border-border bg-card px-4 py-4 text-note leading-7">
        <p className="font-mono text-text">{t('howTo.appPath')}</p>

        <p className="text-text-muted">{t('howTo.appUpload')}</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-5">
      <Command folder={agent.folder} />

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
      <p className="max-w-80 self-end rounded-field rounded-br-none bg-primary/8 px-3.5 py-2.5 text-note text-text">
        {t('howTo.prompt')}
      </p>

      <div className="flex items-start gap-3">
        <img
          src={agent.logo}
          alt=""
          width={20}
          height={20}
          className="mt-1 size-5 shrink-0"
        />

        <div className="flex flex-col items-start gap-2">
          <p className="inline-flex items-center gap-2 rounded-pill border border-mint/30 bg-mint/6 px-3 py-1 font-mono text-note text-mint">
            <span className="size-1.5 rounded-full bg-mint" />

            {t('howTo.usingSkill')}
          </p>

          <p className="text-note text-text-muted">{t('howTo.reply')}</p>
        </div>
      </div>
    </div>
  )
}

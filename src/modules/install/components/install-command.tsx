import { Fragment } from 'react'

import { t } from '#shared/i18n'
import { Icon } from '#shared/ui'

import { useCopy } from '../hooks/use-copy'
import { commandWords } from '../install.service'

type InstallCommandProps = {
  command: string
}

/** The terminal line that installs a skill, with a button that copies it. */
export const InstallCommand = ({ command }: InstallCommandProps) => {
  const { isCopied, copy } = useCopy()

  const label = t(isCopied ? 'install.copied' : 'install.copy')

  return (
    <div className="flex w-full min-w-0 items-start gap-3 rounded-field border border-border bg-card py-2 pr-2 pl-4 text-left">
      <code className="min-w-0 grow py-1.5 font-mono text-note leading-6 wrap-break-word text-text">
        <span
          aria-hidden="true"
          className="text-text-muted select-none"
        >
          {t('install.shellPrompt')}
        </span>

        {commandWords(command).map(({ key, word }, position) => (
          <Fragment key={key}>
            {position > 0 && ' '}

            <span className="inline-block max-w-full wrap-anywhere">{word}</span>
          </Fragment>
        ))}
      </code>

      <button
        type="button"
        aria-label={label}
        title={label}
        onClick={() => void copy(command)}
        className="flex size-9 shrink-0 press items-center justify-center rounded-button border border-border-strong text-text hover:bg-tint"
      >
        <Icon
          key={isCopied ? 'check' : 'copy'}
          name={isCopied ? 'check' : 'copy'}
          className={isCopied ? 'size-4 animate-pop text-mint' : 'size-4'}
        />
      </button>

      <span
        aria-live="polite"
        className="sr-only"
      >
        {isCopied && t('install.copied')}
      </span>
    </div>
  )
}

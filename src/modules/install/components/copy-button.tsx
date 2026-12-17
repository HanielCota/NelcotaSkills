import { t } from '#shared/i18n'
import { Icon } from '#shared/ui'

import { useCopy } from '../hooks/use-copy'

type CopyButtonProps = {
  command: string
}

/** The install command behind one primary button, for places too narrow to show the whole line. */
export const CopyButton = ({ command }: CopyButtonProps) => {
  const { isCopied, copy } = useCopy()

  return (
    <button
      type="button"
      onClick={() => void copy(command)}
      className="inline-flex h-button shrink-0 press items-center justify-center gap-2 rounded-button button-primary px-3.5 text-button hover:opacity-90"
    >
      <Icon
        key={isCopied ? 'check' : 'copy'}
        name={isCopied ? 'check' : 'copy'}
        className={isCopied ? 'size-4.5 animate-pop' : 'size-4.5'}
      />

      {t(isCopied ? 'install.copied' : 'install.copy')}
    </button>
  )
}

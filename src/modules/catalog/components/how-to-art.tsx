import { t } from '#shared/i18n'
import { GlassWindow, Icon } from '#shared/ui'

/** Step 1: the archive and its download button. */
export const DownloadArt = () => {
  return (
    <GlassWindow className="flex flex-col gap-4">
      <span className="flex items-center gap-2 font-mono text-note text-text">
        <Icon
          name="file"
          className="size-4 text-mint"
        />

        {t('howTo.zipName')}
      </span>

      <span className="inline-flex w-fit items-center gap-2 rounded-pill bg-primary px-4 py-2 text-label font-medium text-on-primary">
        <Icon
          name="download"
          className="size-4"
        />

        {t('download.button')}
      </span>
    </GlassWindow>
  )
}

/** Step 2: unzip into the skills folder. */
export const ExtractArt = () => {
  return (
    <GlassWindow className="font-mono text-note leading-6 text-text/70">
      <span className="block text-text">
        {t('howTo.commandLine', { command: t('howTo.command') })}
      </span>

      <span className="mt-3 block">{t('howTo.treeRoot')}</span>

      <span className="block pl-4 text-mint">{t('howTo.treeFolder')}</span>

      <span className="block pl-8 text-text">{t('howTo.treeFile')}</span>
    </GlassWindow>
  )
}

/** Step 3: an ordinary request, and Claude picking the skill. */
export const AskArt = () => {
  return (
    <GlassWindow className="flex flex-col items-start gap-3">
      <span className="max-w-60 rounded-field rounded-br-none bg-primary/10 px-3 py-2 text-note text-text">
        {t('howTo.prompt')}
      </span>

      <span className="inline-flex items-center gap-2 rounded-pill border border-mint/40 bg-bg/40 px-3 py-1 font-mono text-note text-mint">
        <span className="size-1.5 rounded-full bg-mint" />

        {t('howTo.usingSkill')}
      </span>
    </GlassWindow>
  )
}

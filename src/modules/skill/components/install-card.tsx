import { t } from '#shared/i18n'
import { Icon } from '#shared/ui'

export const InstallCard = () => {
  return (
    <section
      aria-labelledby="install-title"
      className="rounded-card border border-border bg-surface px-5 py-4"
    >
      <h2
        id="install-title"
        className="flex items-center gap-2 text-label text-text"
      >
        <Icon
          name="folder"
          className="size-4 text-mint"
        />

        {t('skill.installTitle')}
      </h2>

      <p className="mt-1 text-note text-text-muted">{t('skill.installHint')}</p>

      <code className="mt-3 block overflow-x-auto rounded-field border border-border bg-card px-3 py-2 font-mono text-note text-mint">
        {t('skill.installPath')}
      </code>
    </section>
  )
}

import { Link } from '@tanstack/react-router'

import { t } from '#shared/i18n'
import { Icon } from '#shared/ui'

/** Where the folder goes once downloaded, with the way to the other agents' folders. */
export const InstallCard = () => {
  return (
    <section
      aria-labelledby="install-title"
      className="rounded-card border border-border bg-surface px-5 py-4"
    >
      <h2
        id="install-title"
        className="text-label text-text"
      >
        {t('skill.installTitle')}
      </h2>

      <p className="mt-1 text-note text-text-muted">{t('skill.installHint')}</p>

      <code className="mt-3 block overflow-x-auto rounded-field border border-border bg-card px-3 py-2 font-mono text-note text-mint">
        {t('skill.installPath')}
      </code>

      <Link
        to="/"
        hash="como-usar"
        activeOptions={{ includeHash: true }}
        className="mt-3 inline-flex items-center gap-1.5 text-note text-text-muted transition-colors hover:text-text"
      >
        {t('skill.otherAgents')}

        <Icon
          name="arrow"
          className="size-3.5"
        />
      </Link>
    </section>
  )
}

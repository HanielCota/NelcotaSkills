import { Link } from '@tanstack/react-router'

import { t } from '#shared/i18n'
import { Icon } from '#shared/ui'

const FolderPreview = () => {
  return (
    <figure className="w-full max-w-md overflow-hidden rounded-window border border-border bg-surface text-left">
      <figcaption className="flex items-center gap-2 border-b border-border px-4 py-3 font-mono text-note text-text-muted">
        <Icon
          name="file"
          className="size-4"
        />

        {t('catalog.emptyPath')}
      </figcaption>

      <pre className="overflow-x-auto px-4 py-4 font-mono text-note text-text">
        <span className="block text-text-muted">{t('catalog.frontmatterFence')}</span>

        <span className="block text-mint">{t('catalog.emptyFrontmatter')}</span>

        <span className="block text-text-muted">{t('catalog.frontmatterFence')}</span>
      </pre>
    </figure>
  )
}

/** Shown when skills/ has nothing yet: it explains the one step that fills the catalog. */
export const EmptyCatalog = () => {
  return (
    <div className="relative flex flex-col items-center gap-10 overflow-hidden rounded-window border border-dashed border-border-strong px-6 py-20 text-center">
      <div
        aria-hidden="true"
        className="absolute inset-x-0 -top-40 mx-auto size-96 rounded-full bg-mint/10 blur-3xl"
      />

      <div className="relative flex max-w-prose flex-col items-center">
        <span className="grid size-14 place-items-center rounded-field border border-border-strong bg-surface text-mint">
          <Icon
            name="folder"
            className="size-6"
          />
        </span>

        <h3 className="mt-6 text-subtitle text-text">{t('catalog.emptyTitle')}</h3>

        <p className="mt-3 text-body text-text-muted">{t('catalog.emptyHint')}</p>
      </div>

      <FolderPreview />

      <Link
        to="/"
        hash="como-usar"
        className="relative inline-flex h-button items-center gap-2 rounded-pill border border-border-strong px-6 text-button text-text transition-colors hover:bg-surface"
      >
        {t('catalog.emptyAction')}

        <Icon
          name="arrow"
          className="size-4"
        />
      </Link>
    </div>
  )
}

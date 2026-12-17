import { Link } from '@tanstack/react-router'

import { t } from '#shared/i18n'
import { GlassWindow, Icon } from '#shared/ui'

const FolderPreview = () => {
  return (
    <GlassWindow className="font-mono text-label leading-7 text-text/70">
      <span className="flex items-center gap-2 text-text">
        <Icon
          name="file"
          className="size-4"
        />

        {t('catalog.emptyPath')}
      </span>

      <span className="mt-3 block">{t('catalog.frontmatterFence')}</span>

      <span className="block whitespace-pre-wrap text-text">
        {t('catalog.emptyFrontmatter')}
      </span>

      <span className="block">{t('catalog.frontmatterFence')}</span>
    </GlassWindow>
  )
}

/** Shown when skills/ has nothing yet: it explains the one step that fills the catalog. */
export const EmptyCatalog = () => {
  return (
    <div className="grid overflow-hidden rounded-window border border-border bg-surface p-2 md:grid-cols-2">
      <div
        aria-hidden="true"
        className="art min-h-64 rounded-field pt-8 pl-8"
      >
        <FolderPreview />
      </div>

      <div className="flex flex-col justify-center px-6 py-10 md:px-10">
        <h3 className="text-headline text-text">{t('catalog.emptyTitle')}</h3>

        <p className="mt-3 text-body text-text-muted">{t('catalog.emptyHint')}</p>

        <Link
          to="/"
          hash="como-usar"
          className="mt-8 inline-flex w-fit items-center gap-2 text-label font-medium text-text transition-colors hover:text-mint"
        >
          {t('catalog.emptyAction')}

          <Icon
            name="arrow"
            className="size-4"
          />
        </Link>
      </div>
    </div>
  )
}

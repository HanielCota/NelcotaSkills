import { t } from '#shared/i18n'

import { Logo } from './logo'

export const SiteFooter = () => {
  return (
    <footer className="mt-36 border-t border-border">
      <div className="mx-auto flex max-w-page flex-col gap-4 px-6 py-10 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-center gap-2 text-label font-medium text-text">
          <Logo className="size-4" />

          {t('app.name')}
        </p>

        <p className="text-note text-text-muted">{t('app.footerNote')}</p>
      </div>
    </footer>
  )
}

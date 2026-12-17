import { Link } from '@tanstack/react-router'

import { t } from '#shared/i18n'

import { Logo } from './logo'

export const SiteHeader = () => {
  return (
    <header className="fixed inset-x-0 top-3 z-40 px-4">
      <div className="mx-auto flex h-12 max-w-4xl items-center justify-between gap-4 rounded-nav border border-primary/8 bg-panel/70 pr-1.5 pl-4 shadow-[0_8px_24px_-10px_var(--color-bg)] backdrop-blur-xl backdrop-saturate-150">
        <Link
          to="/"
          className="flex items-center gap-2 rounded-field text-label font-medium tracking-tight text-text"
          aria-label={t('app.home')}
        >
          <Logo className="size-5" />

          {t('app.name')}
        </Link>

        <nav
          aria-label={t('app.primaryNavigation')}
          className="flex items-center gap-1"
        >
          <Link
            to="/"
            hash="como-usar"
            className="hidden rounded-button px-3 py-2 text-label text-text-muted transition-colors hover:text-text sm:block"
          >
            {t('app.howToLink')}
          </Link>

          <Link
            to="/"
            hash="skills"
            className="inline-flex h-9 items-center rounded-button button-primary px-3.5 text-button transition-opacity hover:opacity-90"
          >
            {t('app.catalogLink')}
          </Link>
        </nav>
      </div>
    </header>
  )
}

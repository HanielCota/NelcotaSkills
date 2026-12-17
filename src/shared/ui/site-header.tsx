import { Link } from '@tanstack/react-router'

import { t } from '#shared/i18n'

import { Logo } from './logo'

export const SiteHeader = () => {
  return (
    <header className="sticky top-0 z-40 px-4 pt-3">
      <div className="mx-auto flex h-14 max-w-page items-center justify-between gap-4 rounded-pill border border-border bg-panel/80 pr-2 pl-5 backdrop-blur-xl">
        <Link
          to="/"
          className="flex items-center gap-2.5 rounded-pill text-label text-text"
          aria-label={t('app.home')}
        >
          <Logo className="size-5" />

          <span className="font-medium tracking-tight">{t('app.name')}</span>
        </Link>

        <nav aria-label={t('app.primaryNavigation')}>
          <ul className="flex items-center gap-1">
            <li>
              <Link
                to="/"
                hash="como-usar"
                className="hidden rounded-pill px-4 py-2 text-label text-text-muted transition-colors hover:text-text sm:block"
              >
                {t('app.howToLink')}
              </Link>
            </li>

            <li>
              <Link
                to="/"
                hash="skills"
                className="block rounded-pill bg-primary px-4 py-2 text-label font-medium text-on-primary transition-opacity hover:opacity-90"
              >
                {t('app.catalogLink')}
              </Link>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  )
}

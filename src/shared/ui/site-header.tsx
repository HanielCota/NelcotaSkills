import { Link } from '@tanstack/react-router'

import { t } from '#shared/i18n'

import { Logo } from './logo'

const NavLinks = () => {
  return (
    <ul className="flex items-center gap-0.5 sm:gap-1">
      <li>
        <Link
          to="/"
          hash="skills"
          className="flex h-8.5 items-center rounded-field px-2.5 text-label text-text/80 transition-colors hover:bg-primary/6 hover:text-text sm:px-3"
        >
          {t('app.catalogLink')}
        </Link>
      </li>

      <li>
        <Link
          to="/"
          hash="como-usar"
          className="flex h-8.5 items-center rounded-field px-2.5 text-label text-text/80 transition-colors hover:bg-primary/6 hover:text-text sm:px-3"
        >
          {t('app.howToLink')}
        </Link>
      </li>
    </ul>
  )
}

/** A wide clear row at the top of the page that settles into a floating bar on scroll. */
export const SiteHeader = () => {
  return (
    <header className="fixed inset-x-0 top-0 z-40 px-4">
      <nav
        aria-label={t('app.primaryNavigation')}
        className="mx-auto nav-bar flex h-14 items-center justify-between gap-2 rounded-nav border px-3 sm:grid sm:grid-cols-[1fr_auto_1fr]"
      >
        <Link
          to="/"
          className="flex w-fit items-center gap-2 rounded-field px-1 text-body font-semibold tracking-tight text-text"
        >
          <Logo className="size-5" />

          {t('app.name')}
        </Link>

        <NavLinks />

        <Link
          to="/"
          hash="skills"
          className="col-start-3 hidden h-8.5 items-center justify-self-end rounded-button button-primary px-3.5 text-button transition-opacity hover:opacity-90 sm:inline-flex"
        >
          {t('app.navAction')}
        </Link>
      </nav>
    </header>
  )
}

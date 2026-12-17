import { Link } from '@tanstack/react-router'

import { t } from '#shared/i18n'

import { Logo } from './logo'

const NavLinks = () => {
  return (
    <ul className="hidden items-center gap-1 md:flex">
      <li>
        <Link
          to="/"
          hash="skills"
          className="flex h-8.5 items-center rounded-field px-3 text-label text-text/80 transition-colors hover:bg-primary/6 hover:text-text"
        >
          {t('app.catalogLink')}
        </Link>
      </li>

      <li>
        <Link
          to="/"
          hash="como-usar"
          className="flex h-8.5 items-center rounded-field px-3 text-label text-text/80 transition-colors hover:bg-primary/6 hover:text-text"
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
        className="mx-auto nav-bar grid h-14 grid-cols-[1fr_auto_1fr] items-center rounded-nav border px-3"
      >
        <Link
          to="/"
          aria-label={t('app.home')}
          className="flex w-fit items-center gap-2 rounded-field px-1 text-body font-semibold tracking-tight text-text"
        >
          <Logo className="size-5" />

          {t('app.name')}
        </Link>

        <NavLinks />

        <Link
          to="/"
          hash="skills"
          className="col-start-3 inline-flex h-8.5 items-center justify-self-end rounded-button button-primary px-3.5 text-button transition-opacity hover:opacity-90"
        >
          {t('app.navAction')}
        </Link>
      </nav>
    </header>
  )
}

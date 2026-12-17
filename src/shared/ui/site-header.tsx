import { Link, useLocation } from '@tanstack/react-router'

import { t, type TranslationKey } from '#shared/i18n'

import { Logo } from './logo'
import { useActiveSection } from './use-active-section'

type Section = {
  id: string
  label: TranslationKey
}

const SECTIONS: readonly Section[] = [
  { id: 'skills', label: 'app.catalogLink' },
  { id: 'como-usar', label: 'app.howToLink' },
]

const SECTION_IDS = SECTIONS.map((section) => section.id)

const NavLinks = () => {
  const { pathname } = useLocation()
  const active = useActiveSection(SECTION_IDS, pathname)

  return (
    <ul className="flex items-center gap-0.5">
      {SECTIONS.map((section) => (
        <li key={section.id}>
          <a
            href={`/#${section.id}`}
            aria-current={active === section.id ? 'location' : undefined}
            className="flex h-8 items-center rounded-pill px-3 text-label text-text/70 transition-colors hover:text-text aria-[current=location]:bg-primary/8 aria-[current=location]:text-text"
          >
            {t(section.label)}
          </a>
        </li>
      ))}
    </ul>
  )
}

/** A compact glass bar that floats over every page, with the current section marked. */
export const SiteHeader = () => {
  return (
    <header className="pointer-events-none fixed inset-x-0 top-3 z-40 px-3 sm:top-4">
      <nav
        aria-label={t('app.primaryNavigation')}
        className="pointer-events-auto mx-auto flex h-12 max-w-3xl items-center justify-between gap-2 rounded-pill border border-primary/10 bg-panel/70 pr-1.5 pl-4 shadow-[0_12px_32px_-16px_var(--color-bg)] backdrop-blur-xl backdrop-saturate-150"
      >
        <Link
          to="/"
          className="flex shrink-0 items-center gap-2 rounded-pill text-label font-semibold tracking-tight text-text"
        >
          <Logo className="size-5" />

          <span className="max-[360px]:sr-only">{t('app.name')}</span>
        </Link>

        <NavLinks />

        <Link
          to="/"
          hash="skills"
          activeOptions={{ includeHash: true }}
          className="hidden h-9 shrink-0 items-center rounded-pill button-primary px-4 text-button transition-opacity hover:opacity-90 sm:inline-flex"
        >
          {t('app.navAction')}
        </Link>
      </nav>
    </header>
  )
}

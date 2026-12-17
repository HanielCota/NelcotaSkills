import { Link, useLocation } from '@tanstack/react-router'
import type { MouseEvent } from 'react'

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

const MENU_ID = 'site-menu'

const DIVIDER = 'border-primary/16'

const Brand = () => {
  return (
    <Link
      to="/"
      className="flex shrink-0 items-center gap-2 text-label font-semibold tracking-tight text-text"
    >
      <Logo className="size-5" />

      {t('app.name')}
    </Link>
  )
}

/** One cell per section, split by hairlines. The current one is underlined on the bar's lower line. */
const NavLinks = () => {
  const { pathname } = useLocation()
  const active = useActiveSection(SECTION_IDS, pathname)

  return (
    <ul className="flex h-full max-sm:hidden">
      {SECTIONS.map((section) => (
        <li
          key={section.id}
          className={`border-r ${DIVIDER}`}
        >
          <a
            href={`/#${section.id}`}
            aria-current={active === section.id ? 'location' : undefined}
            className="relative flex h-full items-center px-6 text-label text-text/70 transition-colors after:absolute after:inset-x-6 after:-bottom-px after:h-px after:bg-transparent hover:text-text aria-[current=location]:text-text aria-[current=location]:after:bg-text"
          >
            {t(section.label)}
          </a>
        </li>
      ))}
    </ul>
  )
}

const closeMenu = (event: MouseEvent<HTMLElement>) => {
  event.currentTarget.closest<HTMLElement>('[popover]')?.hidePopover()
}

const MenuRows = () => {
  return (
    <ul className="flex flex-col">
      {SECTIONS.map((section, index) => (
        <li
          key={section.id}
          className="border-b border-border"
        >
          <a
            href={`/#${section.id}`}
            onClick={closeMenu}
            className="flex h-18 items-center justify-between text-subtitle text-text"
          >
            {t(section.label)}

            <span className="font-mono text-note text-text-muted">
              {String(index + 1).padStart(2, '0')}
            </span>
          </a>
        </li>
      ))}
    </ul>
  )
}

/** The phone menu: a native popover over the whole screen, one large row per section. */
const PhoneMenu = () => {
  return (
    <div
      id={MENU_ID}
      popover="auto"
      aria-label={t('app.primaryNavigation')}
      className="fixed inset-0 m-0 size-full max-h-none max-w-none border-0 bg-panel p-0 text-text"
    >
      <div className="flex h-full flex-col px-4 pb-6">
        <div className={`flex h-14 items-stretch border-b ${DIVIDER}`}>
          <div className="flex grow items-center">
            <Brand />
          </div>

          <button
            type="button"
            popoverTarget={MENU_ID}
            popoverTargetAction="hide"
            className={`border-l ${DIVIDER} pl-5 text-label text-text`}
          >
            {t('app.closeMenu')}
          </button>
        </div>

        <MenuRows />

        <Link
          to="/"
          hash="skills"
          activeOptions={{ includeHash: true }}
          onClick={closeMenu}
          className="mt-auto flex h-11 items-center justify-center rounded-button button-primary text-button"
        >
          {t('app.navAction')}
        </Link>
      </div>
    </div>
  )
}

/** A full-width bar split into cells by hairlines. Clear over the photo, filled once the page scrolls. */
export const SiteHeader = () => {
  return (
    <header className={`fixed inset-x-0 top-0 z-40 nav-surface border-b ${DIVIDER}`}>
      <nav
        aria-label={t('app.primaryNavigation')}
        className="mx-auto flex h-14 max-w-page items-stretch px-4 sm:px-6"
      >
        <div
          className={`flex items-center border-r ${DIVIDER} pr-6 max-sm:grow max-sm:border-r-0`}
        >
          <Brand />
        </div>

        <NavLinks />

        <div className={`ml-auto flex items-center border-l ${DIVIDER} pl-6 max-sm:hidden`}>
          <Link
            to="/"
            hash="skills"
            activeOptions={{ includeHash: true }}
            className="inline-flex h-button items-center rounded-button button-primary px-4 text-button transition-opacity hover:opacity-90"
          >
            {t('app.navAction')}
          </Link>
        </div>

        <button
          type="button"
          popoverTarget={MENU_ID}
          className={`border-l ${DIVIDER} pl-5 text-label text-text sm:hidden`}
        >
          {t('app.menu')}
        </button>
      </nav>

      <PhoneMenu />
    </header>
  )
}

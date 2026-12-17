import { Link, useRouterState } from '@tanstack/react-router'
import type { MouseEvent, ReactNode } from 'react'

import { t, type TranslationKey } from '#shared/i18n'

import { dialogCommand } from './dialog-command'
import { Logo } from './logo'
import { NavMenu } from './nav-menu'
import { type HomeSection, sectionLink } from './section-link'
import { useActiveSection } from './use-active-section'
import { usePageWidth } from './use-page-width'

type Section = {
  id: HomeSection
  label: TranslationKey
}

const SECTIONS: readonly Section[] = [
  { id: 'skills', label: 'app.catalogLink' },
  { id: 'como-usar', label: 'app.howToLink' },
]

const SECTION_IDS = SECTIONS.map((section) => section.id)

const MENU_ID = 'site-menu'

const DIVIDER = 'border-line'

/** Closes the phone menu when the click came from inside it; the link itself does the rest. */
const closeMenu = (event: MouseEvent<HTMLElement>) => {
  event.currentTarget.closest('dialog')?.close()
}

/** The root's scroll-behavior makes it glide, or jump for visitors who asked for less motion. */
const scrollToTop = () => {
  window.scrollTo({ top: 0 })
}

/**
 * The logo leads home. On the home page it glides back to the top instead of doing nothing, and
 * drops a section from the address; the router stays out of that scroll, which would jump.
 */
const Brand = () => {
  const isHome = useRouterState({ select: (state) => state.location.pathname === '/' })

  const onClick = (event: MouseEvent<HTMLElement>) => {
    closeMenu(event)

    if (isHome) scrollToTop()
  }

  return (
    <Link
      to="/"
      resetScroll={!isHome}
      onClick={onClick}
      className="flex shrink-0 items-center gap-2.5 text-body font-semibold tracking-tight text-text"
    >
      <Logo className="size-6" />

      {t('app.name')}
    </Link>
  )
}

type MenuSlotProps = {
  /** What the Skills item drops under the bar. Without it, Skills is a plain link. */
  menu?: ReactNode
}

type NavItemProps = MenuSlotProps & {
  section: Section
  active: string | null
}

const NavItem = ({ section, active, menu }: NavItemProps) => {
  const isActive = active === section.id

  if (section.id === 'skills' && menu !== undefined) {
    return (
      <NavMenu
        label={t(section.label)}
        isActive={isActive}
      >
        {menu}
      </NavMenu>
    )
  }

  return (
    <li>
      <Link
        {...sectionLink(section.id)}
        data-active={isActive || undefined}
        className="relative flex h-full items-center px-3.5 text-body font-normal text-text-soft transition-colors after:absolute after:inset-x-3.5 after:-bottom-px after:h-px after:bg-transparent after:transition-colors hover:text-text data-active:text-text data-active:after:bg-text"
      >
        {t(section.label)}
      </Link>
    </li>
  )
}

/** One item per section. The current one is underlined at the foot of the bar. */
const NavLinks = ({ menu }: MenuSlotProps) => {
  // The page the router has finished loading: its sections are in the document by then.
  const pathname = useRouterState({
    select: (state) => state.resolvedLocation?.pathname ?? state.location.pathname,
  })
  const active = useActiveSection(SECTION_IDS, pathname)

  return (
    <ul className="flex h-full max-sm:hidden">
      {SECTIONS.map((section) => (
        <NavItem
          key={section.id}
          section={section}
          active={active}
          menu={menu}
        />
      ))}
    </ul>
  )
}

const MenuRows = () => {
  return (
    <ul className="flex flex-col">
      {SECTIONS.map((section, index) => (
        <li
          key={section.id}
          className={`border-b ${DIVIDER}`}
        >
          <Link
            {...sectionLink(section.id)}
            onClick={closeMenu}
            className="flex h-18 items-center justify-between text-subtitle text-text transition-colors active:text-text-muted"
          >
            {t(section.label)}

            <span className="font-mono text-note text-text-muted">
              {String(index + 1).padStart(2, '0')}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

/**
 * The phone menu: a modal dialog over the whole screen, one large row per section. Modal, so the
 * page hidden behind it is inert and the focus stays in the menu; the browser closes it on Escape.
 */
const PhoneMenu = () => {
  return (
    <dialog
      id={MENU_ID}
      aria-label={t('app.menu')}
      closedby="any"
      className="fixed inset-0 m-0 size-full max-h-none max-w-none border-0 bg-panel p-0 text-text dialog-fade"
    >
      <nav
        aria-label={t('app.primaryNavigation')}
        className="flex h-full flex-col px-6 pb-6"
      >
        <div className={`flex h-16 items-stretch border-b ${DIVIDER}`}>
          <div className="flex grow items-center">
            <Brand />
          </div>

          <button
            type="button"
            {...dialogCommand(MENU_ID, 'close')}
            className="-mr-2 px-2 text-label text-text transition-colors active:text-text-muted"
          >
            {t('app.closeMenu')}
          </button>
        </div>

        <MenuRows />

        <Link
          {...sectionLink('skills')}
          onClick={closeMenu}
          className="mt-auto flex h-11 press items-center justify-center rounded-button button-primary text-button"
        >
          {t('app.navAction')}
        </Link>
      </nav>
    </dialog>
  )
}

/**
 * A full-width bar lined up with the content column. Clear over the photo, filled once the
 * page scrolls. The current section is underlined.
 */
export const SiteHeader = ({ menu }: MenuSlotProps) => {
  const width = usePageWidth()

  return (
    <header className="nav-surface fixed inset-x-0 top-0 z-40">
      <nav
        aria-label={t('app.primaryNavigation')}
        className={`relative mx-auto flex h-16 items-stretch gap-3 px-6 [anchor-name:--site-nav] ${width}`}
      >
        <div className="flex items-center pr-3 max-sm:grow">
          <Brand />
        </div>

        <NavLinks menu={menu} />

        <div className="ml-auto flex items-center max-sm:hidden">
          <Link
            {...sectionLink('skills')}
            className="inline-flex h-button press items-center rounded-button button-primary px-4 text-button hover:opacity-90"
          >
            {t('app.navAction')}
          </Link>
        </div>

        <button
          type="button"
          {...dialogCommand(MENU_ID, 'show-modal')}
          aria-haspopup="dialog"
          className="-mr-2 px-2 text-label text-text transition-colors active:text-text-muted sm:hidden"
        >
          {t('app.menu')}
        </button>
      </nav>

      <PhoneMenu />
    </header>
  )
}

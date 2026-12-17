import { Link, useLocation } from '@tanstack/react-router'
import type { MouseEvent, ReactNode } from 'react'

import { t, type TranslationKey } from '#shared/i18n'

import { Logo } from './logo'
import { NavMenu } from './nav-menu'
import { useActiveSection } from './use-active-section'
import { usePageWidth } from './use-page-width'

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

const DIVIDER = 'border-line'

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
      <a
        href={`/#${section.id}`}
        aria-current={isActive ? 'location' : undefined}
        className="relative flex h-full items-center px-3 text-label text-text-muted transition-colors after:absolute after:inset-x-3 after:-bottom-px after:h-px after:bg-transparent after:transition-colors hover:text-text aria-[current=location]:text-text aria-[current=location]:after:bg-text"
      >
        {t(section.label)}
      </a>
    </li>
  )
}

/** One item per section. The current one is underlined at the foot of the bar. */
const NavLinks = ({ menu }: MenuSlotProps) => {
  const { pathname } = useLocation()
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

const closeMenu = (event: MouseEvent<HTMLElement>) => {
  event.currentTarget.closest<HTMLElement>('[popover]')?.hidePopover()
}

const MenuRows = () => {
  return (
    <ul className="flex flex-col">
      {SECTIONS.map((section, index) => (
        <li
          key={section.id}
          className={`border-b ${DIVIDER}`}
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
      className="fixed inset-0 m-0 size-full max-h-none max-w-none popover-drop border-0 bg-panel p-0 text-text"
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
            className="text-label text-text"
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
          className="mt-auto flex h-11 press items-center justify-center rounded-button button-primary text-button"
        >
          {t('app.navAction')}
        </Link>
      </div>
    </div>
  )
}

/**
 * A full-width bar lined up with the content column. Clear over the photo, filled once the
 * page scrolls. The current section is underlined.
 */
export const SiteHeader = ({ menu }: MenuSlotProps) => {
  const width = usePageWidth()

  return (
    <header className="fixed inset-x-0 top-0 z-40 nav-surface">
      <nav
        aria-label={t('app.primaryNavigation')}
        className={`relative mx-auto flex h-14 items-stretch gap-3 px-6 ${width}`}
      >
        <div className="flex items-center pr-3 max-sm:grow">
          <Brand />
        </div>

        <NavLinks menu={menu} />

        <div className="ml-auto flex items-center max-sm:hidden">
          <Link
            to="/"
            hash="skills"
            activeOptions={{ includeHash: true }}
            className="inline-flex h-button press items-center rounded-button button-primary px-4 text-button hover:opacity-90"
          >
            {t('app.navAction')}
          </Link>
        </div>

        <button
          type="button"
          popoverTarget={MENU_ID}
          className="text-label text-text sm:hidden"
        >
          {t('app.menu')}
        </button>
      </nav>

      <PhoneMenu />
    </header>
  )
}

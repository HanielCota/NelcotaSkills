import { type ReactNode, useId } from 'react'

import { Icon } from './icon'
import { useHoverMenu } from './use-hover-menu'

type NavMenuProps = {
  label: string
  /** The section the menu leads to is in the middle of the screen. */
  isActive: boolean
  children: ReactNode
}

const PANEL_STATE = {
  open: 'visible translate-y-0 opacity-100 duration-200',
  closed: 'invisible -translate-y-1 opacity-0 duration-150',
} as const

/**
 * A navbar item that drops a panel under the bar, lined up with the content column. It opens
 * on hover and by click or keyboard. The panel's top edge reaches up to the bar, so the mouse
 * can cross the gap.
 */
export const NavMenu = ({ label, isActive, children }: NavMenuProps) => {
  const menu = useHoverMenu()
  const panelId = useId()

  const state = menu.isOpen ? 'open' : 'closed'

  return (
    <li
      ref={menu.rootRef}
      className="flex h-full"
      {...menu.rootProps}
    >
      <button
        ref={menu.triggerRef}
        type="button"
        aria-expanded={menu.isOpen}
        aria-controls={panelId}
        data-active={isActive || undefined}
        onClick={menu.onTriggerClick}
        className="group relative flex h-full items-center gap-1 px-3 text-label text-text-muted transition-colors after:absolute after:inset-x-3 after:-bottom-px after:h-px after:bg-transparent hover:text-text aria-expanded:text-text data-active:text-text data-active:after:bg-text"
      >
        {label}

        <Icon
          name="chevron"
          className="size-3.5 transition-transform duration-200 group-aria-expanded:rotate-180 motion-reduce:transition-none"
        />
      </button>

      <div
        id={panelId}
        inert={!menu.isOpen}
        className={`absolute top-full right-6 left-6 mt-2 rounded-window border border-line bg-panel p-3 shadow-window transition-[opacity,translate,visibility] ease-out before:absolute before:inset-x-0 before:-top-2 before:h-2 motion-reduce:transition-none lg:right-auto lg:w-4xl ${PANEL_STATE[state]}`}
      >
        {children}
      </div>
    </li>
  )
}

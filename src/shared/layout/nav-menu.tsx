import { type ReactNode, useId } from 'react'

import { Icon } from '#shared/ui'

import { useHoverMenu } from './use-hover-menu'

type NavMenuProps = {
  label: string
  /** The section the menu leads to is in the middle of the screen. */
  isActive: boolean
  children: ReactNode
}

/**
 * A navbar item that drops a native popover under the bar, lined up with the content column
 * (`nav-panel` in global.css). It opens on hover and by click or keyboard. The panel's top edge
 * reaches up to the bar, so the mouse can cross the gap.
 */
export const NavMenu = ({ label, isActive, children }: NavMenuProps) => {
  const menu = useHoverMenu()
  const panelId = useId()

  return (
    <li
      ref={menu.rootRef}
      className="flex h-full"
      {...menu.rootProps}
    >
      <button
        type="button"
        popoverTarget={panelId}
        aria-expanded={menu.isOpen}
        aria-controls={panelId}
        data-active={isActive || undefined}
        onClick={menu.onTriggerClick}
        className="group relative flex h-full items-center gap-1.5 px-3.5 text-body font-normal text-text-soft transition-colors after:absolute after:inset-x-3.5 after:-bottom-px after:h-px after:bg-transparent after:transition-colors hover:text-text aria-expanded:text-text data-active:text-text data-active:after:bg-text"
      >
        {label}

        <Icon
          name="chevron"
          className="size-4 transition-transform duration-200 group-aria-expanded:rotate-180 motion-reduce:transition-none"
        />
      </button>

      <div
        ref={menu.panelRef}
        id={panelId}
        popover="auto"
        className="nav-panel popover-drop rounded-window border border-line bg-panel p-3 text-text shadow-window before:absolute before:inset-x-0 before:-top-2 before:h-2"
        {...menu.panelProps}
      >
        {children}
      </div>
    </li>
  )
}

import { GlobalRegistrator } from '@happy-dom/global-registrator'

// Component tests render into a simulated document. The other tests ignore it.
GlobalRegistrator.register({ url: 'http://localhost:3000/' })

const OPEN = 'data-popover-open'

/** Opens or closes a popover and fires the toggle event React's onToggle listens to. */
const setPopover = (element: HTMLElement, isOpen: boolean) => {
  if (element.hasAttribute(OPEN) === isOpen) return

  element.toggleAttribute(OPEN, isOpen)

  const toggle = Object.assign(new Event('toggle'), {
    oldState: isOpen ? 'closed' : 'open',
    newState: isOpen ? 'open' : 'closed',
  })

  element.dispatchEvent(toggle)
}

/**
 * happy-dom has no popover API yet. This stand-in covers what the site's components call:
 * showPopover, hidePopover and the trigger button's popovertarget. Light dismiss and Escape are
 * the browser's own and are checked in a real browser, not here.
 */
const installPopovers = () => {
  HTMLElement.prototype.showPopover = function showPopover(this: HTMLElement) {
    setPopover(this, true)
  }

  HTMLElement.prototype.hidePopover = function hidePopover(this: HTMLElement) {
    setPopover(this, false)
  }

  document.addEventListener('click', runPopoverTarget)
}

/** Whether a popovertarget button leaves its popover open, by its popovertargetaction. */
const opensPopover = (trigger: Element, target: HTMLElement) => {
  const action = trigger.getAttribute('popovertargetaction') ?? 'toggle'

  if (action === 'toggle') return !target.hasAttribute(OPEN)

  return action === 'show'
}

/** A click on a popovertarget button that nothing cancelled opens, closes or toggles its popover. */
const runPopoverTarget = (event: MouseEvent) => {
  if (event.defaultPrevented || !(event.target instanceof Element)) return

  const trigger = event.target.closest('button[popovertarget]')

  if (trigger === null) return

  const target = document.getElementById(trigger.getAttribute('popovertarget') ?? '')

  if (target === null) return

  setPopover(target, opensPopover(trigger, target))
}

installPopovers()

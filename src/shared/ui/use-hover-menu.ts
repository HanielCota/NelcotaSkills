import {
  type FocusEvent,
  type MouseEvent,
  type PointerEvent,
  type RefObject,
  type ToggleEvent,
  useEffect,
  useRef,
  useState,
} from 'react'

/**
 * How long the mouse rests on the item before the menu opens: a pointer only passing over it on
 * the way to another link never drops the panel, and a pointer that stops barely notices the wait.
 */
const OPEN_DELAY = 120

/** Long enough to cross the gap between the bar and the panel without the menu closing. */
const CLOSE_DELAY = 150

const isMouse = (event: PointerEvent) => event.pointerType === 'mouse'

const isInside = (root: RefObject<HTMLElement | null>, target: EventTarget | null) => {
  if (!(target instanceof Node)) return false

  return root.current?.contains(target) === true
}

/** One pending open or close at a time: scheduling either drops the other. */
const useMenuTimer = () => {
  const timer = useRef<number | null>(null)

  const cancel = () => {
    if (timer.current === null) return

    window.clearTimeout(timer.current)
    timer.current = null
  }

  const schedule = (run: () => void, delay: number) => {
    cancel()
    timer.current = window.setTimeout(run, delay)
  }

  useEffect(() => cancel, [])

  return { cancel, schedule }
}

/**
 * A navbar menu on a native popover. The browser opens it from its trigger, closes it on
 * Escape or a tap outside and gives the focus back. This hook adds what the platform lacks:
 * the menu opens while the mouse rests on it, a click then keeps it open, and picking a link
 * or moving the focus away closes it.
 */
export const useHoverMenu = () => {
  const [isOpen, setIsOpen] = useState(false)
  const rootRef = useRef<HTMLLIElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  // Read by the close timer, which outlives the render that started it.
  const isOpenNow = useRef(false)
  // Opened by the mouse resting on it, not by a click yet.
  const isPreview = useRef(false)

  const close = () => {
    if (isOpenNow.current) panelRef.current?.hidePopover()
  }

  /** Opened by the mouse resting on the item, so a click right after keeps it open. */
  const preview = () => {
    if (isOpenNow.current) return

    isPreview.current = true
    panelRef.current?.showPopover()
  }

  const timer = useMenuTimer()

  const onToggle = (event: ToggleEvent) => {
    const isNowOpen = event.newState === 'open'

    isOpenNow.current = isNowOpen

    if (!isNowOpen) isPreview.current = false

    setIsOpen(isNowOpen)
  }

  /** Drops a close still waiting; on a menu already open, the preview does nothing. */
  const onPointerEnter = (event: PointerEvent) => {
    if (isMouse(event)) timer.schedule(preview, OPEN_DELAY)
  }

  /** Drops an open still waiting, or closes after a moment so the mouse can come back. */
  const onPointerLeave = (event: PointerEvent) => {
    if (isMouse(event)) timer.schedule(close, CLOSE_DELAY)
  }

  /** A click right after the mouse opened the menu keeps it open instead of toggling it shut. */
  const onTriggerClick = (event: MouseEvent) => {
    timer.cancel()

    if (!isPreview.current) return

    isPreview.current = false
    event.preventDefault()
  }

  const onBlur = (event: FocusEvent) => {
    if (!isInside(rootRef, event.relatedTarget)) close()
  }

  const onPanelClick = (event: MouseEvent) => {
    if (event.target instanceof Element && event.target.closest('a') !== null) close()
  }

  return {
    isOpen,
    rootRef,
    panelRef,
    rootProps: { onPointerEnter, onPointerLeave, onBlur },
    panelProps: { onToggle, onClick: onPanelClick },
    onTriggerClick,
  }
}

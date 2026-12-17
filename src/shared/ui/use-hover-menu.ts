import {
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react'

/** Long enough to cross the gap between the bar and the panel without the menu closing. */
const CLOSE_DELAY = 150

type OpenedBy = 'hover' | 'click'

const isMouse = (event: PointerEvent) => event.pointerType === 'mouse'

const isInside = (root: RefObject<HTMLElement | null>, target: EventTarget | null) => {
  if (!(target instanceof Node)) return false

  return root.current?.contains(target) === true
}

/** A close that waits a moment, so the mouse can leave and come back. */
const useCloseTimer = (close: () => void) => {
  const timer = useRef<number | null>(null)

  const cancel = () => {
    if (timer.current === null) return

    window.clearTimeout(timer.current)
    timer.current = null
  }

  const schedule = () => {
    cancel()
    timer.current = window.setTimeout(close, CLOSE_DELAY)
  }

  useEffect(() => cancel, [])

  return { cancel, schedule }
}

/** While open, a tap outside or a pick of one of its links closes the menu. */
const useDismiss = (
  root: RefObject<HTMLElement | null>,
  isOpen: boolean,
  close: () => void,
) => {
  useEffect(() => {
    if (!isOpen) return

    const element = root.current

    if (element === null) return

    const closeOutside = (event: globalThis.PointerEvent) => {
      if (isInside(root, event.target)) return

      close()
    }

    const closeOnLink = (event: globalThis.MouseEvent) => {
      if (!(event.target instanceof Element)) return

      if (event.target.closest('a') === null) return

      close()
    }

    document.addEventListener('pointerdown', closeOutside)
    element.addEventListener('click', closeOnLink)

    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      element.removeEventListener('click', closeOnLink)
    }
  }, [root, isOpen, close])
}

/**
 * A navbar menu that opens when the mouse rests on it and also by click, tap or keyboard.
 * Escape, a tap outside, the focus leaving or picking a link closes it.
 */
export const useHoverMenu = () => {
  const [openedBy, setOpenedBy] = useState<OpenedBy | null>(null)
  const rootRef = useRef<HTMLLIElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const close = useCallback(() => setOpenedBy(null), [])
  const timer = useCloseTimer(close)

  const isOpen = openedBy !== null

  useDismiss(rootRef, isOpen, close)

  const onPointerEnter = (event: PointerEvent) => {
    if (!isMouse(event)) return

    timer.cancel()
    setOpenedBy((current) => current ?? 'hover')
  }

  const onPointerLeave = (event: PointerEvent) => {
    if (isMouse(event)) timer.schedule()
  }

  /** A click right after the mouse opened the menu keeps it open instead of closing it. */
  const onTriggerClick = () => {
    timer.cancel()
    setOpenedBy((current) => (current === 'click' ? null : 'click'))
  }

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || !isOpen) return

    close()
    triggerRef.current?.focus()
  }

  const onBlur = (event: FocusEvent) => {
    if (!isInside(rootRef, event.relatedTarget)) close()
  }

  return {
    isOpen,
    rootRef,
    triggerRef,
    rootProps: { onPointerEnter, onPointerLeave, onKeyDown, onBlur },
    onTriggerClick,
  }
}

import { useCallback } from 'react'

import type { ViewerSide as Side } from '../showcase.types'

const SIDE_KEYS: Readonly<Record<string, Side>> = {
  ArrowLeft: 'before',
  ArrowRight: 'after',
}

/**
 * Ref callback for the image viewer's dialog. The browser opens and closes it; this adds the arrow
 * keys that flip sides and, for Safari, which has no closedby yet, closing on a click on the
 * backdrop. Listeners go on the element directly: a dialog is interactive to the browser, not to
 * the JSX accessibility lint.
 */
export const useViewerKeys = (onSide: (side: Side) => void) => {
  return useCallback(
    (dialog: HTMLDialogElement | null) => {
      if (dialog === null) return undefined

      const onKeyDown = (event: KeyboardEvent) => {
        const side = SIDE_KEYS[event.key]

        if (side !== undefined) onSide(side)
      }

      // A click that lands on the dialog itself, not on its content, is a click on the backdrop.
      const onClick = (event: MouseEvent) => {
        if (event.target === dialog) dialog.close()
      }

      dialog.addEventListener('keydown', onKeyDown)
      dialog.addEventListener('click', onClick)

      return () => {
        dialog.removeEventListener('keydown', onKeyDown)
        dialog.removeEventListener('click', onClick)
      }
    },
    [onSide],
  )
}

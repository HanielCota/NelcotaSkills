import { useCallback } from 'react'

import type { ViewerSide as Side } from '../showcase.types'

const SIDE_KEYS: Readonly<Record<string, Side>> = {
  ArrowLeft: 'before',
  ArrowRight: 'after',
}

/**
 * Ref callback for the image viewer's dialog. It opens the dialog as a modal while isOpen holds (focus, Esc and the
 * backdrop come from the browser), closes it on a click on the backdrop and flips sides with the
 * arrow keys.
 */
export const useModal = (isOpen: boolean, onSide: (side: Side) => void) => {
  return useCallback(
    (dialog: HTMLDialogElement | null) => {
      if (dialog === null) return undefined

      if (isOpen && !dialog.open) dialog.showModal()

      if (!isOpen && dialog.open) dialog.close()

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
    [isOpen, onSide],
  )
}

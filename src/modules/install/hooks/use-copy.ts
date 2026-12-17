import { useState } from 'react'

const COPIED_FOR_MS = 2000

const isClipboard = (value: unknown): value is Clipboard => {
  if (typeof value !== 'object' || value === null) return false

  return typeof Reflect.get(value, 'writeText') === 'function'
}

/** Outside HTTPS (a preview opened over the network) the browser has no clipboard at all. */
const findClipboard = (): Clipboard | null => {
  const clipboard: unknown = Reflect.get(navigator, 'clipboard')

  return isClipboard(clipboard) ? clipboard : null
}

/** Copies text to the clipboard and says so for a moment. A refused clipboard changes nothing. */
export const useCopy = () => {
  const [isCopied, setIsCopied] = useState(false)

  const copy = async (text: string) => {
    const clipboard = findClipboard()

    if (clipboard === null) return

    const isWritten = await clipboard.writeText(text).then(
      () => true,
      () => false,
    )

    if (!isWritten) return

    setIsCopied(true)
    setTimeout(() => setIsCopied(false), COPIED_FOR_MS)
  }

  return { isCopied, copy }
}

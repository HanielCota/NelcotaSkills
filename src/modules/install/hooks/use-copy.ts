import { useState } from 'react'

const COPIED_FOR_MS = 2000

/** Copies text to the clipboard and says so for a moment. A refused clipboard changes nothing. */
export const useCopy = () => {
  const [isCopied, setIsCopied] = useState(false)

  const copy = async (text: string) => {
    const isWritten = await navigator.clipboard.writeText(text).then(
      () => true,
      () => false,
    )

    if (!isWritten) return

    setIsCopied(true)
    setTimeout(() => setIsCopied(false), COPIED_FOR_MS)
  }

  return { isCopied, copy }
}

import { useCallback, useState } from 'react'

/**
 * Tracks whether the element is on screen right now, so a timer only runs while someone can see
 * it. Starts as true, which the first observer report corrects at once.
 */
export const useOnScreen = <T extends Element>() => {
  const [isOnScreen, setIsOnScreen] = useState(true)

  const ref = useCallback((element: T | null) => {
    if (element === null) return undefined

    const observer = new IntersectionObserver((entries) => {
      const entry = entries.at(-1)

      if (entry === undefined) return

      setIsOnScreen(entry.isIntersecting)
    })

    observer.observe(element)

    return () => observer.disconnect()
  }, [])

  return { ref, isOnScreen }
}

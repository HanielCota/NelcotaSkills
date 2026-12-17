import { useCallback, useState } from 'react'

/**
 * Turns true the first time the element is mostly visible and stays true, so an entrance
 * animation runs once. Attach the returned ref callback to the element.
 */
export const useInView = <T extends Element>(threshold = 0.5) => {
  const [isInView, setIsInView] = useState(false)

  const ref = useCallback(
    (element: T | null) => {
      if (element === null) return undefined

      const observer = new IntersectionObserver(
        (entries) => {
          if (!entries.some((entry) => entry.isIntersecting)) return

          setIsInView(true)
          observer.disconnect()
        },
        { threshold },
      )

      observer.observe(element)

      return () => observer.disconnect()
    },
    [threshold],
  )

  return { ref, isInView }
}

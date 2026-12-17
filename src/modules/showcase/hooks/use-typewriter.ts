import { useEffect, useState } from 'react'
import { useInView } from 'react-intersection-observer'

import { useReducedMotion } from '#shared/motion'

import { typedLength } from '../showcase.service'

/**
 * Types `text` once its element scrolls into view. With reduced motion, or before the page
 * is interactive, the full text shows at once. `replay` restarts the typing.
 */
export const useTypewriter = (text: string) => {
  // A share-of-element threshold never fires for an answer taller than the screen, so the typing
  // starts once the top of the block is a fifth of the screen up from the bottom edge.
  const { ref, inView: isInView } = useInView({
    threshold: 0,
    rootMargin: '0px 0px -20% 0px',
    triggerOnce: true,
  })
  const isReduced = useReducedMotion()
  const [run, setRun] = useState(0)
  const [typed, setTyped] = useState(0)

  const shouldType = isInView && !isReduced

  useEffect(() => {
    if (!shouldType) return undefined

    const start = performance.now()
    let frame = requestAnimationFrame(function tick(now) {
      const next = typedLength(text.length, now - start)

      setTyped(next)

      if (next < text.length) frame = requestAnimationFrame(tick)
    })

    return () => cancelAnimationFrame(frame)
  }, [text, shouldType, run])

  const visible = isReduced ? text.length : Math.min(typed, text.length)

  return {
    ref,
    visibleText: text.slice(0, visible),
    isDone: visible >= text.length,
    canReplay: !isReduced,
    replay: () => {
      setTyped(0)
      setRun((count) => count + 1)
    },
  }
}

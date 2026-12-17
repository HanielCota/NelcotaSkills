import { useSyncExternalStore } from 'react'

const QUERY = '(prefers-reduced-motion: reduce)'

const subscribe = (onChange: () => void) => {
  const media = window.matchMedia(QUERY)

  media.addEventListener('change', onChange)

  return () => media.removeEventListener('change', onChange)
}

const readPreference = () => window.matchMedia(QUERY).matches

// The prerendered HTML shows every final state, so the server counts as reduced motion.
const readServerPreference = () => true

/** True when the visitor asked for less motion, or before the page is interactive. */
export const useReducedMotion = () => {
  return useSyncExternalStore(subscribe, readPreference, readServerPreference)
}

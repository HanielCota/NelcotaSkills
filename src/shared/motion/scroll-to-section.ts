const REDUCED = '(prefers-reduced-motion: reduce)'

/**
 * Glides to a section of this page, so the visitor sees where the link took them. Jumps instead
 * when they asked for less motion. Returns false when the section is not on the page.
 */
export const scrollToSection = (id: string): boolean => {
  const target = document.getElementById(id)

  if (target === null) return false

  const isReduced = window.matchMedia(REDUCED).matches

  target.scrollIntoView({ behavior: isReduced ? 'auto' : 'smooth', block: 'start' })
  history.replaceState(null, '', `#${id}`)

  return true
}

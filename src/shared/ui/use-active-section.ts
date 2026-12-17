import { useEffect, useState } from 'react'

/** The band in the middle of the screen that decides which section counts as current. */
const READING_BAND = '-45% 0px -50% 0px'

type Seen = {
  key: string
  id: string
}

/**
 * The id of the section crossing the middle of the screen, or null when none of them is there
 * (or the page has none of them). `key` names the page, so a section seen on another page
 * never counts.
 */
export const useActiveSection = (ids: readonly string[], key: string) => {
  const [seen, setSeen] = useState<Seen | null>(null)

  useEffect(() => {
    const sections = ids
      .map((id) => document.getElementById(id))
      .filter((section) => section !== null)

    if (sections.length === 0) return undefined

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const { id } = entry.target

          if (entry.isIntersecting) setSeen({ key, id })

          if (!entry.isIntersecting) setSeen((last) => (last?.id === id ? null : last))
        }
      },
      { rootMargin: READING_BAND },
    )

    for (const section of sections) observer.observe(section)

    return () => observer.disconnect()
  }, [ids, key])

  if (seen === null || seen.key !== key) return null

  return seen.id
}

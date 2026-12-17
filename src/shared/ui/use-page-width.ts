import { useLocation } from '@tanstack/react-router'

/**
 * The width of the content column. Skill pages are wider, so the before and after has room;
 * the navbar and footer follow it, keeping every edge on the same line.
 */
export const usePageWidth = () => {
  const pathname = useLocation({ select: (location) => location.pathname })

  if (pathname.startsWith('/skills/')) return 'max-w-wide'

  return 'max-w-page'
}

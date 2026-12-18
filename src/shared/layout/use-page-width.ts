import { useMatches } from '@tanstack/react-router'

/** How wide a route's content column is. A route sets it in `staticData`; the default is `page`. */
type PageWidth = 'page' | 'wide'

declare module '@tanstack/react-router' {
  interface StaticDataRouteOption {
    pageWidth?: PageWidth
  }
}

const WIDTH_CLASS = {
  page: 'max-w-page',
  wide: 'max-w-wide',
} as const satisfies Record<PageWidth, string>

/**
 * The width of the content column. Skill pages are wider, so the before and after has room;
 * the navbar and footer follow it, keeping every edge on the same line.
 */
export const usePageWidth = () => {
  const isWide = useMatches({
    select: (matches) => matches.some((match) => match.staticData.pageWidth === 'wide'),
  })

  if (isWide) return WIDTH_CLASS.wide

  return WIDTH_CLASS.page
}

// The same files global.css loads through Fontsource: Vite gives both references one hashed URL.
import geistMonoUrl from '@fontsource-variable/geist-mono/files/geist-mono-latin-wght-normal.woff2?url'
import geistUrl from '@fontsource-variable/geist/files/geist-latin-wght-normal.woff2?url'

// The picture behind the top of every page: home, skill pages and error pages.
import { HERO_IMAGE } from '#shared/illustration'

const preloadFont = (href: string) => ({
  rel: 'preload',
  as: 'font',
  type: 'font/woff2',
  href,
  crossOrigin: 'anonymous' as const,
})

/**
 * What the first screen needs before the stylesheet would ask for it: the hero sits in a CSS
 * background and the Latin fonts in @font-face rules, which the browser only finds late.
 */
export const CRITICAL_ASSET_LINKS = [
  {
    rel: 'preload',
    as: 'image',
    type: 'image/webp',
    href: HERO_IMAGE,
    fetchPriority: 'high' as const,
  },
  preloadFont(geistUrl),
  preloadFont(geistMonoUrl),
]

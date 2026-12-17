/** Where the site is published. Canonical addresses, link previews, the sitemap and robots.txt use it. */
const SITE_URL = 'https://skills.nelcota.com'

/** The picture link previews show for every page, in public/. */
export const SHARE_IMAGE = {
  path: '/og.jpg',
  width: 1200,
  height: 630,
} as const

export const toAbsoluteUrl = (path: string) => {
  return new URL(path, SITE_URL).href
}

export const skillPath = (name: string) => {
  return `/skills/${encodeURIComponent(name)}`
}

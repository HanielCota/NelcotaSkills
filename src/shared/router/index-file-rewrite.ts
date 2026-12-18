import type { LocationRewrite } from '@tanstack/react-router'

const INDEX_FILE = '/index.html'

/** `/skills/name/index.html` as `/skills/name`, and `/index.html` as `/`. */
const stripIndexFile = (url: URL) => {
  if (!url.pathname.endsWith(INDEX_FILE)) return undefined

  const folder = url.pathname.slice(0, -INDEX_FILE.length)
  const stripped = new URL(url)

  stripped.pathname = folder === '' ? '/' : folder

  return stripped
}

/**
 * Every page is a folder with an index.html, and Caddy also serves that file by its own name. The
 * router only knows the folder: left alone, it would replace the page the server sent with the 404
 * page once the browser loads it. Links the router writes keep the short address.
 */
export const INDEX_FILE_REWRITE: LocationRewrite = {
  input: ({ url }) => stripIndexFile(url),
}

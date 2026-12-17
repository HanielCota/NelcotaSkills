const LINK_PROTOCOLS = new Set(['https:', 'http:', 'mailto:'])
const IMAGE_PROTOCOLS = new Set(['https:'])
const HAS_SCHEME = /^[a-z][a-z\d+.-]*:/i
const LOCAL_PREFIX = /^[/#?]/
const EXTERNAL_HTTP = /^https?:\/\//i

// Browsers read a backslash as a slash, so /\evil.example also leaves the site.
const isProtocolRelative = (value: string) => /^[/\\]{2}/.test(value)

const hasAllowedProtocol = (candidate: string, kind: 'link' | 'image') => {
  if (!HAS_SCHEME.test(candidate)) return false

  const protocol = candidate.slice(0, candidate.indexOf(':') + 1).toLowerCase()
  const allowed = kind === 'image' ? IMAGE_PROTOCOLS : LINK_PROTOCOLS

  return allowed.has(protocol)
}

/** Returns true when a URL is safe for the given HTML sink (`link` or `image`). */
export const isSafePublishedUrl = (url: string, kind: 'link' | 'image'): boolean => {
  const candidate = url.trim()

  if (candidate.length === 0 || isProtocolRelative(candidate)) return false

  if (LOCAL_PREFIX.test(candidate)) return kind === 'link' || candidate.startsWith('/')

  return hasAllowedProtocol(candidate, kind)
}

/** True for external http(s) links that should receive `rel="noopener noreferrer"`. */
export const isExternalHttpUrl = (url: string): boolean => {
  return EXTERNAL_HTTP.test(url.trim())
}

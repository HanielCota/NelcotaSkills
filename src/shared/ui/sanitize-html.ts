import type DOMPurify from 'dompurify'

const ALLOWED_ELEMENTS = [
  'a',
  'b',
  'blockquote',
  'br',
  'code',
  'del',
  'em',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'hr',
  'i',
  'img',
  'input',
  'kbd',
  'li',
  'ol',
  'p',
  'pre',
  'section',
  'span',
  'strong',
  'sub',
  'sup',
  'table',
  'tbody',
  'td',
  'th',
  'thead',
  'tr',
  'ul',
] as const

const ALLOWED_ATTRIBUTES = [
  'class',
  'id',
  'title',
  'href',
  'rel',
  'src',
  'alt',
  'type',
  'checked',
  'disabled',
  'start',
  'aria-label',
  'aria-describedby',
  'data-lang',
  'data-footnotes',
  'data-footnote-ref',
  'data-footnote-backref',
] as const

const ALLOWED_ELEMENT_SET = new Set<string>(ALLOWED_ELEMENTS)
const ALLOWED_ATTRIBUTE_SET = new Set<string>(ALLOWED_ATTRIBUTES)

// Allows https:, http:, mailto:, and single-slash / # / ? local references; blocks // and unsafe schemes.
const SAFE_URI = /^(?:(?:https?|mailto):|\/(?!\/)|[#?])/i
const SAFE_IMAGE_SRC = /^(?:https:|\/(?!\/))/i
const EXTERNAL_HTTP = /^https?:\/\//i

type SanitizerConfig = {
  elements: readonly string[]
  attributes: readonly string[]
}

type SetHtmlElement = Element & {
  setHTML: (input: string, options?: { sanitizer?: SanitizerConfig }) => void
}

const SANITIZER_CONFIG: SanitizerConfig = {
  elements: ALLOWED_ELEMENTS,
  attributes: ALLOWED_ATTRIBUTES,
}

let domPurifyPromise: Promise<typeof DOMPurify> | null = null

const loadDomPurify = () => {
  domPurifyPromise ??= import('dompurify').then((module) => module.default)

  return domPurifyPromise
}

const supportsNativeSetHtml = (element: Element): element is SetHtmlElement => {
  return 'setHTML' in Element.prototype && typeof Reflect.get(element, 'setHTML') === 'function'
}

const stripDisallowedNodes = (container: Element) => {
  for (const node of container.querySelectorAll('*')) {
    if (!ALLOWED_ELEMENT_SET.has(node.tagName.toLowerCase())) {
      node.remove()

      continue
    }

    for (const name of node.getAttributeNames()) {
      if (!ALLOWED_ATTRIBUTE_SET.has(name.toLowerCase())) node.removeAttribute(name)
    }
  }
}

const hardenInputs = (container: Element) => {
  for (const input of container.querySelectorAll('input')) {
    if (input.getAttribute('type')?.toLowerCase() !== 'checkbox') {
      input.remove()

      continue
    }

    input.setAttribute('disabled', '')
  }
}

const hardenLinks = (container: Element) => {
  for (const link of container.querySelectorAll('a[href]')) {
    const href = link.getAttribute('href')?.trim() ?? ''

    if (!SAFE_URI.test(href)) {
      link.removeAttribute('href')

      continue
    }

    if (EXTERNAL_HTTP.test(href)) link.setAttribute('rel', 'noopener noreferrer')
  }
}

const hardenImages = (container: Element) => {
  for (const image of container.querySelectorAll('img[src]')) {
    const src = image.getAttribute('src')?.trim() ?? ''

    if (!SAFE_IMAGE_SRC.test(src)) image.removeAttribute('src')
  }
}

const hardenRenderedNodes = (container: Element) => {
  stripDisallowedNodes(container)
  hardenInputs(container)
  hardenLinks(container)
  hardenImages(container)
}

const supportsTrustedTypes = () => {
  return (
    typeof globalThis !== 'undefined' && Reflect.get(globalThis, 'trustedTypes') !== undefined
  )
}

const assignSanitizedHtml = (element: Element, domPurify: typeof DOMPurify, html: string) => {
  const baseConfig = {
    ALLOWED_TAGS: [...ALLOWED_ELEMENTS, '#text'],
    ALLOWED_ATTR: [...ALLOWED_ATTRIBUTES],
    ALLOW_ARIA_ATTR: false,
    ALLOW_DATA_ATTR: false,
    KEEP_CONTENT: false,
    ALLOWED_URI_REGEXP: SAFE_URI,
  }

  if (supportsTrustedTypes()) {
    const trusted = domPurify.sanitize(html, { ...baseConfig, RETURN_TRUSTED_TYPE: true })

    Reflect.set(element, 'innerHTML', trusted)

    return
  }

  element.innerHTML = domPurify.sanitize(html, baseConfig)
}

/**
 * Sanitizes and inserts HTML into `element` using the native Sanitizer API (`setHTML`) when
 * available, falling back to a lazy-loaded DOMPurify bundle with matching allowlists.
 */
export const safeSetHtml = async (
  element: Element,
  html: string,
  signal?: { isCancelled: boolean },
): Promise<void> => {
  if (supportsNativeSetHtml(element)) {
    element.setHTML(html, { sanitizer: SANITIZER_CONFIG })
    hardenRenderedNodes(element)

    return
  }

  const domPurify = await loadDomPurify()

  if (signal?.isCancelled === true) return

  assignSanitizedHtml(element, domPurify, html)
  hardenRenderedNodes(element)
}

import { autolinksExtension } from '@tanstack/markdown/extensions/autolinks'
import { renderHtml } from '@tanstack/markdown/html'

import { highlightCode } from './highlight'

// A scheme (https:, mailto:), a site path (/...), an anchor (#...) or a query (?...).
const PUBLISHED_URL = /^(?:[a-z][a-z\d+.-]*:|[/#?])/i

/**
 * A relative address, such as references/axes.md, points to a file of the skill folder. That
 * file ships in the .zip, not on the site, so the link would open a missing page: it is kept as
 * text instead. Returning null tells TanStack Markdown to drop the link and keep its label.
 */
const keepPublishedUrl = (url: string, _kind: 'link' | 'image', defaultUrl: string) => {
  if (!PUBLISHED_URL.test(url.trim())) return null

  return defaultUrl
}

/**
 * Like the skills are written: tables, strikethrough, footnotes and task lists, and bare
 * addresses become links. The frontmatter is read before this, so a leading `---` is a rule.
 * Headings get no ids: the page has its own (#skills, #instalar), and the before and after
 * examples repeat the same headings.
 * Skills come from this repository, so their Markdown is trusted and raw HTML in it is kept.
 */
const OPTIONS = {
  frontmatter: false,
  headingIds: false,
  allowHtml: true,
  urlTransform: keepPublishedUrl,
  extensions: [autolinksExtension()],
  highlighter: highlightCode,
}

/** Renders Markdown to HTML with TanStack Markdown. Runs at build time only, never in the browser. */
export const renderMarkdown = (text: string): string => {
  return renderHtml(text, OPTIONS)
}

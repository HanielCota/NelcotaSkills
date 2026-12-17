import { autolinksExtension } from '@tanstack/markdown/extensions/autolinks'
import { renderHtml } from '@tanstack/markdown/html'

import { highlightCode } from './highlight'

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
  extensions: [autolinksExtension()],
  highlighter: highlightCode,
}

/** Renders Markdown to HTML with TanStack Markdown. Runs at build time only, never in the browser. */
export const renderMarkdown = (text: string): string => {
  return renderHtml(text, OPTIONS)
}

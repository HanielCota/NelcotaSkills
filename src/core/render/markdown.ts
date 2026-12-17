import { bunParsers } from '../runtime/bun-parsers'

/**
 * GitHub-flavored, like the skills are written: tables, strikethrough and task lists are on by
 * default, and bare addresses become links. Skills come from this repository, so their Markdown
 * is trusted and raw HTML in it is kept.
 */
const OPTIONS = { autolinks: true }

/** Renders Markdown to HTML with Bun's own parser. Runs at build time only, never in the browser. */
export const renderMarkdown = (text: string): string => {
  return bunParsers().markdown.html(text, OPTIONS)
}

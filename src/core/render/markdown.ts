import { Marked } from 'marked'

// Skills come from this repository, so their Markdown is trusted and rendered as written.
const markdown = new Marked({ gfm: true })

/** Renders Markdown to HTML. Runs at build time only, never in the browser. */
export const renderMarkdown = (text: string): string => {
  return markdown.parse(text, { async: false })
}

import { createHighlighter } from '@tanstack/highlight/core'
import { css } from '@tanstack/highlight/languages/css'
import { html } from '@tanstack/highlight/languages/html'
import { js } from '@tanstack/highlight/languages/js'
import { json } from '@tanstack/highlight/languages/json'
import { plaintext } from '@tanstack/highlight/languages/plaintext'
import { shell } from '@tanstack/highlight/languages/shell'
import { ts } from '@tanstack/highlight/languages/ts'
import { tsx } from '@tanstack/highlight/languages/tsx'
import { yaml } from '@tanstack/highlight/languages/yaml'
import { createTanStackMarkdownHighlighter } from '@tanstack/highlight/markdown'

/**
 * The languages skills write their examples in. Any other fence stays plain, escaped text.
 * Registering js and css also lets html color its <script> and <style> blocks.
 */
const highlighter = createHighlighter({
  languages: [plaintext, shell, css, html, js, ts, tsx, json, yaml],
})

/**
 * Colors the code inside a Markdown fence with token classes (th-keyword, th-string...). The
 * colors themselves come from the design tokens in global.css.
 */
export const highlightCode = createTanStackMarkdownHighlighter(highlighter)

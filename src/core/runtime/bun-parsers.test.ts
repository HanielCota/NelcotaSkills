import { expect, test } from 'bun:test'

import { bunParsers } from './bun-parsers'

test('reads the Markdown and YAML parsers built into Bun', () => {
  const { markdown, YAML } = bunParsers()

  expect(markdown.html('**ok**', { autolinks: true })).toContain('<strong>ok</strong>')
  expect(YAML.parse('name: email-writer')).toEqual({ name: 'email-writer' })
})

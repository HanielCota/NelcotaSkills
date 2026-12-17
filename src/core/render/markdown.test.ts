import { expect, test } from 'bun:test'

import { renderMarkdown } from './markdown'

test('renders headings, lists, code and GitHub tables', () => {
  const html = renderMarkdown('# Title\n\n- one\n\n`code`\n\n| a |\n| - |\n| 1 |')

  expect(html).toContain('<h1>Title</h1>')
  expect(html).toContain('<li>one</li>')
  expect(html).toContain('<code>code</code>')
  expect(html).toContain('<table>')
})

test('empty Markdown renders nothing', () => {
  expect(renderMarkdown('')).toBe('')
})

test('task lists become checkboxes and bare addresses become links, as on GitHub', () => {
  const html = renderMarkdown('- [x] done\n- [ ] todo\n\nSee https://example.com')

  expect(html).toContain('type="checkbox"')
  expect(html).toContain('<a href="https://example.com">')
})

import { expect, test } from 'bun:test'

import { renderMarkdown } from './markdown'

test('renders headings, lists, code and tables', () => {
  const html = renderMarkdown('# Title\n\n- one\n\n`code`\n\n| a |\n| - |\n| 1 |')

  expect(html).toContain('<h1>Title</h1>')
  expect(html).toContain('<li>one</li>')
  expect(html).toContain('<code>code</code>')
  expect(html).toContain('<table>')
})

test('empty Markdown renders nothing', () => {
  expect(renderMarkdown('')).toBe('')
})

test('task lists become checkboxes and bare addresses become links', () => {
  const html = renderMarkdown('- [x] done\n- [ ] todo\n\nSee https://example.com')

  expect(html).toContain('type="checkbox"')
  expect(html).toContain('<a href="https://example.com">')
})

test('raw HTML written in a skill is kept', () => {
  expect(renderMarkdown('Press <kbd>K</kbd>')).toContain('<kbd>K</kbd>')
})

test('a leading rule is not read as frontmatter, since that was read before', () => {
  expect(renderMarkdown('---\n\ntext')).toContain('<hr')
})

test('code in a known language is colored with token classes, and stays escaped', () => {
  const html = renderMarkdown('```css\n.card { color: red; }\n```\n\n```sh\necho "<b>"\n```')

  expect(html).toContain('class="th-token th-selector"')
  expect(html).toContain('&lt;b&gt;')
  expect(html).not.toContain('<b>')
})

test('code in an unknown language stays plain, escaped text', () => {
  const html = renderMarkdown('```brainfuck\n<+>\n```')

  expect(html).toContain('&lt;+&gt;')
  expect(html).not.toContain('th-token')
})

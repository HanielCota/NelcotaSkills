import { expect, test } from 'bun:test'

import { sanitizeHtml } from './sanitize'

test('strips dangerous tags with their content, event handlers and HTML comments', () => {
  const dirty = [
    '<!-- top secret -->',
    '<p onclick="alert(1)" style="color:red">Safe text<!-- inner --></p>',
    '<script>alert("xss")</script>',
    '<style>body { display: none }</style>',
    '<iframe src="https://evil.example">fallback</iframe>',
    '<svg onload="alert(1)"><circle r="5" /></svg>',
    '<form action="https://evil.example"><input type="password" name="pw"></form>',
  ].join('')

  const clean = sanitizeHtml(dirty)

  expect(clean).toBe('<p>Safe text</p>')
})

test('blocks unsafe URLs, hardens external links and keeps read-only checkboxes', () => {
  const dirty = [
    '<a href="javascript:alert(1)">js</a>',
    '<a href="data:text/html;base64,PHNjcmlwdD4=">data</a>',
    '<a href="//evil.example/phish">proto</a>',
    '<a href="https://example.com" onclick="steal()">ext</a>',
    '<a href="/skills/nelcota-sidebar">local</a>',
    '<img src="http://evil.example/pixel.png" alt="bad" onerror="alert(1)">',
    '<img src="https://example.com/ok.png" alt="good">',
    '<input type="text" value="nope">',
    '<input type="checkbox" checked>',
  ].join('')

  const clean = sanitizeHtml(dirty)

  expect(clean).not.toContain('javascript:')
  expect(clean).not.toContain('data:text/html')
  expect(clean).not.toContain('//evil.example')
  expect(clean).not.toContain('http://evil.example')
  expect(clean).not.toContain('onerror')
  expect(clean).not.toContain('onclick')
  expect(clean).not.toContain('type="text"')
  expect(clean).toContain('<a href="https://example.com" rel="noopener noreferrer">ext</a>')
  expect(clean).toContain('<a href="/skills/nelcota-sidebar">local</a>')
  expect(clean).toContain('<img src="https://example.com/ok.png" alt="good">')
  expect(clean).toContain('<input type="checkbox" checked disabled="">')
})

test('preserves valid Markdown structures and syntax-highlight token classes', () => {
  const valid =
    '<pre data-lang="ts" class="th-code"><code class="language-ts"><span class="th-token th-keyword">const</span> x = 1</code></pre>'

  expect(sanitizeHtml(valid)).toBe(valid)
  expect(sanitizeHtml('')).toBe('')
})

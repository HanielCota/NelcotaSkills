import { afterEach, expect, test } from 'bun:test'

import { act, cleanup, render, waitFor } from '@testing-library/react'

import { safeSetHtml } from './sanitize-html'
import { TrustedHtml } from './trusted-html'

afterEach(cleanup)

test('strips scripts, event handlers, styles and unsafe inputs in the DOMPurify fallback', async () => {
  const dirty = [
    '<p onclick="alert(1)" style="position:fixed">Hello <strong>world</strong></p>',
    '<script>window.__xss = true</script>',
    '<object data="https://evil.example">blocked</object>',
    '<input type="text" value="bad">',
    '<input type="checkbox" checked>',
  ].join('')

  const { container } = render(
    <TrustedHtml
      html={dirty}
      className="markdown"
    />,
  )
  const wrapper = container.firstElementChild

  await waitFor(() => {
    expect(wrapper?.querySelector('script')).toBeNull()
    expect(wrapper?.querySelector('object')).toBeNull()
    expect(wrapper?.querySelector('input[type="text"]')).toBeNull()
    expect(wrapper?.querySelector('p')?.getAttribute('onclick')).toBeNull()
  })

  expect(wrapper?.querySelector('p')?.getAttribute('style')).toBeNull()
  expect(wrapper?.querySelector('strong')?.textContent).toBe('world')
  expect(wrapper?.querySelector('input[type="checkbox"]')?.hasAttribute('disabled')).toBe(true)
})

test('hydration keeps the prerendered markup, and HTML set later is sanitized again', async () => {
  const html = '<p>Prezado <strong>cliente</strong></p>'
  const container = document.createElement('div')

  container.innerHTML = `<div class="markdown">${html}</div>`
  document.body.append(container)

  const prerendered = container.querySelector('p')
  const view = render(
    <TrustedHtml
      html={html}
      className="markdown"
    />,
    { container, hydrate: true },
  )

  // Long enough for the lazy DOMPurify fallback to have replaced the markup, had it run.
  await act(() => new Promise((resolve) => setTimeout(resolve, 20)))

  expect(container.querySelector('p')).toBe(prerendered)

  view.rerender(
    <TrustedHtml
      html='<p onclick="alert(1)">Oi, Ana.</p><script>window.__xss = true</script>'
      className="markdown"
    />,
  )

  await waitFor(() => {
    expect(container.querySelector('script')).toBeNull()
    expect(container.querySelector('p')?.getAttribute('onclick')).toBeNull()
  })

  expect(container.querySelector('p')?.textContent).toBe('Oi, Ana.')
})

test('blocks unsafe links and image sources and hardens external links', async () => {
  const dirty = [
    '<img src="https://example.com/ok.png" alt="ok" onerror="alert(1)">',
    '<img src="http://evil.example/bad.png" alt="bad">',
    '<a href="javascript:alert(1)">js</a>',
    '<a href="//evil.example/phish">proto</a>',
    '<a href="https://example.com">ext</a>',
  ].join('')

  const host = document.createElement('div')

  await safeSetHtml(host, dirty)

  expect(host.querySelector('img[alt="ok"]')?.getAttribute('onerror')).toBeNull()
  expect(host.querySelector('img[alt="ok"]')?.getAttribute('src')).toBe(
    'https://example.com/ok.png',
  )
  expect(host.querySelector('img[alt="bad"]')?.getAttribute('src')).toBeNull()

  const [jsLink, protoLink, extLink] = [...host.querySelectorAll('a')]

  expect(jsLink?.getAttribute('href')).toBeNull()
  expect(protoLink?.getAttribute('href')).toBeNull()
  expect(extLink?.getAttribute('href')).toBe('https://example.com')
  expect(extLink?.getAttribute('rel')).toBe('noopener noreferrer')
})

test('uses native Element.prototype.setHTML when the browser supports the Sanitizer API', async () => {
  const calls: { input: string; elements: readonly string[]; attributes: readonly string[] }[] =
    []
  const host = document.createElement('div')
  const proto = Element.prototype
  const original: unknown = Reflect.get(proto, 'setHTML')

  Object.defineProperty(proto, 'setHTML', {
    configurable: true,
    writable: true,
    value(
      this: Element,
      input: string,
      options?: { sanitizer?: { elements: readonly string[]; attributes: readonly string[] } },
    ) {
      calls.push({
        input,
        elements: options?.sanitizer?.elements ?? [],
        attributes: options?.sanitizer?.attributes ?? [],
      })
      this.innerHTML = '<p>Native</p><a href="https://example.com">link</a>'
    },
  })

  try {
    await safeSetHtml(host, '<p>Native</p><script>alert(1)</script>')

    expect(calls).toHaveLength(1)
    expect(calls[0]?.elements).toContain('p')
    expect(calls[0]?.elements).not.toContain('script')
    expect(calls[0]?.attributes).toContain('href')
    expect(calls[0]?.attributes).not.toContain('onclick')
    expect(host.querySelector('a')?.getAttribute('rel')).toBe('noopener noreferrer')
  } finally {
    if (original === undefined) Reflect.deleteProperty(proto, 'setHTML')

    if (original !== undefined) {
      Object.defineProperty(proto, 'setHTML', {
        configurable: true,
        writable: true,
        value: original,
      })
    }
  }
})

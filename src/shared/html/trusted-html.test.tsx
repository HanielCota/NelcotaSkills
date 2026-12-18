import { afterEach, expect, test } from 'bun:test'
import { readFile } from 'node:fs/promises'

import { cleanup, render } from '@testing-library/react'

import { HTML_POLICY_NAME } from './html-policy'
import { TrustedHtml } from './trusted-html'

afterEach(cleanup)

test('writes the build-time HTML into its element', () => {
  const { container } = render(
    <TrustedHtml
      html="<p>Prezado <strong>cliente</strong></p>"
      className="markdown"
    />,
  )

  expect(container.querySelector('.markdown strong')?.textContent).toBe('cliente')
})

test('hydration keeps the prerendered markup', () => {
  const html = '<p>Prezado <strong>cliente</strong></p>'
  const container = document.createElement('div')

  container.innerHTML = `<div class="markdown">${html}</div>`
  document.body.append(container)

  const prerendered = container.querySelector('p')

  render(
    <TrustedHtml
      html={html}
      className="markdown"
    />,
    { container, hydrate: true },
  )

  expect(container.querySelector('p')).toBe(prerendered)
  container.remove()
})

test('the CSP names the same single Trusted Types policy the component uses', async () => {
  const csp = await readFile('tools/build/build-csp.ts', 'utf8')

  expect(csp).toContain(`trusted-types ${HTML_POLICY_NAME}`)
  expect(csp).toContain("require-trusted-types-for 'script'")
})

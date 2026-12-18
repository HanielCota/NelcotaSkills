import { expect, test } from 'bun:test'

import { createHtmlWriter, HTML_POLICY_NAME } from './html-policy'

test('without Trusted Types the HTML stays a string', () => {
  const write = createHtmlWriter(() => undefined)

  expect(write('<p>a</p>')).toBe('<p>a</p>')
})

test('with Trusted Types every HTML goes through the one named policy, created once', () => {
  const names: string[] = []
  const factory = {
    createPolicy: (name: string, rules: { createHTML: (input: string) => string }) => {
      names.push(name)

      return { createHTML: (input: string) => ({ trusted: rules.createHTML(input) }) }
    },
  }
  const write = createHtmlWriter(() => factory)

  expect(write('<p>a</p>')).toEqual({ trusted: '<p>a</p>' })
  expect(write('<p>b</p>')).toEqual({ trusted: '<p>b</p>' })
  expect(names).toEqual([HTML_POLICY_NAME])
})

test('the same HTML gets the same TrustedHTML, so React does not rewrite it on every render', () => {
  const factory = {
    createPolicy: () => ({ createHTML: (input: string) => ({ trusted: input }) }),
  }
  const write = createHtmlWriter(() => factory)

  expect(write('<p>a</p>')).toBe(write('<p>a</p>'))
  expect(write('<p>a</p>')).not.toBe(write('<p>b</p>'))
})

/** The site's only Trusted Types policy: the CSP allows this name and no other. */
export const HTML_POLICY_NAME = 'build-html'

type HtmlPolicy = {
  createHTML: (input: string) => TrustedHTML
}

type PolicyFactory = {
  createPolicy: (name: string, rules: { createHTML: (input: string) => string }) => HtmlPolicy
}

type PolicyState = {
  policy: HtmlPolicy | null | undefined
}

const isPolicyFactory = (value: unknown): value is PolicyFactory => {
  if (typeof value !== 'object' || value === null) return false

  return typeof Reflect.get(value, 'createPolicy') === 'function'
}

const createPolicy = (factory: unknown): HtmlPolicy | null => {
  if (!isPolicyFactory(factory)) return null

  // The HTML was rendered from the skills' Markdown and sanitized at build time, so the policy
  // passes it as it is: what it guards is that nothing else reaches an HTML sink.
  return factory.createPolicy(HTML_POLICY_NAME, { createHTML: (input) => input })
}

/**
 * Turns build-time HTML into what React writes into the page, creating the policy once, the
 * first time it is needed, from the Trusted Types factory `readFactory` returns.
 *
 * The same string always gets the same TrustedHTML: React rewrites innerHTML whenever the value
 * is a different object, so a new one per render would re-parse the HTML on every frame of the
 * typing effect. The site has a handful of these strings, so the cache stays small.
 */
export const createHtmlWriter = (readFactory: () => unknown) => {
  const state: PolicyState = { policy: undefined }
  const written = new Map<string, TrustedHTML>()

  return (html: string): string | TrustedHTML => {
    state.policy ??= createPolicy(readFactory())

    if (state.policy === null) return html

    const known = written.get(html)

    if (known !== undefined) return known

    const trusted = state.policy.createHTML(html)

    written.set(html, trusted)

    return trusted
  }
}

/**
 * A TrustedHTML where the browser has Trusted Types (the CSP requires it there), the string
 * itself on the server and elsewhere.
 */
export const toTrustedHtml = createHtmlWriter(() => Reflect.get(globalThis, 'trustedTypes'))

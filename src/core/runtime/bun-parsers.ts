/** The parsers built into Bun that the core uses, with the parts of their API it calls. */
type BunParsers = {
  YAML: { parse: (text: string) => unknown }
}

export type RewriterElement = {
  readonly tagName: string
  readonly attributes: Iterable<[string, string]>
  getAttribute: (name: string) => string | null
  setAttribute: (name: string, value: string) => void
  removeAttribute: (name: string) => void
  remove: () => void
}

type RewriterComment = {
  remove: () => void
}

export type HtmlRewriterInstance = {
  on: (
    selector: string,
    handlers: {
      element?: (element: RewriterElement) => void
      comments?: (comment: RewriterComment) => void
    },
  ) => HtmlRewriterInstance
  onDocument: (handlers: {
    comments?: (comment: RewriterComment) => void
  }) => HtmlRewriterInstance
  transform: (input: string) => string
}

type HtmlRewriterConstructor = new () => HtmlRewriterInstance

const hasFunction = (owner: unknown, key: string) => {
  if (typeof owner !== 'object' || owner === null) return false

  return typeof Reflect.get(owner, key) === 'function'
}

const isBunParsers = (runtime: unknown): runtime is BunParsers => {
  if (typeof runtime !== 'object' || runtime === null) return false

  return hasFunction(Reflect.get(runtime, 'YAML'), 'parse')
}

const isHtmlRewriter = (value: unknown): value is HtmlRewriterConstructor => {
  return typeof value === 'function'
}

/**
 * Bun's own YAML parser, read off the runtime. It is not imported from 'bun': its types
 * redeclare import.meta, which clashes with vite/client in the site's tsconfig. The build, the
 * tests and the tools all run on Bun, so anywhere else is a mistake worth stopping.
 */
export const bunParsers = (): BunParsers => {
  const runtime: unknown = Reflect.get(globalThis, 'Bun')

  if (!isBunParsers(runtime)) {
    throw new Error('Bun.YAML needs the Bun runtime: run the build with bun --bun.')
  }

  return runtime
}

/** Bun's built-in HTMLRewriter (lol-html), read off globalThis to avoid vite/client type clashes. */
export const createHtmlRewriter = (): HtmlRewriterInstance => {
  const ctor: unknown = Reflect.get(globalThis, 'HTMLRewriter')

  if (!isHtmlRewriter(ctor)) {
    throw new Error('HTMLRewriter needs the Bun runtime: run the build with bun --bun.')
  }

  return new ctor()
}

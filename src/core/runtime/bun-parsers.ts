/** The parser built into Bun that the core uses, with the part of its API it calls. */
type BunParsers = {
  YAML: { parse: (text: string) => unknown }
}

const hasFunction = (owner: unknown, key: string) => {
  if (typeof owner !== 'object' || owner === null) return false

  return typeof Reflect.get(owner, key) === 'function'
}

const isBunParsers = (runtime: unknown): runtime is BunParsers => {
  if (typeof runtime !== 'object' || runtime === null) return false

  return hasFunction(Reflect.get(runtime, 'YAML'), 'parse')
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

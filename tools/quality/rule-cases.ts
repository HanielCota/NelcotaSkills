// Each case pairs the diagnostic Oxlint must report with a minimal offending sample.
export const cases: Record<string, [string, string]> = {
  unusedClass: ['eslint(no-unused-vars)', 'class Forgotten {}\n\nexport const active = 1'],
  alternative: ['quality(no-else)', 'if (a) { f() } else { g() }'],
  chained: ['quality(no-else)', 'if (a) { f() } else if (b) { g() }'],
  longBranch: [
    'quality(early-return)',
    'function f(a) { if (a) { x(); y(); z(); return 1 } return 0 }',
  ],
  block: ['eslint(no-empty)', 'if (flag) {}'],
  empty: ['eslint(no-empty-function)', 'function empty() {}'],
  comment: ['quality(no-empty-body)', 'try { run() } catch { /* ignore */ }'],
  complexity: ['eslint(complexity)', `function f(x) { ${'if (x) { g() }\n'.repeat(8)} }`],
  depth: ['eslint(max-depth)', 'if(a){if(b){if(c){if(d){run()}}}}'],
  largeFunction: ['eslint(max-lines-per-function)', `function f() {\n${'run()\n'.repeat(51)}}`],
  largeFile: ['eslint(max-lines)', 'run()\n'.repeat(301)],
  parameters: ['eslint(max-params)', 'function f(a,b,c,d,e) { return a+b+c+d+e }'],
  callbacks: ['eslint(max-nested-callbacks)', 'f(() => f(() => f(() => f(() => g()))))'],
  jsxDepth: [
    'react(jsx-max-depth)',
    '<div><div><div><div><div><div><div/></div></div></div></div></div></div>',
  ],
  equality: ['eslint(eqeqeq)', 'value == 0'],
  nullish: ['eslint(eqeqeq)', 'value != null'],
  reversed: ['eslint(yoda)', '0 < value'],
  sequence: ['oxc(bad-comparison-sequence)', '0 < value < 10'],
  contradiction: ['oxc(const-comparisons)', 'value > 10 && value < 5'],
  doubled: ['oxc(double-comparisons)', 'value === x || value < x'],
  nan: ['eslint(use-isnan)', 'value !== NaN'],
  globalNaN: ['eslint(no-restricted-globals)', 'isNaN(value)'],
  globalFinite: ['eslint(no-restricted-globals)', 'isFinite(value)'],
  implicit: [
    'typescript(strict-boolean-expressions)',
    'export function f(n: number) { if(n) { run() } }',
  ],
  implicitLength: ['unicorn(explicit-length-check)', 'if (!items.length) { run() }'],
  nested: ['eslint(no-nested-ternary)', 'a ? b ? 0 : 1 : 2'],
  text: ['quality(no-ui-literals)', '<button>Save</button>'],
  label: ['quality(no-ui-literals)', '<input aria-label="Name" />'],
  title: ['quality(no-ui-literals)', '<div title="Test status" />'],
  labelExpression: ['quality(no-ui-literals)', '<p>{ok ? "Yes" : "No"}</p>'],
  optionalLabel: ['quality(no-ui-literals)', '<p>{(flag ? "Text" : undefined) ?? other}</p>'],
  alternativeLabel: ['quality(no-ui-literals)', '<p>{(flag && "Text") || other}</p>'],
  placeholder: ['quality(no-ui-literals)', '<input placeholder={"Name"} />'],
  template: ['quality(no-ui-literals)', '<p>{`Hello ${name}`}</p>'],
  tailwindCanonical: [
    'better-tailwindcss(enforce-canonical-classes)',
    '<p className="text-[var(--color-text)]" />',
  ],
  tailwindUnknown: ['better-tailwindcss(no-unknown-classes)', '<p className="text-nope" />'],
  tailwindConflict: ['better-tailwindcss(no-conflicting-classes)', '<p className="p-2 p-4" />'],
  hooks: [
    'react-hooks(rules-of-hooks)',
    'function View() { if (active) { useState(0) } return null }',
  ],
  server: ['quality(require-validator)', 'createServerFn().handler(run)'],
  alias: [
    'quality(require-validator)',
    "import {createServerFn as make} from '@tanstack/react-start'\nmake().middleware([]).handler(run)",
  ],
  savedBuilder: [
    'quality(require-validator)',
    'const base = createServerFn()\n\nexport const read = base.handler(run)',
  ],
  spacing: ['quality(spacing)', 'function f() { const n = 1\nreturn n }'],
  trailingComment: ['quality(spacing)', 'function f() { const n = 1 // why\nreturn n }'],
  importGap: [
    'import(newline-after-import)',
    "import { z } from 'zod'\nexport const schema = z.string()",
  ],
  guardGap: [
    'quality(spacing)',
    'function f(a, b) { if (a) { return 1 }\nif (b) { return 2 } }',
  ],
  hookGap: [
    'quality(spacing)',
    'function View() { const data = useData()\nconst value = data.name }',
  ],
  validationGap: ['quality(spacing)', 'schema.parse(input)\nprocessInput()'],
  testGap: ['quality(spacing)', 'test("a", a)\ntest("b", b)'],
  groups: ['quality(spacing)', '<section>\n<Header />\n<Content />\n</section>'],
  hookStart: [
    'quality(spacing)',
    'function View(id) { const key = [id]\nconst data = useData(key)\n\nreturn data }',
  ],
  setupGap: ['quality(spacing)', 'afterAll(close)\ntest("a", a)'],
  caseGap: ['quality(spacing)', 'switch (a) { case 1: run()\nreturn 1 }'],
  multiline: ['quality(spacing)', '<label>\n<span>\n{a}\n</span>\n<input />\n</label>'],
  deprecated: ['typescript(no-deprecated)', "import {z} from 'zod'\nz.number().finite()"],
  missingValidator: [
    'quality(require-validator)',
    'createServerFn().validator(undefined).handler(run)',
  ],
  nullValidator: [
    'quality(require-validator)',
    'createServerFn().validator(null).handler(run)',
  ],
  'nullValidatorCast.ts': [
    'quality(require-validator)',
    'createServerFn().validator(<never>null).handler(run)',
  ],
  'undefinedValidatorCast.ts': [
    'quality(require-validator)',
    'createServerFn().validator(<never>undefined).handler(run)',
  ],
  emptyTemplateValidator: [
    'quality(require-validator)',
    'createServerFn().validator(``).handler(run)',
  ],
  namespace: ['quality(require-validator)', "start.createServerFn()['handler'](run)"],
  wrapper: ['quality(require-validator)', '(createServerFn() as Builder).handler(run)'],
  concatenated: ['quality(no-ui-literals)', '<p>{"Notice for " + name}</p>'],
  childProp: ['quality(no-ui-literals)', '<Label children="Text" />'],
  templateAttr: ['quality(no-ui-literals)', '<img alt={`Image of ${name}`} />'],
  grouped: ['quality(no-ui-literals)', '<button>{("Save" as const)}</button>'],
  notANumber: ['eslint(no-restricted-properties)', 'globalThis.isNaN(value)'],
  missingAlt: ['jsx-a11y(alt-text)', '<img src="/logo.svg" />'],
  duplicate: ['react(jsx-no-duplicate-props)', '<input disabled disabled />'],
  key: ['react(jsx-key)', 'items.map(() => <li />)'],
  unused: ['eslint(no-unused-vars)', 'import {unused} from "./unused"'],
  unreachable: ['eslint(no-unreachable)', 'function f() {return 1; run()}'],
  debugger: ['eslint(no-debugger)', 'debugger'],
  unsafeVoid: ['typescript(no-floating-promises)', 'void Promise.resolve(1)'],
  implicitString: [
    'typescript(strict-boolean-expressions)',
    'function f(x: string) {if (x) { run() }}',
  ],
  equalNan: ['eslint(use-isnan)', 'value === NaN'],
  serverOnly: [
    'eslint(no-restricted-imports)',
    "import { read } from './server/read.server'\nread()",
  ],
  privateSideEffect: ['eslint(no-restricted-imports)', "import './server/read.server'"],
  privateNamespace: [
    'eslint(no-restricted-imports)',
    "import * as db from './read.server.ts'\ndb.read()",
  ],
  privateExport: ['eslint(no-restricted-imports)', "export * from './read.server'"],
  nodeInBrowser: [
    'eslint(no-restricted-imports)',
    "import { readFile } from 'node:fs'\nreadFile",
  ],
  coreInBrowser: [
    'eslint(no-restricted-imports)',
    "import { readSkills } from '#core'\nreadSkills",
  ],
  deepModule: [
    'eslint(no-restricted-imports)',
    "import { read } from '#modules/catalog/catalog.service'\nread",
  ],
  browserEnv: [
    'eslint(no-restricted-globals)',
    'export const secret = process.env.DATABASE_URL',
  ],
  browserBun: ['eslint(no-restricted-globals)', 'export const secret = Bun.env.DATABASE_URL'],
  'nodeInOperations.operations.ts': [
    'eslint(no-restricted-imports)',
    "import { readFile } from 'node:fs'\nreadFile",
  ],
  defaultExport: ['import(no-default-export)', 'export default 1'],
  floating: ['typescript(no-floating-promises)', 'Promise.resolve(1)'],
  misused: ['typescript(no-misused-promises)', 'if (Promise.resolve(true)) { run() }'],
  anyType: ['typescript(no-explicit-any)', 'export type Value = any'],
  assertion: ['typescript(no-non-null-assertion)', 'export const result = value!'],
  suppression: ['typescript(ban-ts-comment)', '// @ts-ignore\nrun()'],
  declaration: ['eslint(func-style)', 'export function named() { return 1 }'],
  narrowing: [
    'typescript(no-unsafe-type-assertion)',
    'export const read = (value: string | number) => value as string',
  ],
  thrownText: ['typescript(only-throw-error)', "throw 'failed'"],
  partialSwitch: [
    'typescript(switch-exhaustiveness-check)',
    "export const size = (kind: 'a' | 'b') => { switch (kind) { case 'a': return 1 } }",
  ],
  shadowed: [
    'eslint(no-shadow)',
    'const value = 1\nexport const twice = (value: number) => value * 2',
  ],
  lonelyIf: ['eslint(no-lonely-if)', 'if (a) { run() } else { if (b) { stop() } }'],
  uselessFragment: ['react(jsx-no-useless-fragment)', '<>{value}</>'],
}

export const valid = `import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'

export const read = createServerFn({ method: 'GET' }).validator(z.void()).handler(() => 'else')

export const validRange = (value: number) => {
  if (!Number.isFinite(value)) {
    return false
  }

  return value > 0 && value < 10
}

export const shortBranch = (value: number) => {
  if (value > 0) {
    console.info(value)
    console.info(value)

    return value
  }

  return 0
}

export const longTail = (value: number) => {
  if (value > 0) {
    console.info(value)
    console.info(value)
    console.info(value)

    return value
  }

  return (
    value * 2 +
    1
  )
}

export const branchWithoutExit = (value: number) => {
  if (value > 0) {
    console.info(value)
    console.info(value)
    console.info(value)
    console.info(value)
  }

  return value
}

export const throwTail = (value: number) => {
  if (value > 0) {
    console.info(value)
    console.info(value)
    console.info(value)

    return value
  }

  throw new RangeError('value')
}

// use_ is not a hook name: plain values keep no blank line between them.
const use_total = (value: number) => value + 1

export const notHook = (value: number) => {
  const total = use_total(value)
  const doubled = total * 2

  return doubled
}

export const link = <a data-word="else" href="/else">https://example.com</a>

export const Status = ({ code, label }: { code: string; label?: string }) => {
  return <p>{code === 'ready' && (label ?? code)}</p>
}

export const Note = ({ code }: { code: string }) => {
  return (
    <p>
      <strong>
        {code}
      </strong>{' '}
      <em>{code}</em>
    </p>
  )
}

export const icon = (
  <svg>
    <g>
      <path d="M0 0" />
    </g>
    <path d="M1 1" />
  </svg>
)
`

// Private modules live in server folders, the only place allowed to use Node and Bun.
export const validServer = `import { readFile } from 'node:fs/promises'

export const read = async () => {
  const text = await readFile('package.json', 'utf8')

  return text.length
}
`

// A server function file imports its private module directly: the Start compiler keeps it out
// of the browser, and its import protection fails the build if anything else reaches it.
export const handler = `import { createServerFn as make } from '@tanstack/react-start'
import { z } from 'zod'

import { read as readPrivate } from './server/read.server'

export const read = make({ method: 'GET' }).validator(z.void()).handler(() => readPrivate())
`

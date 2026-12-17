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
  hooks: [
    'react-hooks(rules-of-hooks)',
    'function View() { if (active) { useState(0) } return null }',
  ],
  server: ['quality(require-validator)', 'createServerFn().handler(run)'],
  alias: [
    'quality(require-validator)',
    "import {createServerFn as make} from '@tanstack/react-start'\nmake().middleware([]).handler(run)",
  ],
  spacing: ['quality(spacing)', 'function f() { const n = 1\nreturn n }'],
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
  computedPath: [
    'quality(server-import)',
    'export const load = (path: string) => import(path)',
  ],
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
  clientImport: ['quality(server-import)', "export const read = () => import('./read.server')"],
  serverFolder: [
    'quality(server-import)',
    "export const load = () => import('./server/users')",
  ],
  fakeHandler: [
    'quality(server-import)',
    "builder.validator(schema).handler(() => import('./read.server'))",
  ],
  fakeSource: [
    'quality(server-import)',
    "import { createServerFn } from 'other'\ncreateServerFn().validator(schema).handler(() => import('./read.server'))",
  ],
  shadow: [
    'quality(server-import)',
    "import { createServerFn } from '@tanstack/react-start'\nexport function f(createServerFn) { return createServerFn().validator(schema).handler(() => import('./read.server')) }",
  ],
  invalidHandler: [
    'quality(server-import)',
    "import { createServerFn } from '@tanstack/react-start'\ncreateServerFn().validator(null).handler(() => import('./server/read.server'))",
  ],
  'castHandler.ts': [
    'quality(server-import)',
    "import { createServerFn } from '@tanstack/react-start'\ncreateServerFn().validator(<never>null).handler(() => import('./server/read.server'))",
  ],
  templateHandler: [
    'quality(server-import)',
    "import { createServerFn } from '@tanstack/react-start'\ncreateServerFn().validator(``).handler(() => import('./server/read.server'))",
  ],
  browserEnv: [
    'eslint(no-restricted-globals)',
    'export const secret = process.env.DATABASE_URL',
  ],
  browserBun: ['eslint(no-restricted-globals)', 'export const secret = Bun.env.DATABASE_URL'],
  zipInBrowser: ['eslint(no-restricted-imports)', "import { zipSync } from 'fflate'\nzipSync"],
  defaultExport: ['import(no-default-export)', 'export default 1'],
  floating: ['typescript(no-floating-promises)', 'Promise.resolve(1)'],
  misused: ['typescript(no-misused-promises)', 'if (Promise.resolve(true)) { run() }'],
  anyType: ['typescript(no-explicit-any)', 'export type Value = any'],
  assertion: ['typescript(no-non-null-assertion)', 'export const result = value!'],
  suppression: ['typescript(ban-ts-comment)', '// @ts-ignore\nrun()'],
}

export const valid = `import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'

export const read = createServerFn({ method: 'GET' }).validator(z.void()).handler(() => 'else')

export function validRange(value: number) {
  if (!Number.isFinite(value)) {
    return false
  }

  return value > 0 && value < 10
}

export function shortBranch(value: number) {
  if (value > 0) {
    console.info(value)
    console.info(value)

    return value
  }

  return 0
}

export function longTail(value: number) {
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

export function branchWithoutExit(value: number) {
  if (value > 0) {
    console.info(value)
    console.info(value)
    console.info(value)
    console.info(value)
  }

  return value
}

export function throwTail(value: number) {
  if (value > 0) {
    console.info(value)
    console.info(value)
    console.info(value)

    return value
  }

  throw new RangeError('value')
}

export const link = <a className="else" href="/else">https://example.com</a>

export function Status({ code, label }: { code: string; label?: string }) {
  return <p>{code === 'ready' && (label ?? code)}</p>
}

export function Note({ code }: { code: string }) {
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

export const handler = `import { createServerFn as make } from '@tanstack/react-start'
import { z } from 'zod'

export const read = make({ method: 'GET' }).validator(z.void()).handler(async () => {
  const { read: readPrivate } = await import('./server/read.server')

  return readPrivate()
})
`

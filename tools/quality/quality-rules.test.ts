import { describe, it } from 'bun:test'

import { RuleTester } from 'oxlint/plugins-dev'

import plugin from './quality-plugin.ts'
import { cases, handler, valid, validServer } from './rule-cases.ts'

// Each rule of the plugin runs alone on the samples of rule-cases.ts, without the project config.
// check-rules.ts still lints the same samples through oxlint.config.ts, overrides included.
RuleTester.describe = describe
// Setting `it` makes RuleTester read `it.only`, which Bun refuses when CI is set. No case uses only.
RuleTester.it = (text, fn) => it(text, fn)

type Lang = 'ts' | 'tsx'

const langOf = (name: string): Lang => (name.endsWith('.ts') ? 'ts' : 'tsx')

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'tsx' } } })

const samples = [valid, validServer, handler]

// Both branches of the ternary are visible text.
const errorCounts: Record<string, number> = { labelExpression: 2 }

// spacing fixes by adding the missing blank line.
const fixes: Record<string, string> = {
  spacing: 'function f() { const n = 1\n\nreturn n }',
  trailingComment: 'function f() { const n = 1 // why\n\nreturn n }',
  guardGap: 'function f(a, b) { if (a) { return 1 }\n\nif (b) { return 2 } }',
  hookGap: 'function View() { const data = useData()\n\nconst value = data.name }',
  validationGap: 'schema.parse(input)\n\nprocessInput()',
  testGap: 'test("a", a)\n\ntest("b", b)',
  groups: '<section>\n<Header />\n\n<Content />\n</section>',
  hookStart:
    'function View(id) { const key = [id]\n\nconst data = useData(key)\n\nreturn data }',
  setupGap: 'afterAll(close)\n\ntest("a", a)',
  caseGap: 'switch (a) { case 1: run()\n\nreturn 1 }',
  multiline: '<label>\n<span>\n{a}\n</span>\n\n<input />\n</label>',
}

const invalidFor = (rule: string) =>
  Object.entries(cases)
    .filter(([, [code]]) => code === `quality(${rule})`)
    .map(([name, [, code]]) => {
      const output = fixes[name]
      const test = {
        name,
        code,
        languageOptions: { parserOptions: { lang: langOf(name) } },
        errors: errorCounts[name] ?? 1,
      }

      if (output === undefined) return test

      return { ...test, output }
    })

for (const [name, rule] of Object.entries(plugin.rules)) {
  tester.run(name, rule, { valid: samples, invalid: invalidFor(name) })
}

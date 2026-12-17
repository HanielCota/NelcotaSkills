import type { ESTree, Rule } from '@oxlint/plugins'

import { memberName, unwrap, hasValidatorArgument } from './ast.ts'

// Walks a call chain back to its start. True when it starts at createServerFn, or at a builder
// saved in a variable without a validator, and no .validator(schema) sits on the way.
const missingValidator = (call: ESTree.Node, factories: Set<string>, builders: Set<string>) => {
  let step = unwrap(call)

  while (step.type === 'CallExpression') {
    const { callee } = step

    if (callee.type === 'Identifier') {
      return factories.has(callee.name)
    }

    const method = memberName(callee)

    if (method === 'createServerFn') {
      return true
    }

    if (method === 'validator' && hasValidatorArgument(step)) {
      return false
    }

    if (callee.type !== 'MemberExpression') {
      return false
    }

    step = unwrap(callee.object)
  }

  return step.type === 'Identifier' && builders.has(step.name)
}

export const requireValidator: Rule = {
  create(context) {
    const factories = new Set(['createServerFn'])
    const builders = new Set<string>()

    return {
      ImportSpecifier(node) {
        if (node.imported.type === 'Identifier' && node.imported.name === 'createServerFn') {
          factories.add(node.local.name)
        }
      },
      // `const base = createServerFn()` then `base.handler(run)` still has no validator.
      VariableDeclarator(node) {
        if (node.id.type !== 'Identifier' || node.init === null) {
          return
        }

        if (missingValidator(node.init, factories, builders)) {
          builders.add(node.id.name)
        }
      },
      CallExpression(node) {
        const { callee } = node

        if (callee.type !== 'MemberExpression' || memberName(callee) !== 'handler') {
          return
        }

        if (missingValidator(callee.object, factories, builders)) {
          context.report({ node, message: 'Add .validator(schema) before .handler().' })
        }
      },
    }
  },
}

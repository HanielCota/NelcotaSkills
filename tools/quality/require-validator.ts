import type { ESTree, Rule } from '@oxlint/plugins'

import { memberName, unwrap, hasValidatorArgument } from './ast.ts'

const missingValidator = (call: ESTree.Node, factories: Set<string>) => {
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

  return false
}

export const requireValidator: Rule = {
  create(context) {
    const factories = new Set(['createServerFn'])

    return {
      ImportSpecifier(node) {
        if (node.imported.type === 'Identifier' && node.imported.name === 'createServerFn') {
          factories.add(node.local.name)
        }
      },
      CallExpression(node) {
        const { callee } = node

        if (callee.type !== 'MemberExpression' || memberName(callee) !== 'handler') {
          return
        }

        if (missingValidator(callee.object, factories)) {
          context.report({ node, message: 'Add .validator(schema) before .handler().' })
        }
      },
    }
  },
}

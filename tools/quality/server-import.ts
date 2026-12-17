import type { Context, ESTree, Rule } from '@oxlint/plugins'

import { hasValidatorArgument, memberName, unwrap } from './ast.ts'

type Identifier = Extract<ESTree.Node, { type: 'Identifier' }>

function binding(context: Context, id: Identifier) {
  let scope = context.sourceCode.getScope(id)

  while (!scope.set.has(id.name) && scope.upper !== null) {
    scope = scope.upper
  }

  const definition = scope.set.get(id.name)?.defs[0]

  if (definition?.parent?.type !== 'ImportDeclaration') {
    return undefined
  }

  if (definition.parent.source.value !== '@tanstack/react-start') {
    return undefined
  }

  return definition.node
}

function namedFactory(context: Context, id: Identifier) {
  const specifier = binding(context, id)

  return (
    specifier?.type === 'ImportSpecifier' &&
    specifier.imported.type === 'Identifier' &&
    specifier.imported.name === 'createServerFn'
  )
}

function isFactory(context: Context, callee: ESTree.Node) {
  if (callee.type === 'Identifier') {
    return namedFactory(context, callee)
  }

  if (callee.type !== 'MemberExpression' || memberName(callee) !== 'createServerFn') {
    return false
  }

  return (
    callee.object.type === 'Identifier' &&
    binding(context, callee.object)?.type === 'ImportNamespaceSpecifier'
  )
}

function validatedFactory(context: Context, expression: ESTree.Node) {
  let step = unwrap(expression)
  let validated = false

  while (step.type === 'CallExpression') {
    const { callee } = step

    if (isFactory(context, callee)) {
      return validated
    }

    if (callee.type !== 'MemberExpression') {
      return false
    }

    const method = memberName(callee)

    if (method === 'validator') {
      validated = hasValidatorArgument(step)
    }

    if (method !== 'validator' && method !== 'middleware') {
      return false
    }

    step = unwrap(callee.object)
  }

  return false
}

function containingFunction(node: ESTree.ImportExpression) {
  let parent = node.parent

  while (parent.type !== 'Program') {
    if (parent.type === 'ArrowFunctionExpression' || parent.type === 'FunctionExpression') {
      return parent
    }

    if (parent.type === 'FunctionDeclaration') {
      return undefined
    }

    parent = parent.parent
  }

  return undefined
}

function inHandler(context: Context, node: ESTree.ImportExpression) {
  const callback = containingFunction(node)
  const call = callback?.parent

  if (call?.type !== 'CallExpression' || call.arguments[0] !== callback) {
    return false
  }

  const { callee } = call

  return (
    callee.type === 'MemberExpression' &&
    memberName(callee) === 'handler' &&
    validatedFactory(context, callee.object)
  )
}

export const serverImport: Rule = {
  create(context) {
    return {
      ImportExpression(node) {
        const source = unwrap(node.source)
        const path = source.type === 'Literal' ? source.value : undefined

        if (typeof path === 'string' && !/(^|\/)server\/|\.server(?:[.?#]|$)/i.test(path)) {
          return
        }

        if (typeof path === 'string' && inHandler(context, node)) {
          return
        }

        context.report({
          node,
          message:
            'Use a literal import and load private modules only in a validated Start handler.',
        })
      },
    }
  },
}

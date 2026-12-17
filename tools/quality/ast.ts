import type { ESTree } from '@oxlint/plugins'

export const memberName = (node: ESTree.Node) => {
  if (node.type !== 'MemberExpression') {
    return undefined
  }

  if (node.computed) {
    return node.property.type === 'Literal' ? node.property.value : undefined
  }

  return node.property.name
}

export const unwrap = (node: ESTree.Node): ESTree.Node => {
  if (
    node.type === 'TSAsExpression' ||
    node.type === 'TSTypeAssertion' ||
    node.type === 'TSSatisfiesExpression' ||
    node.type === 'TSNonNullExpression' ||
    node.type === 'ChainExpression'
  ) {
    return unwrap(node.expression)
  }

  return node
}

export const hasValidatorArgument = (call: ESTree.CallExpression) => {
  const argument = call.arguments[0]

  if (argument === undefined) {
    return false
  }

  const schema = unwrap(argument)

  if (schema.type === 'Identifier') {
    return schema.name !== 'undefined'
  }

  return (
    schema.type !== 'Literal' &&
    schema.type !== 'TemplateLiteral' &&
    schema.type !== 'UnaryExpression'
  )
}

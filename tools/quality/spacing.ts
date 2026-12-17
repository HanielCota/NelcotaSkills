import type { Context, ESTree, Rule } from '@oxlint/plugins'

import { separate } from './blank-line.ts'
import { inspectJsx } from './spacing-jsx.ts'

const boundaries = new Set([
  'FunctionDeclaration',
  'ClassDeclaration',
  'IfStatement',
  'TryStatement',
  'ForStatement',
  'ForOfStatement',
  'ForInStatement',
  'WhileStatement',
  'SwitchStatement',
])
const exits = new Set([
  'ReturnStatement',
  'ThrowStatement',
  'ContinueStatement',
  'BreakStatement',
])
const types = new Set(['TSInterfaceDeclaration', 'TSTypeAliasDeclaration'])
const tests = new Set(['it', 'test', 'describe'])
const setups = new Set(['beforeAll', 'afterAll', 'beforeEach', 'afterEach'])

const callName = (node: ESTree.Node | null | undefined) => {
  if (node?.type !== 'CallExpression') {
    return ''
  }

  const { callee } = node

  if (callee.type === 'Identifier') {
    return callee.name
  }

  if (callee.type === 'MemberExpression' && callee.property.type === 'Identifier') {
    return callee.property.name
  }

  return ''
}

const declarationOf = (statement: ESTree.Statement) => {
  return 'declaration' in statement ? (statement.declaration ?? statement) : statement
}

const suiteKind = (name: string) => {
  if (tests.has(name)) {
    return 'test'
  }

  return setups.has(name) ? 'setup' : undefined
}

const kind = (statement: ESTree.Statement) => {
  const node = declarationOf(statement)

  if (types.has(node.type)) {
    return 'type'
  }

  if (node.type === 'VariableDeclaration') {
    return valueKind(node.declarations[0]?.init)
  }

  if (node.type === 'ExpressionStatement' && node.expression.type === 'CallExpression') {
    return suiteKind(callName(node.expression)) ?? valueKind(node.expression)
  }

  return node.type
}

const valueKind = (value: ESTree.Expression | null | undefined) => {
  if (['ArrowFunctionExpression', 'FunctionExpression'].includes(value?.type ?? '')) {
    return 'FunctionDeclaration'
  }

  const name = callName(value)

  // The same test React's rules of hooks use: use_total or useless are plain functions.
  if (/^use[A-Z0-9]/.test(name)) {
    return 'hook'
  }

  if (['parse', 'safeParse', 'parseAsync', 'safeParseAsync'].includes(name)) {
    return 'validation'
  }

  return 'value'
}

const needsGap = (left: string, right: string) => {
  if (left === 'ImportDeclaration') {
    return false
  }

  if (boundaries.has(left) || boundaries.has(right) || exits.has(right)) {
    return true
  }

  if (['type', 'hook', 'validation', 'setup'].includes(left)) {
    return left !== right
  }

  if (['hook', 'setup'].includes(right)) {
    return left !== right
  }

  return right === 'test'
}

const inspectBody = (context: Context, body: ESTree.Statement[]) => {
  for (let i = 1; i < body.length; i++) {
    const left = body[i - 1]
    const right = body[i]

    if (left !== undefined && right !== undefined && needsGap(kind(left), kind(right))) {
      separate(context, left, right)
    }
  }
}

export const spacing: Rule = {
  meta: { fixable: 'whitespace' },
  create(context) {
    return {
      Program: (node) => inspectBody(context, node.body),
      BlockStatement: (node) => inspectBody(context, node.body),
      SwitchCase: (node) => inspectBody(context, node.consequent),
      JSXElement: (node) => inspectJsx(context, node),
      JSXFragment: (node) => inspectJsx(context, node),
    }
  },
}

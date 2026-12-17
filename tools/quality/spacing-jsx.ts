import type { Context, ESTree } from '@oxlint/plugins'

import { separate, spansLines } from './blank-line.ts'

const groups = new Set([
  'article',
  'aside',
  'div',
  'fieldset',
  'footer',
  'form',
  'header',
  'main',
  'nav',
  'ol',
  'section',
  'ul',
  'p',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'table',
])

// Line breaks inside SVG drawings carry no meaning for the reader.
const drawings = new Set(['svg', 'g', 'defs', 'clipPath', 'mask', 'pattern', 'symbol'])

type Parent = ESTree.JSXElement | ESTree.JSXFragment
type Child = ESTree.JSXChild

const tagName = (node: Child | Parent) => {
  if (node.type !== 'JSXElement') {
    return ''
  }

  const tag = node.openingElement.name

  return tag.type === 'JSXIdentifier' ? tag.name : ''
}

const isGroup = (node: Child) => {
  const name = tagName(node)

  return (
    name.length > 0 && (groups.has(name) || name.charAt(0) === name.charAt(0).toUpperCase())
  )
}

const isComment = (node: Child) => {
  return node.type === 'JSXExpressionContainer' && node.expression.type === 'JSXEmptyExpression'
}

const isSpacer = (node: Child) => {
  if (node.type !== 'JSXExpressionContainer') {
    return false
  }

  const { expression } = node

  if (expression.type === 'Literal') {
    return typeof expression.value === 'string' && expression.value.trim().length === 0
  }

  return expression.type === 'TemplateLiteral' && expression.expressions.length === 0
}

// Prose decides the rendered spaces, so the formatter owns its line breaks.
const hasProse = ({ children }: Parent) => {
  return children.some(
    (child) => (child.type === 'JSXText' && child.value.trim().length > 0) || isSpacer(child),
  )
}

const isMultilineSpace = (node: Child | undefined) => {
  return node?.type === 'JSXText' && node.value.includes('\n')
}

const needsGap = (left: Child, right: Child) => {
  if (isComment(left) || isComment(right)) {
    return false
  }

  return (isGroup(left) && isGroup(right)) || spansLines(left) || spansLines(right)
}

export const inspectJsx = (context: Context, parent: Parent) => {
  if (drawings.has(tagName(parent)) || hasProse(parent)) {
    return
  }

  const { children } = parent

  for (let i = 2; i < children.length; i++) {
    const left = children[i - 2]
    const right = children[i]

    if (left === undefined || right === undefined || !isMultilineSpace(children[i - 1])) {
      continue
    }

    if (needsGap(left, right)) {
      separate(context, left, right)
    }
  }
}

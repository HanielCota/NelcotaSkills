import type { Context, ESTree, Rule } from '@oxlint/plugins'

import { unwrap } from './ast.ts'

const visibleAttributes = new Set([
  'alt',
  'aria-label',
  'aria-description',
  'aria-placeholder',
  'aria-valuetext',
  'aria-roledescription',
  'placeholder',
  'title',
  'label',
  'description',
  'tooltip',
  'children',
])

const isVisible = (attribute: ESTree.JSXAttribute) => {
  if (attribute.name.type !== 'JSXIdentifier') {
    return false
  }

  if (visibleAttributes.has(attribute.name.name)) {
    return true
  }

  if (attribute.name.name !== 'value' || attribute.parent.type !== 'JSXOpeningElement') {
    return false
  }

  return attribute.parent.attributes.some(
    (prop) =>
      prop.type === 'JSXAttribute' &&
      prop.name.name === 'type' &&
      prop.value?.type === 'Literal' &&
      ['button', 'reset', 'submit'].includes(prop.value.value),
  )
}

const isInterfaceText = (value: unknown) => {
  if (typeof value !== 'string') {
    return false
  }

  const text = value.trim()

  if (text.length === 0 || text.startsWith('/')) {
    return false
  }

  const isUrl = ['https:', 'http:', 'mailto:', 'tel:'].some((prefix) => text.startsWith(prefix))

  return !isUrl || !URL.canParse(text)
}

const checkText = (context: Context, expression: ESTree.Node) => {
  const node = unwrap(expression)

  if (node.type === 'BinaryExpression' && node.operator === '+') {
    checkText(context, node.left)
    checkText(context, node.right)

    return
  }

  if (node.type === 'ConditionalExpression') {
    checkText(context, node.consequent)
    checkText(context, node.alternate)

    return
  }

  if (node.type === 'LogicalExpression') {
    if (node.operator !== '&&') {
      checkText(context, node.left)
    }

    checkText(context, node.right)

    return
  }

  inspectLiteral(context, node)
}

const inspectLiteral = (context: Context, node: ESTree.Node) => {
  if (node.type !== 'TemplateLiteral' && node.type !== 'JSXText' && node.type !== 'Literal') {
    return
  }

  const value =
    node.type === 'TemplateLiteral'
      ? node.quasis.map((item) => item.value.raw).join('')
      : node.value

  if (isInterfaceText(value)) {
    context.report({ node, message: 'Read visible text from the translation catalog.' })
  }
}

export const noUiLiterals: Rule = {
  create(context) {
    return {
      JSXText(node) {
        checkText(context, node)
      },
      JSXAttribute(node) {
        if (isVisible(node) && node.value !== null) {
          checkText(context, node.value)
        }
      },
      JSXExpressionContainer(node) {
        const { parent } = node

        if (parent.type === 'JSXAttribute' && !isVisible(parent)) {
          return
        }

        checkText(context, node.expression)
      },
    }
  },
}

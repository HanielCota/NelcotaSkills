import type { Context, ESTree } from '@oxlint/plugins'

export const spansLines = (node: ESTree.Node) => {
  return node.loc.start.line !== node.loc.end.line
}

// Reports a missing blank line between two adjacent nodes, unless a comment sits between them.
export const separate = (context: Context, left: ESTree.Node, right: ESTree.Node) => {
  const gap = right.loc.start.line - left.loc.end.line

  if (gap > 1) {
    return
  }

  const { text } = context.sourceCode

  // Object properties keep their comma between them; anything else means a comment.
  const between = text.slice(left.range[1], right.range[0]).trim()

  if (between.length > 0 && between !== ',') {
    return
  }

  const lineStart = text.lastIndexOf('\n', right.range[0] - 1) + 1

  context.report({
    node: right,
    message: 'Separate logical groups with one blank line.',
    fix: (fixer) => {
      if (gap === 0) {
        return fixer.insertTextAfter(left, '\n\n')
      }

      return fixer.insertTextBeforeRange([lineStart, lineStart], '\n')
    },
  })
}

import type { ESTree, Rule } from '@oxlint/plugins'

export const noElse: Rule = {
  create(context) {
    return {
      IfStatement(node) {
        if (node.alternate !== null) {
          context.report({
            node: node.alternate,
            message: 'Use a guard clause instead of else.',
          })
        }
      },
    }
  },
}

export const noEmptyBody: Rule = {
  create(context) {
    return {
      BlockStatement(node) {
        if (node.body.length === 0) {
          context.report({ node, message: 'Empty blocks cannot be justified by a comment.' })
        }
      },
    }
  },
}

const hasLongBranch = (node: ESTree.Statement | undefined) => {
  if (node?.type !== 'IfStatement' || node.alternate !== null) {
    return false
  }

  const branch = node.consequent

  if (branch.type !== 'BlockStatement' || branch.body.length < 4) {
    return false
  }

  return ['ReturnStatement', 'ThrowStatement'].includes(branch.body.at(-1)?.type ?? '')
}

export const earlyReturn: Rule = {
  create(context) {
    return {
      BlockStatement(node) {
        const last = node.body.at(-1)
        const previous = node.body.at(-2)

        if (
          last?.type !== 'ReturnStatement' ||
          previous === undefined ||
          !hasLongBranch(previous)
        ) {
          return
        }

        if (last.loc.start.line === last.loc.end.line) {
          context.report({ node: previous, message: 'Consider guarding the short exit first.' })
        }
      },
    }
  },
}

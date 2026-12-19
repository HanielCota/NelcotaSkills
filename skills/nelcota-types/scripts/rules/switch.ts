// A switch over a union of literals that leaves members out: they fall through, or into a default that hides them.

import type { AstNode, LiteralKey } from '../engine/engine.types.ts'
import { draft, is, quote, type Context } from './context.ts'

const MIN_MEMBERS = 2

export const literalLabel = (key: LiteralKey) => {
  if (key.startsWith('s:')) return JSON.stringify(key.slice(2))

  if (key.startsWith('n:') || key.startsWith('b:')) return key.slice(2)


  return key
}

// Every literal the cases match, or null when a case is not a literal (then the switch is not over the union).
const coveredBy = <N extends AstNode>(context: Context<N>, clauses: N[]) => {
  const covered = new Set<LiteralKey>()

  for (const clause of clauses) {
    if (!is(context, clause, 'CaseClause')) continue

    const test = context.engine.field(clause, 'expression')
    const literals = test === null ? null : (context.engine.typeOf(test)?.literals ?? null)

    if (literals === null) return null

    for (const literal of literals) covered.add(literal)
  }

  return covered
}

// What the switch is over, when it is a union of literals: the subject, every member and the clauses.
const shapeOf = <N extends AstNode>(context: Context<N>, node: N) => {
  const subject = context.engine.field(node, 'expression')
  const block = context.engine.field(node, 'caseBlock')
  const members = subject === null ? null : (context.engine.typeOf(subject)?.literals ?? null)

  if (subject === null || block === null || members === null || members.length < MIN_MEMBERS) return null


  return { subject, members, clauses: context.engine.items(block, 'clauses') }
}

export const visitSwitch = <N extends AstNode>(context: Context<N>, node: N) => {
  const shape = shapeOf(context, node)

  if (shape === null) return


  const { subject, members, clauses } = shape
  const covered = coveredBy(context, clauses)
  const missing = covered === null ? [] : members.filter((member) => !covered.has(member))

  if (missing.length === 0) return


  const list = missing.map(literalLabel).join(', ')
  const hasDefault = clauses.some((clause) => is(context, clause, 'DefaultClause'))
  const at = context.engine.start(node)

  if (hasDefault) {
    context.report(draft('default-swallows', at, `${list} fall into \`default\` unnamed; a member added to the type later will too, with no error`))

    return
  }

  context.report(draft('non-exhaustive', at, `${quote(context, subject)} can also be ${list}: no case handles it, and nothing says so`))
}

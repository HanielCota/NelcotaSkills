// Casts and `!`: places where the code tells the compiler what a value is instead of letting it check.

import type { AstNode } from '../engine/engine.types.ts'
import { draft, is, isCast, originOf, outerOf, quote, textOf, unwrap, type Context } from './context.ts'

// `as unknown as T`: the inner cast to unknown or any exists only to get past the check of the outer one.
const doubleCast = <N extends AstNode>(context: Context<N>, node: N, inner: N) => {
  const through = context.engine.field(inner, 'type')
  const middle = through === null ? null : context.engine.typeOf(through)

  if (middle === null || !(middle.isAny || middle.isUnknown)) return false


  const target = context.engine.field(node, 'type')
  const value = context.engine.field(inner, 'expression')

  if (target === null || value === null) return false


  context.report(draft('double-cast', context.engine.start(node), `${quote(context, value)} passes through \`${middle.text}\` to become \`${quote(context, target)}\`: neither step is checked`))

  return true
}

// `{ '--gap': spacing } as CSSProperties`: React's style type has no CSS variables, so this cast only adds them.
const isCustomPropertyStyle = <N extends AstNode>(context: Context<N>, value: N) => {
  const inner = unwrap(context, value)
  const properties = is(context, inner, 'ObjectLiteralExpression') ? context.engine.items(inner, 'properties') : []

  return (
    properties.length > 0 &&
    properties.every((property) => {
      const name = context.engine.field(property, 'name')

      return name !== null && /^['"]--/.test(textOf(context, name))
    })
  )
}

// Both types, when the cast claims a type of its own: not to any or unknown (explicit-any and widening),
// not to a type parameter (generic-cast), and not where the checker already failed.
const castTypes = <N extends AstNode>(context: Context<N>, value: N, target: N) => {
  const from = context.engine.typeOf(value)
  const to = context.engine.typeOf(target)

  if (from === null || to === null || from.isError || to.isError) return null

  if (to.isAny || to.isUnknown || to.hasTypeParameter) return null


  return { from, to }
}

const judgeCast = <N extends AstNode>(context: Context<N>, node: N, value: N, target: N) => {
  const types = castTypes(context, value, target)

  if (types === null) return


  const { from } = types
  const at = context.engine.start(node)

  if (from.isAny || from.isUnknown) {
    context.report(draft('unchecked-any', at, `${originOf(context, value)} is \`${from.isAny ? 'any' : 'unknown'}\`: \`as ${quote(context, target)}\` is a promise nothing checks`, originOf(context, value)))

    return
  }

  if (context.engine.isAssignable(value, target) !== false || isCustomPropertyStyle(context, value)) return


  context.report(draft('narrowing-cast', at, `${quote(context, value)} is \`${from.text}\`; \`as ${quote(context, target)}\` claims more than that, and nothing checks it`))
}

export const visitCast = <N extends AstNode>(context: Context<N>, node: N) => {
  const value = context.engine.field(node, 'expression')
  const target = context.engine.field(node, 'type')

  if (value === null || target === null || textOf(context, target) === 'const') return

  // In a chain, the outermost cast reports.
  if (isCast(context, outerOf(context, node))) return


  const inner = unwrap(context, value)

  if (isCast(context, inner) && doubleCast(context, node, inner)) return


  judgeCast(context, node, value, target)
}

export const visitNonNull = <N extends AstNode>(context: Context<N>, node: N) => {
  const value = context.engine.field(node, 'expression')
  const type = value === null ? null : context.engine.typeOf(value)

  if (value === null || type === null || !type.hasNullish) return


  context.report(draft('non-null', context.engine.start(node), `${quote(context, value)} is \`${type.text}\`; \`!\` says it is never null or undefined, and nothing checks it`))
}

export const visitAnyKeyword = <N extends AstNode>(context: Context<N>, node: N) => {
  const holder = context.engine.field(node, 'parent')
  const cause = isCast(context, holder) ? '`as any` turns off checking for this value and everything it reaches' : '`any` here turns off checking for every value that passes through it'

  context.report(draft('explicit-any', context.engine.start(node), cause))
}


// A generic function whose type parameter appears in no parameter: the caller picks T with <…> and the body casts
// an unchecked value to it. Every call is a cast the compiler cannot see, so the finding sits on the function, once.

import type { AstNode } from '../engine/engine.types.ts'
import { draft, is, isCast, quote, textOf, unwrap, type Context, type Draft } from './context.ts'

type Site = { path: string; offset: number }

type Candidate = { draft: Draft; path: string; key: string | null }

export type GenericState = { candidates: Candidate[]; calls: Map<string, Site[]> }

export const newGenericState = (): GenericState => ({ candidates: [], calls: new Map() })

const descendants = <N extends AstNode>(context: Context<N>, node: N): N[] => context.engine.children(node).flatMap((child) => [child, ...descendants(context, child)])

const referencedNames = <N extends AstNode>(context: Context<N>, nodes: N[]) => {
  const references = nodes.flatMap((node) => [node, ...descendants(context, node)]).filter((node) => is(context, node, 'TypeReference'))
  const names = references.flatMap((reference) => {
    const name = context.engine.field(reference, 'typeName')

    return name === null ? [] : [textOf(context, name)]
  })

  return new Set(names)
}

// A cast that makes a T: from any or unknown, or from a type that does not fit T. `[] as T[]` fits, and is no claim.
const castsToT = <N extends AstNode>(context: Context<N>, cast: N, parameter: string) => {
  const target = context.engine.field(cast, 'type')
  const value = context.engine.field(cast, 'expression')

  if (target === null || value === null || !referencedNames(context, [target]).has(parameter)) return false


  const from = context.engine.typeOf(value)

  return from === null || from.carriesAny || from.isUnknown || context.engine.isAssignable(value, target) === false
}

// A value handed back where the function's type parameter is expected, while it is any (or a Promise of any).
const returnsAnyAsT = <N extends AstNode>(context: Context<N>, value: N | null) =>
  value !== null && context.engine.typeOf(value)?.carriesAny === true && context.engine.contextualTypeOf(value)?.hasTypeParameter === true

// The body makes a T out of something unchecked: `as T` (or `as Promise<T>`), or hands back an any where T is
// expected, from a return or as an arrow function's expression body.
const makesUncheckedT = <N extends AstNode>(context: Context<N>, body: N, parameter: string) => {
  if (!is(context, body, 'Block') && returnsAnyAsT(context, body)) return true


  return descendants(context, body).some((node) => {
    if (isCast(context, node)) return castsToT(context, node, parameter)

    return is(context, node, 'ReturnStatement') && returnsAnyAsT(context, context.engine.field(node, 'expression'))
  })
}

// The name the function is called by: its own, or the variable an arrow function is assigned to.
const nameOf = <N extends AstNode>(context: Context<N>, node: N) => {
  const own = context.engine.field(node, 'name')

  if (own !== null) return own


  const holder = context.engine.field(node, 'parent')

  return holder !== null && is(context, holder, 'VariableDeclaration') ? context.engine.field(holder, 'name') : null
}

export const visitGeneric = <N extends AstNode>(context: Context<N>, state: GenericState, node: N) => {
  const parameters = context.engine.items(node, 'typeParameters').flatMap((parameter) => {
    const name = context.engine.field(parameter, 'name')

    return name === null ? [] : [textOf(context, name)]
  })
  const body = context.engine.field(node, 'body')
  const name = nameOf(context, node)

  if (parameters.length === 0 || body === null || name === null) return


  const inArguments = referencedNames(context, context.engine.items(node, 'parameters'))
  const picked = parameters.filter((parameter) => !inArguments.has(parameter) && makesUncheckedT(context, body, parameter))

  for (const parameter of picked) {
    const cause = `${quote(context, name)}<${parameter}> returns a ${parameter} it never receives: each call that picks ${parameter} with <…> is an unchecked cast`

    state.candidates.push({ draft: draft('generic-cast', context.engine.start(name), cause, quote(context, name)), path: context.source.path, key: context.engine.symbolKey(name) })
  }
}

// Calls that pick the type with <…>, keyed by the function they call.
export const visitTypedCall = <N extends AstNode>(context: Context<N>, state: GenericState, node: N) => {
  const callee = context.engine.field(node, 'expression')

  if (callee === null || context.engine.items(node, 'typeArguments').length === 0) return


  const target = is(context, unwrap(context, callee), 'PropertyAccessExpression') ? context.engine.field(callee, 'name') : callee
  const key = target === null ? null : context.engine.symbolKey(target)

  if (key === null) return


  const sites = state.calls.get(key) ?? []

  state.calls.set(key, [...sites, { path: context.source.path, offset: context.engine.start(node) }])
}

// One finding per function, with the calls it covers, once every file has been walked.
export const finishGeneric = (state: GenericState, locate: (site: Site) => string) =>
  state.candidates.map((candidate) => {
    const found = candidate.key === null ? [] : (state.calls.get(candidate.key) ?? [])
    const sites = [...found].sort((left, right) => (left.path === right.path ? left.offset - right.offset : left.path.localeCompare(right.path)))
    const count = sites.length === 1 ? '1 call does' : `${String(sites.length)} calls do`

    return {
      path: candidate.path,
      draft: { ...candidate.draft, cause: `${candidate.draft.cause} (${count})`, sites: sites.map(locate) },
    }
  })

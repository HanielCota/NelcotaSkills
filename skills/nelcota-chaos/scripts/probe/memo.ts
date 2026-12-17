// Small pure helpers that keep one measurement linear: a value computed once per key, lists grouped in place,
// counts per key and the outermost items of a tree. They take plain values, so they are tested without a page.

// The value for a key, computed the first time it is asked for.
export const cached = <K, V extends NonNullable<unknown> | null>(memo: Map<K, V>, key: K, compute: (key: K) => V): V => {
  const known = memo.get(key)

  if (known !== undefined) return known


  const value = compute(key)

  memo.set(key, value)

  return value
}

// Appends to the key's list, creating it once: no copy of the list per item.
export const pushTo = <K, V>(groups: Map<K, V[]>, key: K, value: V) => {
  const list = groups.get(key)

  if (list === undefined) {
    groups.set(key, [value])

    return
  }

  list.push(value)
}

export const countBy = <T>(items: Iterable<T>, keyOf: (item: T) => string) => {
  const counts = new Map<string, number>()

  for (const item of items) {
    const key = keyOf(item)

    counts.set(key, (counts.get(key) ?? 0) + 1)
  }

  return counts
}

export const largestCount = (counts: ReadonlyMap<string, number>) => Math.max(0, ...counts.values())

// The items with no other item above them: one climb per item instead of comparing every pair.
export const keepOutermost = <T>(items: readonly T[], parentOf: (item: T) => T | null) => {
  const members = new Set(items)

  const hasAncestorIn = (item: T) => {
    for (let current = parentOf(item); current !== null; current = parentOf(current)) {
      if (members.has(current)) return true
    }

    return false
  }

  return items.filter((item) => !hasAncestorIn(item))
}

// A value folded from the root down to a node, such as the visible area left by every clipping ancestor. Each
// node is folded once: the climb stops at the first ancestor already known, then the path is filled top down.
export const foldDown = <T, R extends NonNullable<unknown> | null>(start: T | null, parentOf: (node: T) => T | null, memo: Map<T, R>, fold: { root: R; step: (node: T, above: R) => R }): R => {
  const path: T[] = []
  let current = start

  while (current !== null && !memo.has(current)) {
    path.push(current)
    current = parentOf(current)
  }

  // A stored null is an answer (nothing clips), so it is told apart from a missing entry.
  const known = current === null ? undefined : memo.get(current)
  let value: R = fold.root

  if (known !== undefined) value = known

  for (let index = path.length - 1; index >= 0; index -= 1) {
    const node = path[index]

    if (node === undefined) continue

    value = fold.step(node, value)
    memo.set(node, value)
  }

  return value
}

// One node's part in a climb: it settles the answer (an opaque background), or passes the answer from above
// through itself (a translucent layer, an opacity).
export type ClimbStep<R> = { done: R } | { through: (above: R) => R }

// used: how many nodes, from this one up, the answer read before it settled or reached the root.
export type Climbed<R> = { value: R; used: number }

type ClimbRule<T, R> = { parentOf: (node: T) => T | null; step: (node: T) => ClimbStep<R>; root: R; limit: number }

// The climb as a plain loop: the node and at most limit - 1 ancestors, then the root value.
const climbDirect = <T, R>(node: T, rule: ClimbRule<T, R>) => {
  const passes: ((above: R) => R)[] = []
  let value = rule.root
  let current: T | null = node

  for (let used = 0; current !== null && used < rule.limit; used += 1) {
    const step = rule.step(current)

    if ('done' in step) {
      value = step.done

      break
    }

    passes.push(step.through)
    current = rule.parentOf(current)
  }

  return passes.reduceRight((above, pass) => pass(above), value)
}

// The same answer as climbDirect, but a parent's answer is reused by its children while it settled within their
// own limit, so a page is climbed once instead of once per text.
export const climbWithin = <T, R>(node: T, memo: Map<T, Climbed<R>>, rule: ClimbRule<T, R>): Climbed<R> => {
  const known = memo.get(node)

  if (known !== undefined) return known


  const step = rule.step(node)
  const parent = 'done' in step ? null : rule.parentOf(node)
  const above = parent === null ? null : climbWithin(parent, memo, rule)
  const result = climbedFrom(node, step, above, rule)

  memo.set(node, result)

  return result
}

const climbedFrom = <T, R>(node: T, step: ClimbStep<R>, above: Climbed<R> | null, rule: ClimbRule<T, R>): Climbed<R> => {
  if ('done' in step) return { value: step.done, used: 1 }

  if (above === null) return { value: step.through(rule.root), used: 1 }

  if (above.used < rule.limit) return { value: step.through(above.value), used: above.used + 1 }


  return { value: climbDirect(node, rule), used: Number.POSITIVE_INFINITY }
}

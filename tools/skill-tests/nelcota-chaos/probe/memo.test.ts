// The helpers that keep one measurement linear: memoized values, grouping, outermost items, folds and climbs
// down a tree, and the grid that finds nearby boxes. Plain objects stand in for elements.

import { expect, test } from 'bun:test'

import { createGrid, nearby } from '../../../../skills/nelcota-chaos/scripts/probe/geometry.ts'
import {
  cached,
  climbWithin,
  countBy,
  foldDown,
  keepOutermost,
  largestCount,
  pushTo,
  type Climbed,
  type ClimbStep,
} from '../../../../skills/nelcota-chaos/scripts/probe/memo.ts'

type Node = { id: string; parent: Node | null; value: number; isOpaque?: boolean }

const chain = (length: number) => {
  const nodes: Node[] = []

  for (let index = 0; index < length; index += 1) {
    nodes.push({ id: `n${String(index)}`, parent: nodes.at(-1) ?? null, value: index + 1 })
  }

  return nodes
}

const parentOf = (node: Node) => node.parent

const computesOnce = () => {
  const memo = new Map<string, string | null>()
  let calls = 0

  const compute = (key: string) => {
    calls += 1

    return key === 'none' ? null : key.toUpperCase()
  }

  expect(cached(memo, 'a', compute)).toBe('A')
  expect(cached(memo, 'a', compute)).toBe('A')
  // A stored null is an answer too, not a miss.
  expect(cached(memo, 'none', compute)).toBeNull()
  expect(cached(memo, 'none', compute)).toBeNull()
  expect(calls).toBe(2)
}

const groupsInPlace = () => {
  const groups = new Map<string, number[]>()

  pushTo(groups, 'a', 1)

  const first = groups.get('a')

  pushTo(groups, 'a', 2)
  pushTo(groups, 'b', 3)

  expect(groups.get('a')).toEqual([1, 2])
  expect(groups.get('a')).toBe(first)
  expect(groups.get('b')).toEqual([3])
}

const countsByKey = () => {
  const counts = countBy(['li', 'li', 'p', 'li'], (item) => item)

  expect(counts.get('li')).toBe(3)
  expect(largestCount(counts)).toBe(3)
  expect(largestCount(new Map())).toBe(0)
}

const keepsOutermost = () => {
  const [root, middle, leaf] = chain(3)
  const other: Node = { id: 'other', parent: null, value: 0 }

  if (root === undefined || middle === undefined || leaf === undefined) {
    throw new Error('chain is too short')
  }

  expect(keepOutermost([leaf, other, middle], parentOf)).toEqual([other, middle])
  expect(keepOutermost([leaf, root], parentOf)).toEqual([root])
}

const foldsEachNodeOnce = () => {
  const nodes = chain(5)
  const memo = new Map<Node, number | null>()
  const seen: string[] = []

  const step = (node: Node, above: number | null) => {
    seen.push(node.id)

    return node.value === 3 ? null : (above ?? 0) + node.value
  }

  const leaf = nodes.at(-1) ?? null

  expect(foldDown(leaf, parentOf, memo, { root: 0, step })).toBe(9)
  expect(foldDown(nodes[1] ?? null, parentOf, memo, { root: 0, step })).toBe(3)
  // The second fold found its node already known: no node was folded twice.
  expect(seen).toEqual(['n0', 'n1', 'n2', 'n3', 'n4'])

  const third = nodes[2]

  if (third === undefined) throw new Error('chain is too short')

  expect(memo.has(third)).toBe(true)
  expect(memo.get(third)).toBeNull()
}

const LIMIT = 3

const stepOf = (node: Node): ClimbStep<number> =>
  node.isOpaque === true
    ? { done: node.value * 100 }
    : { through: (above) => above + node.value }

// The plain loop the memoized climb must match: the node and at most LIMIT - 1 ancestors.
const expected = (node: Node) => {
  const values: number[] = []
  let current: Node | null = node
  let settled = 0

  for (let used = 0; current !== null && used < LIMIT; used += 1) {
    if (current.isOpaque === true) {
      settled = current.value * 100

      break
    }

    values.push(current.value)
    current = current.parent
  }

  return values.reduce((sum, value) => sum + value, settled)
}

const climbsMatchThePlainLoop = () => {
  const nodes = chain(7)
  const opaque = nodes[1]

  if (opaque !== undefined) opaque.isOpaque = true

  const memo = new Map<Node, Climbed<number>>()
  const rule = { parentOf, step: stepOf, root: 0, limit: LIMIT }
  // Climbed from the root down and from the leaf up: the answers must not depend on what was memoized first.
  const order = [...nodes.slice(0, 3), ...nodes.slice(3).toReversed()]

  for (const node of order) expect(climbWithin(node, memo, rule).value).toBe(expected(node))
}

const box = (l: number, t: number, size: number) => ({ l, t, r: l + size, b: t + size })

const gridFindsNearbyBoxes = () => {
  const boxes = [
    box(0, 0, 20),
    box(30, 0, 20),
    box(500, 500, 20),
    { l: 0, t: 0, r: 5000, b: 5000 },
  ]
  const grid = createGrid(boxes)
  const found = nearby(grid, box(10, 10, 24))

  expect(found).toContain(0)
  expect(found).toContain(1)
  // Page-wide boxes come back from every lookup; far ones never do.
  expect(found).toContain(3)
  expect(found).not.toContain(2)
  expect(nearby(grid, box(490, 490, 24))).toContain(2)
}

test('a memoized value is computed once, null included', computesOnce)

test('lists grow in place, one per key', groupsInPlace)

test('counts per key and the largest of them', countsByKey)

test('outermost items are those with no other item above them', keepsOutermost)

test('a fold down a tree visits each node once', foldsEachNodeOnce)

test('a memoized climb matches the plain loop, depth limit included', climbsMatchThePlainLoop)

test('the grid hands over every box near an area and none far away', gridFindsNearbyBoxes)

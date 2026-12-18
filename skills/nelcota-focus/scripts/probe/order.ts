// Why Tab went backwards between two elements: the CSS that draws their branches in another order than the DOM.

import { boxOf, isReadBefore } from './geometry.ts'
import { elementOf } from './registry.ts'
import { selectorOf } from './selector.ts'
import type { OrderCause } from './types.ts'

const commonAncestor = (a: Element, b: Element) => {
  let current = a.parentElement

  while (current !== null && !current.contains(b)) current = current.parentElement

  return current
}

// The child of ancestor that holds el.
const branchOf = (ancestor: Element, el: Element) => {
  let current = el

  while (current.parentElement !== null && current.parentElement !== ancestor) current = current.parentElement

  return current
}

const MOVED = new Set(['absolute', 'fixed'])

const flexCause = (container: Element, style: CSSStyleDeclaration): OrderCause | null => {
  if (style.flexDirection.endsWith('reverse')) return { sel: selectorOf(container), decl: `flex-direction: ${style.flexDirection}` }

  if (style.flexWrap === 'wrap-reverse') return { sel: selectorOf(container), decl: 'flex-wrap: wrap-reverse' }


  return null
}

const gridCause = (container: Element, style: CSSStyleDeclaration, branches: Element[]): OrderCause | null => {
  if (style.gridAutoFlow.includes('dense')) return { sel: selectorOf(container), decl: `grid-auto-flow: ${style.gridAutoFlow}` }


  const placed = branches.find((branch) => {
    const own = getComputedStyle(branch)

    return own.gridRowStart !== 'auto' || own.gridColumnStart !== 'auto'
  })

  if (placed === undefined) return null


  const own = getComputedStyle(placed)

  return { sel: selectorOf(placed), decl: `grid-row: ${own.gridRowStart}; grid-column: ${own.gridColumnStart}` }
}

const childCause = (branches: Element[]): OrderCause | null => {
  for (const branch of branches) {
    const own = getComputedStyle(branch)

    if (own.order !== '0') return { sel: selectorOf(branch), decl: `order: ${own.order}` }

    if (MOVED.has(own.position)) return { sel: selectorOf(branch), decl: `position: ${own.position}` }
  }

  return null
}

const layoutCause = (container: Element, branches: Element[]) => {
  const style = getComputedStyle(container)

  if (style.display.includes('flex')) return flexCause(container, style)

  if (style.display.includes('grid')) return gridCause(container, style, branches)


  return null
}

const pageBox = (el: Element) => boxOf(el.getBoundingClientRect(), scrollX, scrollY)

// The two branches must themselves be drawn in the other order: a sidebar read before the main column is fine.
export const orderCause = (fromKey: number, toKey: number): OrderCause | null => {
  const from = elementOf(fromKey)
  const to = elementOf(toKey)

  if (from === null || to === null) return null


  const container = commonAncestor(from, to)

  if (container === null) return null


  const branches = [branchOf(container, from), branchOf(container, to)]
  const [first, second] = branches

  if (first === undefined || second === undefined || !isReadBefore(pageBox(first), pageBox(second))) return null


  return childCause(branches) ?? layoutCause(container, branches)
}

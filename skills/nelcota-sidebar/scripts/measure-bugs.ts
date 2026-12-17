// Behavior checks beyond the geometry in measure.md, run after loading, closing and reopening.

type Evaluator = { evaluate: <A>(fn: (arg: A) => unknown, arg: A) => Promise<unknown> }

export type ToggleState = 'loaded' | 'closed' | 'reopened'

type BugCheck = { toggle: string; columns: string; state: ToggleState }

const isStringList = (value: unknown): value is string[] => Array.isArray(value) && value.every((item) => typeof item === 'string')

const evaluateBugs = ({ toggle, columns, state }: BugCheck): string[] => {
  // The visible match, as clicked: a selector may also match the copy in a closed drawer.
  const button = toggle === '' ? null : ([...document.querySelectorAll(toggle)].find((el) => el.checkVisibility()) ?? null)

  const staleToggle = () => {
    const expanded = button?.getAttribute('aria-expanded') ?? null
    const wanted = state === 'closed' ? 'false' : 'true'

    if (expanded === null || expanded === wanted) return []

    return [`the toggle says aria-expanded="${expanded}", expected "${wanted}"`]
  }

  // After a click the toggle keeps focus. A re-rendered button drops it to the page.
  const lostFocus = () => {
    const active = document.activeElement

    if (button === null || (active !== null && button.contains(active))) return []

    return ['the toggle lost focus after the click (was it re-rendered?)']
  }

  const focusable = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])'

  const isFadedReachable = (el: Element, column: Element) => {
    if (el.closest('[inert]') !== null) return false

    if (getComputedStyle(el).visibility === 'hidden') return false

    for (let node: Element | null = el; node !== null && node !== column; node = node.parentElement) {
      const style = getComputedStyle(node)

      if (style.visibility === 'hidden' || style.display === 'none') return false

      if (style.opacity === '0') return true
    }

    return false
  }

  // A closed panel keeps its controls unless marked inert; a collapsed rail's faded controls
  // (brand row, header actions, section headings) stay Tab-reachable unless visibility: hidden or inert.
  const reachableWhenClosed = () => {
    const matched = columns === '' ? [] : [...document.querySelectorAll(columns)].filter((el) => el.closest('dialog:not([open])') === null)
    const closed = matched.filter((column) => column.getBoundingClientRect().width < 1)
    const closedControls = closed.flatMap((column) =>
      [...column.querySelectorAll(focusable)].filter((el) => el.closest('[inert]') === null && el.checkVisibility({ visibilityProperty: true })),
    )
    const collapsed = matched.filter((column) => {
      const width = column.getBoundingClientRect().width

      return width >= 1 && (column.getAttribute('data-collapsed') === 'true' || width <= 64)
    })
    const fadedControls = collapsed.flatMap((column) => [...column.querySelectorAll(focusable)].filter((el) => isFadedReachable(el, column)))
    const found: string[] = []

    if (closedControls.length > 0) found.push(`${closedControls.length} controls in a closed panel can still be reached with Tab (mark the panel inert)`)

    if (fadedControls.length > 0) found.push(`${fadedControls.length} faded controls in a collapsed sidebar can still be reached with Tab (set visibility: hidden or inert)`)

    return found
  }

  const sidewaysScroll = () => {
    const root = document.scrollingElement

    if (root === null || root.scrollWidth <= root.clientWidth + 1) return []

    return ['the page scrolls sideways']
  }

  if (state === 'loaded') return sidewaysScroll()

  if (state === 'reopened') return [...staleToggle(), ...lostFocus(), ...sidewaysScroll()]

  return [...staleToggle(), ...lostFocus(), ...reachableWhenClosed(), ...sidewaysScroll()]
}

export const findBugs = async (page: Evaluator, check: BugCheck): Promise<string[]> => {
  const result = await page.evaluate(evaluateBugs, check)

  return isStringList(result) ? result : []
}

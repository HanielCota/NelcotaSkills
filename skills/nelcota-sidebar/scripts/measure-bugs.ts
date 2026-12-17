// Behaviour checks beyond the geometry in measure.md, run after loading, closing and reopening.

type Evaluator = { evaluate: <R, A>(fn: (arg: A) => R | Promise<R>, arg: A) => Promise<R> }

export type ToggleState = 'loaded' | 'closed' | 'reopened'

type BugCheck = { toggle: string; columns: string; state: ToggleState }

export const findBugs = (page: Evaluator, check: BugCheck) =>
  page.evaluate(({ toggle, columns, state }) => {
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

    // A closed column keeps its controls. Only inert (or display: none) takes them out of the Tab order.
    const reachableWhenClosed = () => {
      const focusable = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])'
      const closed = [...document.querySelectorAll(columns)].filter((column) => column.getBoundingClientRect().width < 1)
      const reachable = closed.flatMap((column) =>
        [...column.querySelectorAll(focusable)].filter((el) => el.closest('[inert]') === null && el.checkVisibility({ visibilityProperty: true })),
      )

      if (reachable.length === 0) return []

      return [`${reachable.length} controls in a closed panel can still be reached with Tab (mark the panel inert)`]
    }

    const sidewaysScroll = () => {
      const root = document.scrollingElement

      if (root === null || root.scrollWidth <= root.clientWidth + 1) return []

      return ['the page scrolls sideways']
    }

    if (state === 'loaded') return sidewaysScroll()

    if (state === 'reopened') return [...staleToggle(), ...lostFocus(), ...sidewaysScroll()]

    return [...staleToggle(), ...lostFocus(), ...reachableWhenClosed(), ...sidewaysScroll()]
  }, check)

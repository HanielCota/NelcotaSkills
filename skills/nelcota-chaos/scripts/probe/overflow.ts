// Horizontal overflow: elements that leave the viewport on the right where nothing scrolls or clips them.
// The culprit is the element that escapes its parent (its parent still fits), not the forty children inside it.
// overflow-x: hidden on html, body or the app wrapper does not fix that: it hides content, so it is its own finding.

import { escapeCause } from './cause.ts'
import { elementBox, TOLERANCE } from './geometry.ts'
import type { Finding } from './group.ts'
import { composedParent, styleOf, type PageModel } from './walk.ts'

// A wrapper this wide, directly under body or an app root, is the page itself.
const WRAPPER_SHARE = 0.95
const APP_ROOT = '#root, #app, #__next, #__nuxt, #svelte, [data-reactroot]'

type Containment = { contained: boolean; mask: Element | null }

const ROOT_STATE: Containment = { contained: false, mask: null }

const clipsInline = (style: CSSStyleDeclaration) => style.overflowX !== 'visible'

const isPageRoot = (el: Element) => el === document.documentElement || el === document.body

const isWrapper = (el: Element, viewport: number) =>
  isPageRoot(el) ||
  (el.getBoundingClientRect().width >= viewport * WRAPPER_SHARE &&
    (el.parentElement === document.body || el.matches(APP_ROOT) || el.parentElement?.matches(APP_ROOT) === true))

// On html and body, auto and scroll are the page scrolling; only hidden and clip hide content.
const isMask = (el: Element, style: CSSStyleDeclaration, viewport: number) =>
  (style.overflowX === 'hidden' || style.overflowX === 'clip') && isWrapper(el, viewport)

const childState = (el: Element, style: CSSStyleDeclaration, parent: Containment, viewport: number): Containment => {
  if (parent.contained || style.position === 'fixed') return { contained: true, mask: null }

  if (isMask(el, style, viewport)) return { contained: false, mask: el }

  if (clipsInline(style) && !isPageRoot(el)) return { contained: true, mask: null }


  return parent
}

const pageMask = (viewport: number): Element | null => {
  const html = document.documentElement

  if (isMask(html, getComputedStyle(html), viewport)) return html


  return isMask(document.body, getComputedStyle(document.body), viewport) ? document.body : null
}

const parentFits = (el: Element, limit: number, mask: Element | null) => {
  const parent = composedParent(el)

  if (parent === null || isPageRoot(parent) || parent === mask) return true


  return elementBox(parent).r <= limit
}

const escapeFinding = (el: Element, right: number, limit: number, mask: Element | null): Finding => {
  const box = elementBox(el)

  if (mask !== null) return { kind: 'masked-overflow', sev: 'critical', el, box, cause: { kind: 'masked-overflow', el: mask, prop: 'overflow-x', is: getComputedStyle(mask).overflowX }, metric: right - limit }


  return { kind: 'page-overflow', sev: 'critical', el, box, cause: escapeCause(el), metric: right - limit }
}

const stateOfParent = (states: ReadonlyMap<Element, Containment>, el: Element) => {
  const parent = composedParent(el)

  return parent === null ? undefined : states.get(parent)
}

// Fixed elements and anything inside a scroller or a clipping box cannot widen the page.
const isCandidate = (state: Containment, style: CSSStyleDeclaration) => !state.contained && style.position !== 'fixed'

const documentScrolls = () => document.documentElement.scrollWidth > document.documentElement.clientWidth + TOLERANCE

export const findOverflow = (model: PageModel): Finding[] => {
  const viewport = document.documentElement.clientWidth
  const limit = viewport + TOLERANCE
  const states = new Map<Element, Containment>()
  const rootMask = pageMask(viewport)
  const findings: Finding[] = []
  const scrolls = documentScrolls()

  for (const el of model.elements) {
    const style = styleOf(model, el)
    const state = stateOfParent(states, el) ?? { ...ROOT_STATE, mask: rootMask }

    states.set(el, childState(el, style, state, viewport))

    const right = isCandidate(state, style) ? el.getBoundingClientRect().right : 0

    if (right > limit && parentFits(el, limit, state.mask) && (state.mask !== null || scrolls)) findings.push(escapeFinding(el, right, viewport, state.mask))
  }

  return findings
}

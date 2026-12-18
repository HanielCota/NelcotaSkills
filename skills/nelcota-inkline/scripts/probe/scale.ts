// The spacing scale: from the design tokens on :root, else from the spacing the page uses.

import { readPx } from './geometry.ts'
import type { Scale } from './types.ts'

const SPACE_TOKEN = /space|spacing|gap|gutter|inset|pad/i
// Spacing of letters, words and lines is type, not layout: never part of the scale.
const TYPE_SPACING = /(?:letter|word|line)-?spacing/i

export const isSpaceToken = (name: string) => name.startsWith('--') && SPACE_TOKEN.test(name) && !TYPE_SPACING.test(name)

const ROOT_SELECTOR = /^(?::root|html|:host)$/
const BASES = [8, 4, 2]

// Share of values a base must divide to count as the scale.
const TOKEN_FIT = 0.9
const OBSERVED_FIT = 0.8
const MIN_VALUES = 4
const MAX_OBSERVED = 400

export const isOnScale = (value: number, base: number) => Math.abs(value / base - Math.round(value / base)) < 0.01

// The largest base that divides enough of the values.
export const pickBase = (values: number[], fit: number): number | null => {
  const positive = values.filter((value) => value > 0)

  if (positive.length < MIN_VALUES) return null


  return BASES.find((base) => positive.filter((value) => isOnScale(value, base)).length / positive.length >= fit) ?? null
}

// Tailwind's --spacing is the unit every step multiplies (0.25rem, 4px). A larger --spacing is some project's own
// token for one gap (1.5rem between sections), not a unit, so it joins the other tokens instead.
const MAX_SPACING_UNIT = 8

export const isSpacingUnit = (px: number) => px > 0 && px <= MAX_SPACING_UNIT

const toPx = (value: string, rootSize: number): number | null => {
  const text = value.trim()

  if (text.endsWith('rem')) return Number.parseFloat(text) * rootSize


  return readPx(text)
}

// Tailwind v4 writes its theme as ":root, :host { --spacing: … }": every part of the list must be a root.
const isRootSelector = (selectorText: string) => selectorText.split(',').every((part) => ROOT_SELECTOR.test(part.trim()))

const rootRules = (rules: CSSRuleList): CSSStyleRule[] =>
  [...rules].flatMap((rule) => {
    if (rule instanceof CSSStyleRule) return isRootSelector(rule.selectorText) ? [rule] : []

    if (rule instanceof CSSGroupingRule) return rootRules(rule.cssRules)


    return []
  })

const readableRules = (sheet: CSSStyleSheet) => {
  try {
    return rootRules(sheet.cssRules)
  } catch {
    // A cross-origin stylesheet hides its rules; its tokens are simply not read.
    return []
  }
}

const spaceTokens = (rootSize: number) => {
  const tokens = new Map<string, number>()

  for (const rule of [...document.styleSheets].flatMap(readableRules)) {
    for (const name of [...rule.style].filter(isSpaceToken)) {
      const px = toPx(rule.style.getPropertyValue(name), rootSize)

      if (px !== null && Number.isFinite(px)) tokens.set(name, px)
    }
  }

  return tokens
}

// The first descendants in document order, as querySelectorAll('*') lists them, without listing the whole page.
const firstDescendants = (root: Element, limit: number) => {
  const found: Element[] = []
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT)

  while (found.length < limit && walker.nextNode() !== null) {
    if (walker.currentNode instanceof Element) found.push(walker.currentNode)
  }

  return found
}

const observedSpacing = (root: Element) =>
  firstDescendants(root, MAX_OBSERVED).flatMap((el) => {
    const style = getComputedStyle(el)

    return [style.paddingLeft, style.paddingTop, style.columnGap, style.rowGap].map(readPx).filter((value) => value !== null)
  })

export const detectScale = (root: Element): Scale => {
  const rootSize = Number.parseFloat(getComputedStyle(document.documentElement).fontSize)
  const tokens = spaceTokens(Number.isFinite(rootSize) ? rootSize : 16)
  const tailwind = tokens.get('--spacing')

  if (tailwind !== undefined && isSpacingUnit(tailwind)) return { base: tailwind, src: '--spacing' }


  const fromTokens = pickBase([...tokens.values()], TOKEN_FIT)

  if (fromTokens !== null) return { base: fromTokens, src: 'tokens' }


  const observed = pickBase(observedSpacing(root), OBSERVED_FIT)

  return observed === null ? { base: null, src: 'none' } : { base: observed, src: 'observed' }
}

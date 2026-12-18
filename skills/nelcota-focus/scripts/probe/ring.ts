// The style rule that takes the focus ring away from an element: outline none, zero or transparent.
// The CLI has already seen, in pixels, that focusing the element changes nothing; this only names the cause.

import { elementOf } from './registry.ts'

type Found = { text: string; where: string }

const FOCUS_PSEUDO = /:focus(?:-visible|-within)?(?![\w-])/g

const removesRing = (style: CSSStyleDeclaration) =>
  style.outlineStyle === 'none' || style.outline === 'none' || style.outline === '0' || /^0(?:px)?$/.test(style.outlineWidth) || style.outlineColor === 'transparent'

// A selector the element would match once focused: the focus pseudo-classes are taken out before matching.
const matchesFocused = (el: Element, selector: string) => {
  const unfocused = selector.replace(FOCUS_PSEUDO, '').replace(/(^|,)\s*(?=,|$)/g, '$1*')

  try {
    return el.matches(unfocused)
  } catch {
    return false
  }
}

const sheetName = (sheet: CSSStyleSheet) => {
  if (sheet.href === null) return 'inline <style>'


  return new URL(sheet.href).pathname.split('/').pop() ?? sheet.href
}

const outlineText = (style: CSSStyleDeclaration) => {
  if (style.outline !== '') return `outline: ${style.outline}`

  if (style.outlineStyle !== '') return `outline-style: ${style.outlineStyle}`

  if (style.outlineWidth !== '') return `outline-width: ${style.outlineWidth}`


  return `outline-color: ${style.outlineColor}`
}

const rulesOf = (list: CSSRuleList): CSSRule[] => [...list].flatMap((rule) => [rule, ...('cssRules' in rule && rule.cssRules instanceof CSSRuleList ? rulesOf(rule.cssRules) : [])])

const readRules = (sheet: CSSStyleSheet) => {
  try {
    return rulesOf(sheet.cssRules)
  } catch {
    // A style sheet from another origin cannot be read; its rules stay unnamed.
    return []
  }
}

// The last matching rule wins the cascade most of the time, so the last one found is the one named.
export const ringCause = (key: number): string | null => {
  const el = elementOf(key)

  if (el === null) return null


  const found: Found[] = [...document.styleSheets].flatMap((sheet) =>
    readRules(sheet)
      .filter((rule): rule is CSSStyleRule => rule instanceof CSSStyleRule && removesRing(rule.style) && matchesFocused(el, rule.selectorText))
      .map((rule) => ({ text: `${rule.selectorText} { ${outlineText(rule.style)} }`, where: sheetName(sheet) })),
  )
  const last = found.at(-1)

  return last === undefined ? null : `${last.text} in ${last.where}`
}

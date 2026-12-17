// One walk over the composed tree collects what the checks measure: icons, text, flex rows and icon boxes.

import { hasOwnText } from './text.ts'
import type { Item, ProbeOptions } from './types.ts'
import { composedChildren, hasArea, isHidden, isSkippedTag, regionOf, walkComposed } from './walk.ts'

export type Collected = { items: Item[]; rows: Element[]; boxes: Element[]; capped: boolean }

const MAX_ICON = 64
const MAX_ROW_HEIGHT = 96
const MAX_ITEMS = 5000
const ICON_CLASS = /(?:^|[-_\s])icon/i

const isSmall = (el: Element) => {
  const rect = el.getBoundingClientRect()

  return rect.width <= MAX_ICON && rect.height <= MAX_ICON
}

// An icon font or a CSS mask: an empty element named like an icon, with nothing drawn inside.
const isIconFont = (el: Element) => {
  if (!el.hasAttribute('data-icon') && !ICON_CLASS.test(el.getAttribute('class') ?? '')) return false

  if (el.querySelector('svg, img') !== null) return false


  return el.textContent.trim() === '' && isSmall(el)
}

const isFlexRow = (el: Element, style: CSSStyleDeclaration) => {
  if (style.display !== 'flex' && style.display !== 'inline-flex') return false

  if (!style.flexDirection.startsWith('row')) return false


  return el.getBoundingClientRect().height <= MAX_ROW_HEIGHT && composedChildren(el).length >= 2
}

// A box with something visible around one icon: a button, an avatar, a chip.
export const hasVisibleBox = (style: CSSStyleDeclaration) => {
  if (style.backgroundColor !== 'rgba(0, 0, 0, 0)' && style.backgroundColor !== 'transparent') return true

  if (Number.parseFloat(style.borderTopWidth) > 0) return true


  return style.boxShadow !== 'none'
}

// An avatar with initials: a small square with a visible box and one to three letters stands where an icon would.
const MAX_INITIALS = 3

// Most elements have children: they are ruled out before their text is gathered or their box measured.
const isMonogram = (el: Element) => {
  if (el.children.length > 0) return false


  const text = el.textContent.trim()
  const rect = el.getBoundingClientRect()

  if (text.length === 0 || text.length > MAX_INITIALS) return false

  if (!isSmall(el) || Math.abs(rect.width - rect.height) > 2) return false


  return hasVisibleBox(getComputedStyle(el))
}

export const isIcon = (el: Element) => {
  if (el instanceof SVGSVGElement) return el.ownerSVGElement === null

  if (el instanceof HTMLImageElement) return isSmall(el)


  return isIconFont(el) || isMonogram(el)
}

const isIconBox = (el: Element, style: CSSStyleDeclaration) => {
  const rect = el.getBoundingClientRect()

  if (rect.width > MAX_ICON || Math.abs(rect.width - rect.height) > 2) return false

  if (!hasVisibleBox(style) || el.textContent.trim() !== '') return false


  return el.querySelectorAll('svg, img').length === 1
}

const isIgnored = (el: Element, options: ProbeOptions) => options.ignore.some((selector) => el.matches(selector))

// Walk into it (true), skip its subtree (false), or measure it (null).
const triage = (el: Element, style: CSSStyleDeclaration) => {
  if (isHidden(style)) return false

  if (style.display === 'contents' || !hasArea(el)) return true


  return null
}

// Records what the element is; an icon is measured whole, so its subtree is skipped.
const record = (collected: Collected, el: Element, style: CSSStyleDeclaration) => {
  if (isIcon(el)) {
    collected.items.push({ el, kind: 'icon', region: regionOf(el) })

    return false
  }

  if (hasOwnText(el)) collected.items.push({ el, kind: 'text', region: regionOf(el) })

  if (isFlexRow(el, style)) collected.rows.push(el)

  if (isIconBox(el, style)) collected.boxes.push(el)


  return true
}

const visitor = (collected: Collected, options: ProbeOptions) => (el: Element) => {
  if (collected.items.length >= MAX_ITEMS) {
    collected.capped = true

    return false
  }

  if (isSkippedTag(el) || isIgnored(el, options)) return false


  const style = getComputedStyle(el)
  const decided = triage(el, style)

  return decided ?? record(collected, el, style)
}

export const collect = (root: Element, options: ProbeOptions): Collected => {
  const collected: Collected = { items: [], rows: [], boxes: [], capped: false }

  walkComposed(root, visitor(collected, options))

  return collected
}

import { afterAll, afterEach, beforeAll, expect, test } from 'bun:test'

import {
  ancestorsOf,
  nearestAncestors,
  regionOf,
  resetRegions,
} from '../../../../skills/nelcota-inkline/scripts/probe/walk.ts'

// The tree is built in the test DOM: no layout is needed to walk it.
const build = (html: string) => {
  document.body.innerHTML = html

  return (selector: string) => {
    const el = document.querySelector(selector)

    if (el === null) throw new Error(`no ${selector} in the test page`)

    return el
  }
}

// The test DOM has no assignedSlot; a browser answers null for an element outside a slot.
const hasSlots = 'assignedSlot' in Element.prototype

beforeAll(() => {
  if (!hasSlots) {
    Object.defineProperty(Element.prototype, 'assignedSlot', {
      configurable: true,
      get: () => null,
    })
  }
})

afterAll(() => {
  if (!hasSlots) Reflect.deleteProperty(Element.prototype, 'assignedSlot')
})

afterEach(() => {
  document.body.innerHTML = ''
  resetRegions()
})

test('the nearest ancestors stop at the count, nearest first, like the start of the full chain', () => {
  const find = build('<main><ul><li><a><span class="x">x</span></a></li></ul></main>')
  const span = find('.x')

  expect(nearestAncestors(span, 4)).toEqual(ancestorsOf(span, null).slice(0, 4))
  expect(nearestAncestors(span, 1)).toEqual([span])
  expect(nearestAncestors(document.documentElement, 4)).toEqual([document.documentElement])
})

test('the region is the nearest isolated region, else the outermost landmark, else the page', () => {
  const find = build(
    '<main><nav><table><tr><td><span class="cell">a</span></td></tr></table><span class="link">b</span></nav></main><p class="loose">c</p>',
  )

  expect(regionOf(find('.cell'))).toBe(find('table'))
  expect(regionOf(find('.link'))).toBe(find('main'))
  expect(regionOf(find('main'))).toBe(find('main'))
  expect(regionOf(find('.loose'))).toBeNull()
})

test('regions are remembered per measurement and forgotten on reset', () => {
  const find = build('<div class="box"><span class="x">x</span></div>')
  const span = find('.x')

  expect(regionOf(span)).toBeNull()

  find('.box').setAttribute('role', 'dialog')

  expect(regionOf(span)).toBeNull()

  resetRegions()

  expect(regionOf(span)).toBe(find('.box'))
})

import { afterAll, afterEach, beforeAll, expect, spyOn, test } from 'bun:test'
import { Script } from 'node:vm'

import { loadSnippets } from './measure-browser.ts'
import type { MapRow } from './measure-map.ts'

// The snippets of measure.md run here in the test DOM, which lays nothing out: every box comes
// from a data-rect="left,top,width,height" attribute, and a token probe is as wide as its token.
const TOKENS: Record<string, number> = { spine: 24, icon: 16, gap: 8, band: 48, rail: 48, row: 32, pad: 8, section: 16 }

const tokenOf = (el: Element) => {
  const style = el instanceof HTMLElement ? el.style.cssText : ''

  return /var\(--sb-(\w+)\)/.exec(style)?.[1] ?? null
}

const rectOf = (el: Element) => {
  const token = tokenOf(el)

  if (token !== null) return new DOMRect(0, 0, TOKENS[token] ?? 0, 0)

  const [left, top, width, height] = (el.getAttribute('data-rect') ?? '0,0,0,0').split(',').map(Number)

  return new DOMRect(left, top, width, height)
}

const layout = spyOn(Element.prototype, 'getBoundingClientRect')

beforeAll(() => {
  layout.mockImplementation(function getBoundingClientRect(this: Element) {
    return rectOf(this)
  })

  // In a block, so the snippets' own constants stay out of the test's scope.
  new Script(`{\n${loadSnippets()}\n}`).runInThisContext()
})

afterAll(() => {
  layout.mockRestore()
})

afterEach(() => {
  document.body.innerHTML = ''
})

test('every token is read under its own name, and no probe is left behind', () => {
  document.body.innerHTML = '<div class="app-shell"></div>'

  expect(globalThis.measureSidebar()).toMatchObject({ tokens: TOKENS, failures: [] })
  expect(document.querySelector('.app-shell')?.children).toHaveLength(0)
})

// Two groups; the last row is a full-width button around a full-width link, which is one row.
const SIDEBAR = `
  <nav class="sidebar" data-rect="0,0,240,700">
    <div class="group-one" data-rect="0,0,240,80">
      <a href="#a" data-rect="0,0,240,36">Alpha</a>
      <a href="#b" data-rect="0,36,240,36">Beta</a>
    </div>
    <div class="group-two" data-rect="0,100,240,80">
      <a href="#c" data-rect="0,100,240,36">Gamma</a>
      <div role="button" class="outer" data-rect="0,136,240,36"><a href="#d" data-rect="0,136,240,36">Delta</a></div>
    </div>
  </nav>`

// What the map used to compute row by row: the parent's place among every element of the column.
const placeOf = (column: Element, selector: string) => [...column.querySelectorAll('*')].indexOf(column.querySelector(selector) ?? column)

test('the map keeps only the outermost match as a row, and numbers each group by its place', () => {
  document.body.innerHTML = SIDEBAR
  const column = document.querySelector('.sidebar')

  if (column === null) throw new Error('missing sidebar')


  const [found] = globalThis.mapSidebar('.sidebar').columns
  const groups = found?.rows.map((row: MapRow) => row.group)

  expect(found?.rows.map((row: MapRow) => row.top)).toEqual([0, 36, 100, 136])
  expect(groups).toEqual([placeOf(column, '.group-one'), placeOf(column, '.group-one'), placeOf(column, '.group-two'), placeOf(column, '.group-two')])
})

test('a row whose parent is the column itself has no group', () => {
  document.body.innerHTML = `
    <nav class="sidebar" data-rect="0,0,240,700">
      <a href="#a" data-rect="0,0,240,36">Alpha</a>
      <a href="#b" data-rect="0,36,240,36">Beta</a>
      <a href="#c" data-rect="0,72,240,36">Gamma</a>
    </nav>`

  expect(globalThis.mapSidebar('.sidebar').columns[0]?.rows.map((row: MapRow) => row.group)).toEqual([-1, -1, -1])
})

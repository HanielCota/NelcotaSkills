import { afterAll, afterEach, beforeAll, expect, spyOn, test } from 'bun:test'
import { Script } from 'node:vm'

import { loadSnippets } from '#skills/nelcota-sidebar/scripts/measure-browser.ts'
import type { MapRow } from '#skills/nelcota-sidebar/scripts/measure-map.ts'

// The snippets of measure.md run here in the test DOM, which lays nothing out: every box comes
// from a data-rect="left,top,width,height" attribute, and a token probe is as wide as its token.
let currentTokens: Record<string, number> = {
  spine: 24,
  icon: 16,
  gap: 8,
  band: 48,
  rail: 48,
  row: 32,
  pad: 8,
  section: 16,
}

const tokenOf = (el: Element) => {
  const style = el instanceof HTMLElement ? el.style.cssText : ''

  return /var\(--sb-(\w+)\)/.exec(style)?.[1] ?? null
}

const rectOf = (el: Element) => {
  const token = tokenOf(el)

  if (token !== null) return new DOMRect(0, 0, currentTokens[token] ?? 0, 0)

  const [left, top, width, height] = (el.getAttribute('data-rect') ?? '0,0,0,0')
    .split(',')
    .map(Number)

  return new DOMRect(left, top, width, height)
}

const layout = spyOn(Element.prototype, 'getBoundingClientRect')

beforeAll(() => {
  layout.mockImplementation(function getBoundingClientRect(this: Element) {
    return rectOf(this)
  })

  // Running loadSnippets twice verifies the IIFE prevents top-level SELECTORS redeclaration errors.
  new Script(loadSnippets()).runInThisContext()
  new Script(loadSnippets()).runInThisContext()
})

afterAll(() => {
  layout.mockRestore()
})

afterEach(() => {
  document.body.innerHTML = ''
  currentTokens = {
    spine: 24,
    icon: 16,
    gap: 8,
    band: 48,
    rail: 48,
    row: 32,
    pad: 8,
    section: 16,
  }
  Object.assign(globalThis, { __sbSelectors: {} })
})

test('every token is read under its own name, and no probe is left behind', () => {
  document.body.innerHTML = '<div class="app-shell"></div>'

  expect(globalThis.measureSidebar()).toMatchObject({ tokens: currentTokens, failures: [] })
  expect(document.querySelector('.app-shell')?.children).toHaveLength(0)
})

test('trailing chevrons in nav rows are not measured as leading icons, and nested child labels check textX', () => {
  document.body.innerHTML = `
    <div class="app-shell">
      <nav class="sidebar" data-rect="0,0,240,600">
        <div class="nav-group" data-rect="0,16,240,120">
          <button class="nav-row" data-rect="8,16,224,32">
            <svg data-rect="16,24,16,16"></svg>
            <span class="label" data-rect="40,24,120,16">Projects</span>
            <svg class="chevron" data-rect="208,24,16,16"></svg>
          </button>
          <div class="nav-children" data-rect="8,48,224,32">
            <a href="#child" class="nav-row" data-rect="8,48,224,32">
              <span class="label" data-rect="44,56,100,16">Misaligned child</span>
            </a>
          </div>
        </div>
      </nav>
    </div>`

  const result = globalThis.measureSidebar()

  expect(result.pass).toBe(false)
  expect(result.failures).toEqual(['sidebar: label start expected 40, found 44'])
})

test('top-band midline excludes footers via selector match (even with Tailwind classes) and respects TOLERANCE', () => {
  Object.assign(globalThis, {
    __sbSelectors: { bands: '.tw-top, .tw-bar, .tw-foot', footers: '.tw-foot' },
  })
  new Script(loadSnippets()).runInThisContext()

  document.body.innerHTML = `
    <div class="app-shell">
      <div class="tw-top" data-rect="0,0,240,48"></div>
      <div class="tw-bar" data-rect="240,0.4,800,48"></div>
      <div class="tw-foot" data-rect="0,752,240,48"></div>
    </div>`

  expect(globalThis.measureSidebar().pass).toBe(true)

  document.body.innerHTML = `
    <div class="app-shell">
      <div class="tw-top" data-rect="0,0,240,48"></div>
      <div class="tw-bar" data-rect="240,2,800,48"></div>
      <div class="tw-foot" data-rect="0,752,240,48"></div>
    </div>`

  const failed = globalThis.measureSidebar()

  expect(failed.pass).toBe(false)
  expect(failed.failures?.[0]).toContain('top bands do not share a midline')

  Object.assign(globalThis, { __sbSelectors: {} })
  new Script(loadSnippets()).runInThisContext()
})

test('visibility: hidden elements are skipped and zero --sb-row does not produce NaN', () => {
  currentTokens = { spine: 0, icon: 0, gap: 0, band: 0, rail: 0, row: 0, pad: 0, section: 0 }
  document.body.innerHTML = `
    <div class="app-shell">
      <nav class="sidebar" data-rect="0,0,240,600">
        <a href="#a" class="nav-row" data-rect="8,16,224,32">
          <span class="count" data-rect="200,24,16,16">3</span>
        </a>
        <a href="#b" class="nav-row" style="visibility: hidden" data-rect="8,48,224,32">
          <span class="label" data-rect="99,56,80,16">Hidden</span>
        </a>
      </nav>
    </div>`

  const result = globalThis.measureSidebar()

  expect(result.pass).toBe(false)
  expect(
    result.failures?.some((f) => f.includes('from the end edge') && !f.includes('NaN')),
  ).toBe(true)
  expect(result.failures?.some((f) => f.includes('99'))).toBe(false)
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
const placeOf = (column: Element, selector: string) =>
  [...column.querySelectorAll('*')].indexOf(column.querySelector(selector) ?? column)

test('the map keeps only the outermost match as a row, and numbers each group by its place', () => {
  document.body.innerHTML = SIDEBAR
  const column = document.querySelector('.sidebar')

  if (column === null) throw new Error('missing sidebar')

  const [found] = globalThis.mapSidebar('.sidebar').columns
  const groups = found?.rows.map((row: MapRow) => row.group)

  expect(found?.rows.map((row: MapRow) => row.top)).toEqual([0, 36, 100, 136])
  expect(groups).toEqual([
    placeOf(column, '.group-one'),
    placeOf(column, '.group-one'),
    placeOf(column, '.group-two'),
    placeOf(column, '.group-two'),
  ])
})

test('a row whose parent is the column itself has no group', () => {
  document.body.innerHTML = `
    <nav class="sidebar" data-rect="0,0,240,700">
      <a href="#a" data-rect="0,0,240,36">Alpha</a>
      <a href="#b" data-rect="0,36,240,36">Beta</a>
      <a href="#c" data-rect="0,72,240,36">Gamma</a>
    </nav>`

  expect(
    globalThis.mapSidebar('.sidebar').columns[0]?.rows.map((row: MapRow) => row.group),
  ).toEqual([-1, -1, -1])
})

test('mapSidebar skips size/count heuristics when an explicit columnSelector is given', () => {
  document.body.innerHTML = `
    <nav class="mini-panel" data-rect="0,0,240,120">
      <a href="#a" data-rect="8,8,224,32">Only one link</a>
    </nav>`

  expect(globalThis.mapSidebar('.mini-panel').columns).toHaveLength(1)
})

test('mapSidebar ignores trailing icons placed after the label text', () => {
  const rangeSpy = spyOn(Range.prototype, 'getBoundingClientRect').mockImplementation(
    () => new DOMRect(16, 16, 60, 16),
  )

  try {
    document.body.innerHTML = `
      <nav class="sidebar" data-rect="0,0,240,700">
        <button data-rect="8,8,224,32">Section<svg class="chevron" data-rect="208,16,16,16"></svg></button>
      </nav>`

    const [row] = globalThis.mapSidebar('.sidebar').columns[0]?.rows ?? []

    expect(row?.iconSize).toBeNull()
    expect(row?.iconCenter).toBeNull()
  } finally {
    rangeSpy.mockRestore()
  }
})

// A collapsed sidebar measured at the default tokens (rail 48), drawn at a given width.
const collapsedAt = (width: number) => `
  <div class="app-shell">
    <nav class="sidebar" data-collapsed="true" data-rect="0,0,${String(width)},600">
      <a href="#a" class="nav-row" data-rect="8,16,${String(width - 16)},32"><svg data-rect="16,24,16,16"></svg></a>
    </nav>
  </div>`

test('a collapsed sidebar must be exactly one rail wide, even when it is not', () => {
  document.body.innerHTML = collapsedAt(48)

  expect(globalThis.measureSidebar().failures).toEqual([])

  document.body.innerHTML = collapsedAt(64)

  expect(globalThis.measureSidebar().failures).toEqual([
    'sidebar: rail width expected 48, found 64',
  ])
})

test('a column narrower than two rails is a rail without data-collapsed too', () => {
  document.body.innerHTML = `
    <div class="app-shell">
      <nav class="rail" data-rect="0,0,56,600"></nav>
    </div>`

  expect(globalThis.measureSidebar().failures).toEqual([
    'rail: rail width expected 48, found 56',
  ])
})

test('rows wrapped one by one in list items share their list as a group', () => {
  document.body.innerHTML = `
    <nav class="sidebar" data-rect="0,0,240,700">
      <ul class="list" data-rect="0,0,240,120">
        <li data-rect="0,0,240,32"><a href="#a" data-rect="0,0,240,32">Alpha</a></li>
        <li data-rect="0,38,240,32"><a href="#b" data-rect="0,38,240,32">Beta</a></li>
      </ul>
      <ul class="other" data-rect="0,100,240,32">
        <li data-rect="0,100,240,32"><a href="#c" data-rect="0,100,240,32">Gamma</a></li>
      </ul>
    </nav>`
  const column = document.querySelector('.sidebar')

  if (column === null) throw new Error('missing sidebar')

  const groups = globalThis
    .mapSidebar('.sidebar')
    .columns[0]?.rows.map((row: MapRow) => row.group)

  expect(groups).toEqual([
    placeOf(column, '.list'),
    placeOf(column, '.list'),
    placeOf(column, '.other'),
  ])
})

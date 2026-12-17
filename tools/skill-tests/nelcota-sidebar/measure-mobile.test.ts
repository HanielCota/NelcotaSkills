import { afterEach, expect, test } from 'bun:test'

import { watchTab } from '../../../skills/nelcota-sidebar/scripts/measure-mobile.ts'

const DRAWER = 'dialog[open]'

// A drawer with two rows, and a link on the page behind it.
const render = () => {
  document.body.innerHTML =
    '<a href="#behind" id="behind">Behind</a><dialog open><button id="first">One</button><button id="second">Two</button></dialog>'
}

const element = (id: string) => {
  const found = document.getElementById(id)

  if (found === null) throw new Error(`missing #${id}`)

  return found
}

// What a Tab press looks like to the page: keydown (its default moves focus), then keyup.
const pressTab = (moveTo: string | null) => {
  const down = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
  dispatchEvent(down)

  if (!down.defaultPrevented && moveTo !== null) element(moveTo).focus()

  dispatchEvent(new KeyboardEvent('keyup', { key: 'Tab', bubbles: true, cancelable: true }))

  return down
}

afterEach(() => {
  document.body.innerHTML = ''
})

test('Tab that stays in the drawer is not reported', () => {
  render()
  element('first').focus()
  watchTab(DRAWER)
  pressTab('second')
  pressTab('first')

  expect(globalThis.__sbReadTab()).toBe(false)
})

test('focus that reaches the page behind is reported, even on the last press', () => {
  render()
  element('second').focus()
  watchTab(DRAWER)
  pressTab('behind')

  expect(globalThis.__sbReadTab()).toBe(true)
})

test('after focus gets out, later Tabs are swallowed so focus stays where it got out', () => {
  render()
  element('second').focus()
  watchTab(DRAWER)
  pressTab('behind')
  const later = pressTab('first')

  expect(later.defaultPrevented).toBe(true)
  expect(document.activeElement).toBe(element('behind'))
  expect(globalThis.__sbReadTab()).toBe(true)
})

test('reading the watch removes it, so later keys reach the page untouched', () => {
  render()
  element('behind').focus()
  watchTab(DRAWER)
  globalThis.__sbReadTab()

  expect(pressTab(null).defaultPrevented).toBe(false)
})

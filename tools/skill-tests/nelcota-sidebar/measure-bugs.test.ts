import { afterAll, afterEach, beforeAll, expect, spyOn, test } from 'bun:test'

import { findBugs } from '../../../skills/nelcota-sidebar/scripts/measure-bugs.ts'

const mockEval = {
  evaluate: <A>(fn: (arg: A) => unknown, arg: A) => Promise.resolve(fn(arg)),
}

const rectOf = (el: Element) => {
  const [left, top, width, height] = (el.getAttribute('data-rect') ?? '0,0,100,32')
    .split(',')
    .map(Number)

  return new DOMRect(left, top, width, height)
}

const layout = spyOn(Element.prototype, 'getBoundingClientRect')

beforeAll(() => {
  layout.mockImplementation(function getBoundingClientRect(this: Element) {
    return rectOf(this)
  })
})

afterAll(() => {
  layout.mockRestore()
})

afterEach(() => {
  document.body.innerHTML = ''
})

test('reports stale aria-expanded and lost focus after closing', async () => {
  document.body.innerHTML =
    '<button id="toggle" aria-expanded="true">Toggle</button><nav class="sidebar" data-rect="0,0,48,600"></nav>'

  const bugs = await findBugs(mockEval, {
    toggle: '#toggle',
    columns: '.sidebar',
    state: 'closed',
  })

  expect(bugs).toEqual([
    'the toggle says aria-expanded="true", expected "false"',
    'the toggle lost focus after the click (was it re-rendered?)',
  ])
})

test('passes when toggle keeps focus and aria-expanded matches state', async () => {
  document.body.innerHTML =
    '<button id="toggle" aria-expanded="false">Toggle</button><nav class="sidebar" data-collapsed="true" data-rect="0,0,48,600"></nav>'
  const toggle = document.getElementById('toggle')

  toggle?.focus()

  const closedBugs = await findBugs(mockEval, {
    toggle: '#toggle',
    columns: '.sidebar',
    state: 'closed',
  })

  expect(closedBugs).toEqual([])

  toggle?.setAttribute('aria-expanded', 'true')
  const reopenedBugs = await findBugs(mockEval, {
    toggle: '#toggle',
    columns: '.sidebar',
    state: 'reopened',
  })

  expect(reopenedBugs).toEqual([])
})

test('catches focusable controls inside a closed panel unless marked inert', async () => {
  document.body.innerHTML = `
    <button id="toggle" aria-expanded="false">Toggle</button>
    <aside class="panel" data-rect="0,0,0,600"><a href="#x">Still tabbable</a></aside>`
  document.getElementById('toggle')?.focus()

  const bugs = await findBugs(mockEval, {
    toggle: '#toggle',
    columns: '.panel',
    state: 'closed',
  })

  expect(bugs).toEqual([
    '1 controls in a closed panel can still be reached with Tab (mark the panel inert)',
  ])

  document.querySelector('.panel')?.setAttribute('inert', '')
  const fixed = await findBugs(mockEval, {
    toggle: '#toggle',
    columns: '.panel',
    state: 'closed',
  })

  expect(fixed).toEqual([])
})

test('catches faded controls in a collapsed sidebar left in the Tab order, while ignoring visibility: hidden and active nav rows', async () => {
  document.body.innerHTML = `
    <button id="toggle" aria-expanded="false">Toggle</button>
    <nav class="sidebar" data-collapsed="true" data-rect="0,0,48,600">
      <a href="#brand" style="opacity: 0">Faded brand</a>
      <button style="opacity: 0; visibility: hidden">Properly hidden</button>
      <a href="#inbox" style="opacity: 1"><span class="label" style="opacity: 0">Inbox</span></a>
    </nav>`
  document.getElementById('toggle')?.focus()

  const bugs = await findBugs(mockEval, {
    toggle: '#toggle',
    columns: '.sidebar',
    state: 'closed',
  })

  expect(bugs).toEqual([
    '1 faded controls in a collapsed sidebar can still be reached with Tab (set visibility: hidden or inert)',
  ])
})

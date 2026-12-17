import { expect, test } from 'bun:test'

import { judgeDrawer } from './measure-mobile.ts'
import { judgeReload, startsSlowly } from './measure-states.ts'

test('a reload that keeps the closed width on every frame passes', () => {
  expect(judgeReload(48, [48, 48, 48])).toBeNull()
})

test('a reload that forgets the state says so', () => {
  expect(judgeReload(48, [240, 240])).toContain('the state is forgotten: 240px instead of 48px')
})

test('a reload that paints open first and then closes is caught', () => {
  expect(judgeReload(48, [240, 180, 48])).toContain('the first frames show 240px, then it moves to 48px')
})

test('a reload with no frames reports the missing column', () => {
  expect(judgeReload(48, [])).toContain('did not come back')
})

test('the curve is judged only on a normal frame', () => {
  expect(startsSlowly('34% at 31ms')).toBe(false)
  expect(startsSlowly('4% at 31ms')).toBe(true)
  expect(startsSlowly('4% at 90ms')).toBe(false)
  expect(startsSlowly('width did not change')).toBe(false)
})

const drawer = { isModal: true, hasFocus: true, expanded: 'true', smallest: 44, focusable: 9 }

test('a modal drawer with focus inside and big rows passes', () => {
  expect(judgeDrawer(drawer)).toEqual([])
})

test('every drawer problem is reported at once', () => {
  const found = judgeDrawer({ ...drawer, isModal: false, hasFocus: false, expanded: 'false', smallest: 32 })

  expect(found).toHaveLength(4)
  expect(found[3]).toContain('tap targets are 32px tall')
})

test('a drawer whose rows are not found does not pass the tap check by default', () => {
  expect(judgeDrawer({ ...drawer, smallest: null })).toEqual(['no tap targets found in the drawer: pass --set targets=<selector of its rows>'])
})

test('no dialog at all is one clear failure', () => {
  expect(judgeDrawer(null)).toEqual(['the menu button opened no dialog (mobile.md: a <dialog> opened with showModal())'])
})

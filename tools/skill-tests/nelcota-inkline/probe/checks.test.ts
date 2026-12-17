import { afterEach, expect, test } from 'bun:test'

import { firstBest } from '../../../../skills/nelcota-inkline/scripts/probe/checks-column.ts'
import { indexRows } from '../../../../skills/nelcota-inkline/scripts/probe/checks-row.ts'
import type { Item } from '../../../../skills/nelcota-inkline/scripts/probe/types.ts'

afterEach(() => {
  document.body.innerHTML = ''
})

test('the best value is the first with the highest score, as a stable sort would put it', () => {
  const scored = [
    { name: 'a', score: 1 },
    { name: 'b', score: 3 },
    { name: 'c', score: 3 },
    { name: 'd', score: 2 },
  ]

  expect(firstBest(scored, (entry) => entry.score)?.name).toBe('b')
  expect(firstBest([], () => 0)).toBeUndefined()
})

const elementOf = (selector: string) => {
  const el = document.querySelector(selector)

  if (el === null) throw new Error(`no ${selector} in the test page`)

  return el
}

test('each row child gets the icons and texts inside its own tree, in item order', () => {
  document.body.innerHTML =
    '<a class="row"><span class="icon"><svg class="i1"></svg></span><span class="label"><b class="t1">A</b><b class="t2">B</b></span></a>'

  const row = elementOf('.row')
  const host = elementOf('.label')
  const shadow = host.attachShadow({ mode: 'open' })

  shadow.innerHTML = '<i class="hidden">C</i>'

  const items: Item[] = [
    { el: elementOf('.i1'), kind: 'icon', region: null },
    { el: elementOf('.t2'), kind: 'text', region: null },
    { el: elementOf('.t1'), kind: 'text', region: null },
    { el: shadow.querySelector('.hidden') ?? row, kind: 'text', region: null },
  ]
  const index = indexRows([[elementOf('.icon'), host]], items)

  expect(index.units.get(elementOf('.icon'))).toEqual({ icons: [elementOf('.i1')], texts: [] })
  expect(index.units.get(host)?.texts).toEqual([elementOf('.t2'), elementOf('.t1')])
  expect(index.iconByParent.get(elementOf('.icon'))).toBe(elementOf('.i1'))
  expect(index.iconByParent.has(row)).toBe(false)
})

import { expect, test } from 'bun:test'

import { linkedRuns } from '../../../../skills/nelcota-inkline/scripts/probe/runs.ts'
import type { Sample } from '../../../../skills/nelcota-inkline/scripts/probe/types.ts'

// A text sample 20px tall starting at top, its ink from left to right: only the box matters here.
const at = (top: number, left = 40, right = left + 100): Sample => ({
  axis: 'label-x',
  el: document.body,
  value: left,
  region: null,
  box: { l: left, t: top, r: right, b: top + 20 },
})

// A heading at the page edge, drawn across the line at 40.
const across = (top: number) => at(top, 0, 300)

const boxesOf = (samples: Sample[]) => samples.map((sample) => sample.box)

const topsOf = (runs: Sample[][]) => runs.map((run) => run.map((sample) => sample.box.t))

test('a line ends where content drawn across it fills a gap of more than 96px', () => {
  const line = [at(0), at(30), at(60), at(400), at(430), at(460)]

  expect(topsOf(linkedRuns(line, boxesOf([...line, across(150), across(250)])))).toEqual([
    [0, 30, 60],
    [400, 430, 460],
  ])
})

test('indented content in the gap never reaches the line, so the line goes on', () => {
  const line = [at(0), at(30), at(200)]

  expect(topsOf(linkedRuns(line, boxesOf([...line, at(80, 56), at(110, 56)])))).toEqual([
    [0, 30, 200],
  ])
})

test('empty space does not end a line, however long', () => {
  const line = [at(0), at(30), at(60), at(700)]

  expect(topsOf(linkedRuns(line, boxesOf(line)))).toEqual([[0, 30, 60, 700]])
})

test('content across the line in a gap of 96px or less keeps the line whole', () => {
  const line = [at(0), at(30), at(146)]

  expect(topsOf(linkedRuns(line, boxesOf([...line, across(80)])))).toEqual([[0, 30, 146]])
})

test('a card or video drawn across the line ends it like text does', () => {
  const line = [at(0), at(30), at(60), at(400), at(430), at(460)]
  const video = { l: 0, t: 120, r: 360, b: 340 }

  expect(topsOf(linkedRuns(line, [...boxesOf(line), video]))).toEqual([
    [0, 30, 60],
    [400, 430, 460],
  ])
})

test('members are read top to bottom, whatever their order in the group', () => {
  const line = [at(430), at(0), at(400), at(30)]

  expect(topsOf(linkedRuns(line, boxesOf([...line, across(200)])))).toEqual([
    [0, 30],
    [400, 430],
  ])
})

import { expect, test } from 'bun:test'

import { eachLimited } from '../../../../skills/nelcota-inkline/scripts/cli/rules.ts'

const tick = () => new Promise<void>((resolve) => setTimeout(resolve, 1))

test('every value runs, never more than the limit at once, and a failure does not stop the rest', async () => {
  const state = { running: 0, peak: 0, done: [] as number[] }

  await eachLimited([1, 2, 3, 4, 5, 6, 7], 3, async (value) => {
    state.running += 1
    state.peak = Math.max(state.peak, state.running)
    await tick()
    state.running -= 1

    if (value === 2) throw new Error('fails')

    state.done.push(value)
  })

  expect(state.peak).toBe(3)
  expect(state.done.sort((a, b) => a - b)).toEqual([1, 3, 4, 5, 6, 7])
})

test('no values run nothing', async () => {
  const seen: number[] = []

  await eachLimited([], 4, async (value: number) => {
    seen.push(value)
    await tick()
  })

  expect(seen).toEqual([])
})

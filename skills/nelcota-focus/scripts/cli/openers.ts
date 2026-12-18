// Opens every dialog, menu and popover from the keyboard and checks what a keyboard user needs: Enter opens it,
// focus moves in, a modal keeps it, a menu answers the arrows, Esc closes it and focus comes back to the opener.

import type { Opened } from '../probe/types.ts'
import { isRecord } from '../kit/result.ts'
import type { Observation } from './findings.ts'
import type { Page } from './page.ts'

const call = (page: Page, name: string, ...args: unknown[]) => page.evaluate(`globalThis.__focus.${name}(${args.map((arg) => JSON.stringify(arg)).join(', ')})`)

const numberOf = (value: unknown) => (typeof value === 'number' ? value : 0)

const textOf = (value: unknown) => (typeof value === 'string' ? value : '')

const KINDS = new Set(['modal', 'dialog', 'menu', 'popup'])

const isOpened = (value: unknown): value is Opened =>
  isRecord(value) && typeof value['key'] === 'number' && typeof value['sel'] === 'string' && KINDS.has(String(value['kind'])) && typeof value['native'] === 'boolean' && typeof value['items'] === 'number'

const isInside = async (page: Page, opened: Opened) => (await call(page, 'isInside', opened.key)) === true

const ensureInside = async (page: Page, opened: Opened) => {
  if (!(await isInside(page, opened))) await call(page, 'focusFirstIn', opened.key)
}

const arrowObservations = async (page: Page, opened: Opened): Promise<Observation[]> => {
  if (opened.kind !== 'menu' || opened.items < 2) return []


  await ensureInside(page, opened)

  const before = numberOf(await call(page, 'activeKey'))

  await page.press('ArrowDown')
  await page.frame()

  const after = numberOf(await call(page, 'activeKey'))

  if (after !== before && (await isInside(page, opened))) return []


  return [{ rule: 'no-arrows', sel: opened.sel, cause: 'ArrowDown leaves focus where it was' }]
}

const leakObservations = async (page: Page, opened: Opened): Promise<Observation[]> => {
  if (opened.kind !== 'modal') return []


  await ensureInside(page, opened)

  for (let press = 0; press < opened.items + 2; press += 1) {
    await page.press('Tab')
    await page.frame()

    const active = numberOf(await call(page, 'activeKey'))

    // 0 is the browser's own controls, where a native modal sends focus between its last and first item.
    if (active !== 0 && !(await isInside(page, opened))) return [{ rule: 'trap-leak', sel: opened.sel, cause: `Tab leaves the modal for ${textOf(await call(page, 'selectorOfKey', active))}` }]
  }

  return []
}

const escapeObservations = async (page: Page, opened: Opened, trigger: { key: number; sel: string }): Promise<Observation[]> => {
  await page.press('Escape')
  await page.frame()

  if ((await call(page, 'isOpen', opened.key)) === true) return [{ rule: 'no-escape', sel: opened.sel, cause: 'Esc leaves it open' }]


  const active = numberOf(await call(page, 'activeKey'))

  if (active === trigger.key) return []


  const landing = active === 0 ? 'the page' : textOf(await call(page, 'selectorOfKey', active))

  return [{ rule: 'focus-lost', sel: trigger.sel, cause: `closing ${opened.sel} sends focus to ${landing}` }]
}

// A disclosure that only shows content (an accordion panel) has no focus or Esc contract to test.
const isTestable = (opened: Opened) => opened.kind !== 'popup' || opened.native

const openedObservations = async (page: Page, opened: Opened, trigger: { key: number; sel: string }): Promise<Observation[]> => {
  if (!isTestable(opened)) return []


  const focusIn: Observation[] =
    (opened.kind === 'modal' || opened.kind === 'menu') && !(await isInside(page, opened)) ? [{ rule: 'no-focus-in', sel: opened.sel, cause: `opened by ${trigger.sel}, focus stays outside` }] : []
  const handmade: Observation[] = opened.kind === 'modal' && !opened.native ? [{ rule: 'handmade-modal', sel: opened.sel, cause: null }] : []
  const arrows = await arrowObservations(page, opened)
  const leak = await leakObservations(page, opened)

  return [...focusIn, ...arrows, ...leak, ...handmade, ...(await escapeObservations(page, opened, trigger))]
}

const testOpener = async (page: Page, extra: string[], index: number): Promise<Observation[]> => {
  const key = numberOf(await call(page, 'triggerAt', extra, index))

  if (key === 0) return []


  const trigger = { key, sel: textOf(await call(page, 'selectorOfKey', key)) }
  const before = await call(page, 'openKeys')
  const state = await call(page, 'stateOf', key)
  const url = await page.url()

  await call(page, 'focusKey', key)
  await page.press('Enter')
  await page.frame()

  // It navigated: a link that only looks like an opener.
  if ((await page.url()) !== url) return []


  const opened = await call(page, 'openedBy', key, before)

  if (isOpened(opened)) return openedObservations(page, opened, trigger)

  if ((await call(page, 'stateOf', key)) !== state) return []


  return [{ rule: 'no-keyboard-open', sel: trigger.sel, cause: 'Enter on it changes nothing' }]
}

// Each opener starts from a fresh page, so what the previous one left open cannot pass for its own result.
export const testOpeners = async (page: Page, reload: () => Promise<void>, extra: string[]): Promise<Observation[]> => {
  const count = numberOf(await call(page, 'triggerCount', extra))
  const observations: Observation[] = []

  for (let index = 0; index < count; index += 1) {
    await reload()
    observations.push(...(await testOpener(page, extra, index)))
  }

  return observations
}

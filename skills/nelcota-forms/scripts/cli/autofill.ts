// Chrome's real autofill, driven over CDP: the browser reads the form with its own heuristics and fills it from a
// test profile, then reports what it took each field for. Nothing is saved in the browser.

import { isRecord } from '../kit/result.ts'
import { KINDS } from '../probe/kinds.ts'
import type { Field, Form } from '../probe/types.ts'
import type { Filled, FillResult } from './judge-fill.ts'
import type { Page } from './page.ts'
import { addressFields } from './profile.ts'
import { readStates } from './state.ts'

// Chrome reads a form's fields a moment after they appear; until then a trigger answers "Field not found".
const TRIGGER_TRIES = 25
const TRIGGER_GAP = 150
const EVENT_TIMEOUT = 10_000
// Time for the page's own input handlers (masks, React state) to react to what autofill wrote.
const SETTLE = 400

export class NoAutofill extends Error {}

export const enableAutofill = async (page: Page) => {
  try {
    await page.cdp.send('Autofill.enable')
  } catch {
    throw new NoAutofill('this browser has no autofill (Playwright\'s headless shell leaves it out): pass --browser with Chrome, Edge or a full Chromium')
  }
}

const anchorOf = (fields: Field[]) => fields.find((field) => field.shown && field.kind !== null && KINDS[field.kind].family !== null) ?? null

const tryTrigger = async (page: Page, fieldId: number) => {
  for (let attempt = 0; attempt < TRIGGER_TRIES; attempt += 1) {
    const done = await page.cdp.send('Autofill.trigger', { fieldId, address: { fields: addressFields() } }).then(
      () => true,
      () => false,
    )

    if (done) return true

    await page.wait(TRIGGER_GAP)
  }

  return false
}

const textOf = (value: unknown) => (typeof value === 'string' ? value : '')

const filledOf = (entry: unknown): [number, Filled] | null => {
  if (!isRecord(entry) || typeof entry['fieldId'] !== 'number') return null


  return [entry['fieldId'], { type: textOf(entry['autofillType']), strategy: textOf(entry['fillingStrategy']), value: textOf(entry['value']) }]
}

export const filledFieldsOf = (params: unknown) => {
  const list = isRecord(params) ? params['filledFields'] : undefined

  if (!Array.isArray(list)) return []


  // Each pair is wrapped once more: flatMap would spread a bare [id, field] pair into two entries.
  return list.flatMap((entry) => {
    const pair = filledOf(entry)

    return pair === null ? [] : [pair]
  })
}

// Backend node ids, which the event names fields by, mapped back to the probe's keys.
const keysByNode = async (page: Page, fields: Field[]) => {
  const keys = new Map<number, number>()

  for (const field of fields) {
    const node = await page.nodeOf(`globalThis.__forms.el(${String(field.key)})`)

    if (node !== null) keys.set(node, field.key)
  }

  return keys
}

const toResult = async (page: Page, fields: Field[], params: unknown): Promise<FillResult> => {
  const keys = await keysByNode(page, fields)
  const filled = new Map<number, Filled>()

  for (const [node, entry] of filledFieldsOf(params)) {
    const key = keys.get(node)

    if (key !== undefined) filled.set(key, entry)
  }

  await page.wait(SETTLE)

  const states = await readStates(page, fields.map((field) => field.key))

  return { recognized: true, filled, values: new Map(states.map((state) => [state.key, state.value])) }
}

// Fills the form from the test profile; null when the form asks for nothing an address profile holds.
export const autofillForm = async (page: Page, form: Form, fields: Field[]): Promise<FillResult | null> => {
  const own = fields.filter((field) => field.form === form.key)
  const anchor = anchorOf(own)

  if (anchor === null) return null


  await page.evaluate(`globalThis.__forms.focusKey(${String(anchor.key)})`)

  const fieldId = await page.nodeOf(`globalThis.__forms.el(${String(anchor.key)})`)
  const event = page.cdp.once('Autofill.addressFormFilled', EVENT_TIMEOUT)

  // Awaited below only when the trigger worked; a timeout while it was still retrying must not go unhandled.
  event.done.catch(() => undefined)

  try {
    if (fieldId === null || !(await tryTrigger(page, fieldId))) return { recognized: false, filled: new Map(), values: new Map() }


    return await toResult(page, own, await event.done)
  } finally {
    event.cancel()
  }
}

// Real submits on a freshly loaded page, with every write request answered by the guard: the empty form, Enter in a
// filled form, a server that answers 500, and a second press while the first is pending.

import type { Field, FieldState, Form } from '../probe/types.ts'
import { autofillForm } from './autofill.ts'
import type { Observation } from './findings.ts'
import type { Guard } from './guard.ts'
import { judgeEmpty, judgeServerError, noEnterCause, type Outcome } from './judge-submit.ts'
import type { Page } from './page.ts'
import { isTypedType, typedValue } from './profile.ts'
import { probeCall, readActive, readCollected, readNewTexts, readPoint, readSeen, readStates, type Collected } from './state.ts'

// The guard holds a request 700 ms; then the page needs a moment to show what it does with the answer.
const AFTER_SUBMIT = 1600
// A person's double click, or an impatient second press.
const SECOND_PRESS = 120

export type Context = { page: Page; guard: Guard; scope: string; load: () => Promise<void> }

export type Checked = { observations: Observation[]; notes: string[] }

const loadForm = async (context: Context, index: number): Promise<(Collected & { form: Form }) | null> => {
  await context.load()

  const collected = await readCollected(context.page, context.scope)
  const form = collected.forms[index]

  return form === undefined ? null : { ...collected, form, fields: collected.fields.filter((field) => field.form === form.key) }
}

const pressSubmit = async (page: Page, form: Form) => {
  if (form.submit === null) return false


  const point = await readPoint(page, form.submit)

  if (point === null) return false

  await page.click(point)

  return true
}

const outcomeOf = async (context: Context, form: Form, fields: Field[]): Promise<Outcome> => {
  const { page } = context
  const keys = fields.map((field) => field.key)
  const texts = await readNewTexts(page, keys)
  const focusOnErrors = await probeCall(page, 'focusOnTexts', texts.map((text) => text.key))

  return { form, fields, seen: await readSeen(page), held: context.guard.held(), texts, states: await readStates(page, keys), active: await readActive(page), focusOnErrors: focusOnErrors === true }
}

const firstTyped = (fields: Field[]) => fields.find((field) => field.shown && isTypedType(field.type) && field.type !== 'textarea') ?? null

const startWatching = async (context: Context, status: number) => {
  await probeCall(context.page, 'watch')
  await probeCall(context.page, 'markTexts')
  context.guard.arm(status)
}

export const checkEmpty = async (context: Context, index: number): Promise<Checked> => {
  const loaded = await loadForm(context, index)

  if (loaded === null) return { observations: [], notes: [] }


  const { form, fields } = loaded
  const typed = firstTyped(fields)

  await startWatching(context, 400)

  if (typed !== null) await probeCall(context.page, 'focusKey', typed.key)

  if (!(await pressSubmit(context.page, form)) && typed !== null) await context.page.enter()

  await context.page.wait(AFTER_SUBMIT)

  const outcome = await outcomeOf(context, form, fields)

  if (outcome.held.some((request) => request.page)) return { observations: [], notes: [`${form.sel} posts as a page load: the empty submit was answered by a new page and not checked`] }


  return { observations: judgeEmpty(outcome), notes: [] }
}

const fillEmptyFields = async (page: Page, fields: Field[]) => {
  const states = await readStates(page, fields.map((field) => field.key))

  for (const field of fields.filter((entry) => entry.shown)) {
    const value = typedValue(field.kind, field.type)
    const empty = states.find((state) => state.key === field.key)?.value === ''

    if (!empty) continue

    if (isTypedType(field.type)) {
      await probeCall(page, 'selectKey', field.key)
      await page.paste(value)

      continue
    }

    await probeCall(page, 'setValue', field.key, value)
  }
}

const fillForm = async (context: Context, loaded: Collected & { form: Form }) => {
  await autofillForm(context.page, loaded.form, loaded.fields).catch(() => null)
  await fillEmptyFields(context.page, loaded.fields)
  await probeCall(context.page, 'fillRest', loaded.form.key)
}

// Enter in a filled field, then the submit button: the second press finds the first request still pending.
const sendTwice = async (context: Context, form: Form, typed: Field | null): Promise<Observation[]> => {
  const { page } = context

  if (typed !== null) {
    await probeCall(page, 'focusKey', typed.key)
    await page.enter()
    await page.wait(SECOND_PRESS)
  }

  const seen = await readSeen(page)
  const entered = seen.submits > 0 || seen.invalids.length > 0 || context.guard.held().length > 0

  await pressSubmit(page, form)

  if (!entered) {
    await page.wait(SECOND_PRESS)
    await pressSubmit(page, form)
  }

  return entered || typed === null ? [] : [{ rule: 'no-enter', sel: form.sel, cause: noEnterCause(form, typed.label) }]
}

const skipNote = (outcome: Outcome) => {
  if (outcome.held.some((request) => request.page) || outcome.seen.navigations > 0) return `${outcome.form.sel} posts as a page load: a server error comes back as a new page and was not checked`

  if (outcome.seen.invalids.length > 0) return `${outcome.form.sel} filled with test data did not pass the browser's own checks (${outcome.seen.invalids.join(', ')}): the server error was not checked`

  if (outcome.held.length === 0) return `${outcome.form.sel} sent no request with test data: the server error was not checked`


  return null
}

export const checkServerError = async (context: Context, index: number): Promise<Checked> => {
  const loaded = await loadForm(context, index)

  if (loaded === null) return { observations: [], notes: [] }


  await fillForm(context, loaded)

  const { form, fields } = loaded
  const before: FieldState[] = await readStates(context.page, fields.map((field) => field.key))

  await startWatching(context, 500)

  const noEnter = await sendTwice(context, form, firstTyped(fields))

  await context.page.wait(AFTER_SUBMIT)

  const outcome = await outcomeOf(context, form, fields)
  const note = skipNote(outcome)

  if (note !== null) return { observations: noEnter, notes: [note] }


  return { observations: [...noEnter, ...judgeServerError(outcome, before)], notes: [] }
}

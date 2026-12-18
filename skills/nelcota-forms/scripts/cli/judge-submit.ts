// What a submit should show a person, judged from what the page did. Pure: the browser part lives in submit.ts.

import type { Field, FieldState, Form, NewText, Watched } from '../probe/types.ts'
import type { Observation } from './findings.ts'

// A write request the audit held and answered itself.
// page: the request is a page load (a form posted without script), which takes the page away.
export type Held = { method: string; url: string; page: boolean }

export type Outcome = {
  form: Form
  fields: Field[]
  seen: Watched
  held: Held[]
  texts: NewText[]
  states: FieldState[]
  active: number | null
  // Focus is on an error text or on an element that holds one (an error summary).
  focusOnErrors: boolean
}

const flatten = (text: string) => text.toLowerCase().replaceAll(/\s+/g, ' ').trim()

const stateOf = (outcome: Outcome, key: number) => outcome.states.find((state) => state.key === key)

const fieldOf = (outcome: Outcome, key: number | null) => outcome.fields.find((field) => field.key === key)

const isLinked = (text: string, field: Field, state: FieldState | undefined) => {
  const wanted = flatten(text)

  return flatten(state?.description ?? '').includes(wanted) || flatten(field.label).includes(wanted)
}

const unlinked = (outcome: Outcome): Observation[] =>
  outcome.texts.flatMap((text) => {
    const field = fieldOf(outcome, text.field)

    if (field === undefined || isLinked(text.text, field, stateOf(outcome, field.key))) return []


    return [{ rule: 'error-unlinked', sel: field.sel, cause: `"${text.text}" shows next to the field but is not its description` }]
  })

const errorKeys = (outcome: Outcome) => new Set([...outcome.texts.flatMap((text) => (text.field === null ? [] : [text.field])), ...outcome.states.filter((state) => state.invalid).map((state) => state.key)])

const focusAfterError = (outcome: Outcome): Observation[] => {
  const errored = errorKeys(outcome)

  if (outcome.focusOnErrors || (outcome.active !== null && errored.has(outcome.active))) return []


  const where = fieldOf(outcome, outcome.active)?.sel ?? 'the button or the page'

  return [{ rule: 'error-no-focus', sel: outcome.form.sel, cause: `after the failed submit, focus stayed on ${where}` }]
}

const silentCause = (outcome: Outcome) => {
  if (outcome.held.length > 0) return 'the empty form was sent, and the error answer showed nothing'

  if (outcome.seen.submits === 0) return 'submitting the empty form did nothing on screen'


  return 'the empty form was stopped without a word on screen'
}

// The empty form was submitted: the browser's own validation, or messages the page shows, must tell what is missing.
export const judgeEmpty = (outcome: Outcome): Observation[] => {
  if (outcome.seen.invalids.length > 0) return []


  const shown = outcome.texts.length > 0 || outcome.states.some((state) => state.invalid)

  if (!shown) return [{ rule: 'error-silent', sel: outcome.form.sel, cause: silentCause(outcome) }]


  return [...unlinked(outcome), ...focusAfterError(outcome)]
}

const lost = (outcome: Outcome, before: FieldState[]): Observation[] =>
  before.flatMap((old) => {
    const field = fieldOf(outcome, old.key)
    const now = stateOf(outcome, old.key)

    // Clearing a password after a failure is fine; everything else the person typed must stay.
    if (field === undefined || field.type === 'password' || old.value === '' || (now?.value ?? '') !== '') return []


    return [{ rule: 'lost-on-error', sel: field.sel, cause: 'the server answered 500 and the page emptied what was typed' }]
  })

const doubled = (outcome: Outcome): Observation[] => {
  const counts = new Map<string, number>()

  for (const request of outcome.held) counts.set(`${request.method} ${request.url}`, (counts.get(`${request.method} ${request.url}`) ?? 0) + 1)


  const twice = [...counts.entries()].find(([, count]) => count > 1)

  return twice === undefined ? [] : [{ rule: 'double-submit', sel: outcome.form.sel, cause: `two quick submits sent ${twice[0]} ${String(twice[1])} times` }]
}

// The filled form was sent and the server answered 500: the person must be told, keep what they typed, and a second
// press while the first is pending must not send it again.
export const judgeServerError = (outcome: Outcome, before: FieldState[]): Observation[] => {
  const told = outcome.texts.length > 0 || outcome.states.some((state) => state.invalid)
  const silent: Observation[] = told ? [] : [{ rule: 'error-silent', sel: outcome.form.sel, cause: 'the server answered 500 and nothing on the page changed' }]

  return [...doubled(outcome), ...lost(outcome, before), ...silent]
}

export const noEnterCause = (form: Form, label: string) => {
  if (!form.native) return 'the fields are not in a <form>'

  if (!form.realSubmit) return 'the form has no submit button'


  return `Enter in "${label}" did not submit: a keydown handler stops it`
}

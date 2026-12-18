// What a submit should show a person, judged from what the page did. Pure: the browser part lives in submit.ts.

import type { Field, FieldState, Form, NewText, Watched } from '../probe/types.ts'
import type { Observation } from './findings.ts'

// A write request the audit held and answered itself.
// page: the request is a page load (a form posted without script), which takes the page away.
// data: its body as text (null when the browser did not hand it over), to tell the form's own request from others.
export type Held = { method: string; url: string; page: boolean; data: string | null }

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

const stateOf = (outcome: Outcome, key: number) => outcome.states.find((state) => state.key === key)

const fieldOf = (outcome: Outcome, key: number | null) => outcome.fields.find((field) => field.key === key)

const unlinked = (outcome: Outcome): Observation[] =>
  outcome.texts.flatMap((text) => {
    const field = fieldOf(outcome, text.field)

    if (field === undefined || text.linked) return []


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
    if (field === undefined || !field.shown || field.type === 'password' || old.value === '' || (now?.value ?? '') !== '') return []


    return [{ rule: 'lost-on-error', sel: field.sel, cause: 'the server answered 500 and the page emptied what was typed' }]
  })

const decoded = (text: string) => {
  try {
    return decodeURIComponent(text.replaceAll('+', ' '))
  } catch {
    return text
  }
}

// A request the form sent carries what was typed in it; an analytics call that happens to go out on the same click
// does not. A body the browser did not hand over is taken as the form's.
export const formRequests = (held: Held[], before: FieldState[]) => {
  const values = before.map((state) => state.value.trim()).filter((value) => value.length >= 4)

  return held.filter((request) => {
    if (request.data === null || values.length === 0) return true


    const sent = decoded(`${request.url} ${request.data}`)

    return values.some((value) => sent.includes(value))
  })
}

// Where a request went, without the origin: a local audit serves the page on a new port every run.
const pathOf = (url: string) => {
  try {
    const parsed = new URL(url)

    return `${parsed.pathname}${parsed.search}`
  } catch {
    return url
  }
}

const doubled = (outcome: Outcome, before: FieldState[]): Observation[] => {
  const counts = new Map<string, number>()

  for (const request of formRequests(outcome.held, before)) {
    const key = `${request.method} ${pathOf(request.url)}`

    counts.set(key, (counts.get(key) ?? 0) + 1)
  }

  const twice = [...counts.entries()].find(([, count]) => count > 1)

  return twice === undefined ? [] : [{ rule: 'double-submit', sel: outcome.form.sel, cause: `two quick submits sent ${twice[0]} ${String(twice[1])} times` }]
}

// The filled form was sent and the server answered 500: the person must be told, keep what they typed, and a second
// press while the first is pending must not send it again.
export const judgeServerError = (outcome: Outcome, before: FieldState[]): Observation[] => {
  const told = outcome.texts.length > 0 || outcome.states.some((state) => state.invalid)
  const silent: Observation[] = told ? [] : [{ rule: 'error-silent', sel: outcome.form.sel, cause: 'the server answered 500 and nothing on the page changed' }]

  return [...doubled(outcome, before), ...lost(outcome, before), ...silent]
}

export const noEnterCause = (form: Form, label: string) => {
  if (!form.native) return 'the fields are not in a <form>'

  if (!form.realSubmit) return 'the form has no submit button'


  return `Enter in "${label}" did not submit: a keydown handler stops it`
}

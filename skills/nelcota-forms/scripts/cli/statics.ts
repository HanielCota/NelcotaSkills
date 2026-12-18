// What the markup already tells: names, autocomplete tokens, the phone keyboard and iOS zoom. Pure: no browser.

import { fieldToken, FIELD_TOKENS, KINDS, type Keyboard, type Kind } from '../probe/kinds.ts'
import type { Field } from '../probe/types.ts'
import type { Observation } from './findings.ts'

// iOS zooms the page into a field whose text is smaller than this.
const IOS_MIN_FONT = 16
// Values that are runs of digits, where type="number" loses zeros, dashes and spaces.
const DIGIT_KINDS = new Set(['tel', 'postal-code', 'cpf', 'cnpj', 'cc-number', 'cc-csc', 'cc-exp', 'otp'])
const TEXT_TYPES = new Set(['text', 'search', 'textarea', ''])
// Card and one-time codes: autocomplete="off" there is common practice (payment rules, single use), not a fault.
const OFF_ALLOWED = new Set(['cc-number', 'cc-csc', 'cc-exp', 'cc-name', 'otp'])

const nameObservations = (field: Field): Observation[] => {
  if (field.nameFrom === 'none') return [{ rule: 'no-label', sel: field.sel, cause: 'no <label>, aria-label, aria-labelledby or title' }]

  if (field.nameFrom === 'placeholder') return [{ rule: 'placeholder-label', sel: field.sel, cause: `only the placeholder "${field.label}" names it` }]


  return []
}

const tokenSuggestion = (field: Field) => {
  const first = field.kind === null ? undefined : KINDS[field.kind].tokens[0]

  return first === undefined ? '' : `; it asks for ${field.kind ?? ''}: autocomplete="${first}"`
}

// A token that is not in the HTML list, "off" on personal data, or a real token for something the label does not ask.
const tokenProblem = (token: string, kind: Kind, label: string) => {
  const accepted = KINDS[kind].tokens

  if (token === 'off') return accepted.length === 0 || OFF_ALLOWED.has(kind) ? null : 'autocomplete="off" on personal data'

  if (!FIELD_TOKENS.has(token)) return `"${token}" is not an autocomplete token`


  return accepted.length > 0 && !accepted.includes(token) ? `autocomplete="${token}" on a field labeled "${label}"` : null
}

const tokenObservations = (field: Field): Observation[] => {
  const token = fieldToken(field.autocomplete)

  // Password fields have a rule of their own.
  if (token === null || token === 'on' || field.kind === null || field.type === 'password') return []


  const problem = tokenProblem(token, field.kind, field.label)

  return problem === null ? [] : [{ rule: 'bad-token', sel: field.sel, cause: `${problem}${tokenSuggestion(field)}` }]
}

// The inputmode values and types that open each keyboard. A numeric pad types a national phone number with its area
// code as well as the phone pad does.
const KEYBOARDS: Record<Keyboard, { modes: string[]; types: string[] }> = {
  email: { modes: ['email'], types: ['email'] },
  tel: { modes: ['tel', 'numeric'], types: ['tel'] },
  numeric: { modes: ['numeric', 'decimal', 'tel'], types: ['tel'] },
}

const hasKeyboard = (field: Field, keyboard: Keyboard) => KEYBOARDS[keyboard].modes.includes(field.inputmode) || KEYBOARDS[keyboard].types.includes(field.type)

const KEYBOARD_FIX: Record<Keyboard, string> = { email: 'type="email"', tel: 'type="tel"', numeric: 'inputmode="numeric"' }

const keyboardObservations = (field: Field): Observation[] => {
  if (field.kind === null) return []

  if (field.type === 'number' && DIGIT_KINDS.has(field.kind)) return [{ rule: 'number-type', sel: field.sel, cause: `type="number" on ${field.kind}` }]


  const keyboard = KINDS[field.kind].keyboard

  if (keyboard === null || !TEXT_TYPES.has(field.type) || hasKeyboard(field, keyboard)) return []


  return [{ rule: 'wrong-keyboard', sel: field.sel, cause: `${field.kind} opens the letter keyboard: needs ${KEYBOARD_FIX[keyboard]}` }]
}

const passwordObservations = (field: Field): Observation[] => {
  if (field.type !== 'password') return []


  const token = fieldToken(field.autocomplete)

  if (token === 'new-password' || token === 'current-password' || token === 'one-time-code') return []


  const given = field.autocomplete === '' ? 'no autocomplete' : `autocomplete="${field.autocomplete}"`

  return [{ rule: 'password-token', sel: field.sel, cause: `password field with ${given}` }]
}

const zoomObservations = (field: Field, mobile: boolean): Observation[] => {
  if (!mobile || field.fontSize >= IOS_MIN_FONT || Number.isNaN(field.fontSize)) return []


  return [{ rule: 'zoom-on-focus', sel: field.sel, cause: `font-size ${String(field.fontSize)}px on a phone` }]
}

export const staticObservations = (fields: Field[], mobile: boolean): Observation[] =>
  fields
    .filter((field) => field.shown)
    .flatMap((field) => [...nameObservations(field), ...tokenObservations(field), ...keyboardObservations(field), ...passwordObservations(field), ...zoomObservations(field, mobile)])

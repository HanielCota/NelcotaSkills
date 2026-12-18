// The forms on the page and every field a person fills in, with the name a screen reader reads and what it asks for.

import { kindFromSources, resolvePerson } from './kinds.ts'
import { keyOf } from './registry.ts'
import { selectorOf } from './selector.ts'
import type { Box, Field, Form, NameSource } from './types.ts'

const FIELD_SELECTOR = 'input, select, textarea'
// Types nobody types into: buttons, hidden values and controls that need no keyboard or autofill.
const SKIPPED_TYPES = new Set(['hidden', 'submit', 'button', 'reset', 'image', 'file', 'range', 'color', 'checkbox', 'radio'])
const SUBMIT_SELECTOR = 'button:not([type]), button[type="submit"], input[type="submit"], input[type="image"]'

type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement

const isControl = (el: Element): el is Control => el instanceof HTMLInputElement || el instanceof HTMLSelectElement || el instanceof HTMLTextAreaElement

const isFillable = (el: Control) => !(el instanceof HTMLInputElement && SKIPPED_TYPES.has(el.type)) && !el.disabled

const textOfIds = (ids: string) =>
  ids
    .split(/\s+/)
    .map((id) => (id === '' ? '' : (document.getElementById(id)?.textContent ?? '')))
    .join(' ')
    .replaceAll(/\s+/g, ' ')
    .trim()

// The label's own text, without the text of the control inside it (a select's options would read as the label).
const labelText = (label: HTMLLabelElement) => {
  const copy = label.cloneNode(true)

  if (!(copy instanceof HTMLElement)) return ''

  for (const inner of copy.querySelectorAll('input, select, textarea, button')) inner.remove()


  return copy.textContent.replaceAll(/\s+/g, ' ').trim()
}

const labelsOf = (el: Control) => [...(el.labels ?? [])].map(labelText).filter((text) => text !== '').join(' ')

// The accessible name in the order browsers compute it, with a placeholder as the last, weakest source.
export const nameOf = (el: Control): { label: string; from: NameSource } => {
  const candidates: [() => string, NameSource][] = [
    [() => textOfIds(el.getAttribute('aria-labelledby') ?? ''), 'aria'],
    [() => (el.getAttribute('aria-label') ?? '').trim(), 'aria'],
    [() => labelsOf(el), 'label'],
    [() => el.title.trim(), 'title'],
    [() => (el instanceof HTMLSelectElement ? '' : el.placeholder.trim()), 'placeholder'],
  ]

  for (const [read, from] of candidates) {
    const label = read()

    if (label !== '') return { label, from }
  }

  return { label: '', from: 'none' }
}

// What a screen reader adds after the name: aria-describedby, and aria-errormessage while the field is invalid.
export const descriptionOf = (el: Element) => {
  const described = textOfIds(el.getAttribute('aria-describedby') ?? '')
  const invalid = el.getAttribute('aria-invalid') === 'true'
  const error = invalid ? textOfIds(el.getAttribute('aria-errormessage') ?? '') : ''

  return `${described} ${error}`.trim()
}

export const boxOfElement = (el: Element): Box => {
  const rect = el.getBoundingClientRect()

  return { x: Math.round(rect.left + scrollX), y: Math.round(rect.top + scrollY), w: Math.round(rect.width), h: Math.round(rect.height) }
}

const isShown = (el: Element) => {
  const rect = el.getBoundingClientRect()

  return rect.width > 2 && rect.height > 2 && el.checkVisibility({ opacityProperty: true, visibilityProperty: true })
}

const typeOf = (el: Control) => (el instanceof HTMLInputElement ? el.type : el.localName)

const sourcesOf = (el: Control, label: string) => {
  const placeholder = el instanceof HTMLSelectElement ? '' : el.placeholder

  return [label, el.name, el.id, placeholder]
}

const fieldOf = (el: Control, form: number): Field => {
  const { label, from } = nameOf(el)
  const style = getComputedStyle(el)

  return {
    key: keyOf(el),
    form,
    sel: selectorOf(el),
    tag: el.localName,
    type: typeOf(el),
    inputmode: el.getAttribute('inputmode') ?? '',
    autocomplete: el.getAttribute('autocomplete') ?? '',
    label,
    nameFrom: from,
    kind: kindFromSources(sourcesOf(el, from === 'placeholder' ? '' : label)),
    fontSize: Number.parseFloat(style.fontSize),
    maxLength: el instanceof HTMLSelectElement ? -1 : el.maxLength,
    shown: isShown(el),
    box: boxOfElement(el),
  }
}

// Fields outside any <form> are grouped by the nearest element that holds them all and a button.
const holdsAll = (root: Element, controls: Control[]) => controls.every((el) => root.contains(el))

const holdsButton = (root: Element) => root.querySelector('button, [role="button"], input[type="submit"]') !== null

// The first ancestor of the first control, up to the body, for which the test holds.
const climb = (start: Element, test: (root: Element) => boolean) => {
  let root = start

  while (root !== document.body && !test(root) && root.parentElement !== null) root = root.parentElement


  return root
}

const groupRoot = (controls: Control[]) => {
  const start = controls[0]?.parentElement ?? document.body

  return climb(climb(start, (root) => holdsAll(root, controls)), holdsButton)
}

const submitOf = (root: Element) => {
  const native = root.querySelector(SUBMIT_SELECTOR)

  if (native !== null) return keyOf(native)


  const buttons = [...root.querySelectorAll('button, [role="button"], a.button, a.btn')].filter(isShown)
  const last = buttons.at(-1)

  return last === undefined ? null : keyOf(last)
}

const formOf = (root: Element, controls: Control[]): { form: Form; fields: Field[] } => {
  const key = keyOf(root)
  const fields = controls.map((el) => fieldOf(el, key))
  const hasFamilyName = fields.some((field) => field.kind === 'family-name')
  const resolved = fields.map((field) => ({ ...field, kind: resolvePerson(field.kind, hasFamilyName) }))

  const realSubmit = root.querySelector(SUBMIT_SELECTOR) !== null

  return { form: { key, sel: selectorOf(root), native: root instanceof HTMLFormElement, submit: submitOf(root), realSubmit, fields: resolved.map((field) => field.key) }, fields: resolved }
}

const controlsIn = (scope: Element) => [...scope.querySelectorAll(FIELD_SELECTOR)].filter(isControl).filter(isFillable)

export const collect = (scope: string): { forms: Form[]; fields: Field[] } => {
  const root = document.querySelector(scope)

  if (root === null) return { forms: [], fields: [] }


  const controls = controlsIn(root)
  const byForm = new Map<HTMLFormElement, Control[]>()
  const loose: Control[] = []

  for (const el of controls) {
    if (el.form === null) loose.push(el)

    if (el.form !== null) byForm.set(el.form, [...(byForm.get(el.form) ?? []), el])
  }

  const groups = [...byForm.entries()].map(([form, list]) => formOf(form, list))
  const all = loose.length === 0 ? groups : [...groups, formOf(groupRoot(loose), loose)]

  return { forms: all.map((group) => group.form), fields: all.flatMap((group) => group.fields) }
}

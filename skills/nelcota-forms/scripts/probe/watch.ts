// What the page did after a submit: submit events, native validation, field values and the text that appeared.

import { descriptionOf } from './fields.ts'
import { elementOf, keyOf } from './registry.ts'
import type { FieldState, NewText, Watched } from './types.ts'

const OVERLAY_PREFIX = 'nelcota-forms-'
// Error text further than this from every field is a message for the whole form, not for one field.
const NEAR = 160
// A page with more elements than this is scanned only this far: the audit must stay fast.
const TEXT_LIMIT = 8000
const CONTROL_SELECTOR = 'input:not([type="hidden"]), select, textarea'

const watched: Watched = { submits: 0, navigations: 0, invalids: [] }
const textsBefore = new WeakMap<Element, string>()

const onSubmit = (event: Event) => {
  watched.submits += 1

  // The page's own handlers ran first (this listener is the last in the bubble path). A submit nobody stopped would
  // leave the page: it is counted, then stopped, so the audit stays on the page and nothing reaches a server.
  if (event.defaultPrevented) return

  watched.navigations += 1
  event.preventDefault()
}

const onInvalid = (event: Event) => {
  const target = event.target

  if (target instanceof Element) watched.invalids.push(target.getAttribute('name') ?? target.id)
}

export const watch = () => {
  watched.submits = 0
  watched.navigations = 0
  watched.invalids = []

  if (Reflect.get(globalThis, '__formsWatching') === true) return

  Reflect.set(globalThis, '__formsWatching', true)
  globalThis.addEventListener('submit', onSubmit)
  document.addEventListener('invalid', onInvalid, true)
}

export const seen = (): Watched => ({ ...watched, invalids: [...watched.invalids] })

const ownText = (el: Element) =>
  [...el.childNodes]
    .filter((node) => node.nodeType === Node.TEXT_NODE)
    .map((node) => node.textContent ?? '')
    .join(' ')
    .replaceAll(/\s+/g, ' ')
    .trim()

const isVisibleText = (el: Element) => {
  if (el.closest(`[id^="${OVERLAY_PREFIX}"]`) !== null) return false

  if (el.localName === 'script' || el.localName === 'style' || el.localName === 'option') return false


  const rect = el.getBoundingClientRect()

  return rect.width > 0 && rect.height > 0 && el.checkVisibility({ opacityProperty: true, visibilityProperty: true })
}

const textElements = () => [...document.body.querySelectorAll('*')].slice(0, TEXT_LIMIT).filter((el) => ownText(el) !== '' && isVisibleText(el))

export const markTexts = () => {
  for (const el of textElements()) textsBefore.set(el, ownText(el))
}

const gap = (a: DOMRect, b: DOMRect) => {
  const dx = Math.max(a.left - b.right, b.left - a.right, 0)
  const dy = Math.max(a.top - b.bottom, b.top - a.bottom, 0)

  return Math.hypot(dx, dy)
}

const nearestControl = (el: Element) => {
  const rect = el.getBoundingClientRect()
  let best: { control: Element; distance: number } | null = null

  // Every control competes, checkboxes and radios too: a message next to the terms checkbox belongs to it, not to
  // the password field above, even though the audit does not judge checkboxes.
  for (const control of document.querySelectorAll(CONTROL_SELECTOR)) {
    const distance = gap(rect, control.getBoundingClientRect())

    if (distance <= NEAR && (best === null || distance < best.distance)) best = { control, distance }
  }

  return best?.control ?? null
}

const ancestorsOf = (el: Element) => {
  const list: Element[] = []

  for (let node = el.parentElement; node !== null && node !== document.body; node = node.parentElement) list.push(node)


  return list
}

// A control that names the text as its description, or the control of the label that holds it.
const declaredOwner = (el: Element) => {
  const ids = [el, ...ancestorsOf(el)].map((node) => node.id).filter((id) => id !== '')

  for (const control of document.querySelectorAll(CONTROL_SELECTOR)) {
    const refs = `${control.getAttribute('aria-describedby') ?? ''} ${control.getAttribute('aria-errormessage') ?? ''}`.split(/\s+/)

    if (ids.some((id) => refs.includes(id))) return control
  }

  return el.closest('label')?.control ?? null
}

// The field a text belongs to: declared first, then the nearest control. A text that belongs to a control the audit
// does not judge (a checkbox) belongs to no field.
const ownerField = (el: Element, fields: number[]) => {
  const owner = declaredOwner(el) ?? nearestControl(el)

  if (owner === null) return null


  const key = keyOf(owner)

  return fields.includes(key) ? key : null
}

// Visible text that was not there, or read differently, when markTexts() ran.
export const newTexts = (fields: number[]): NewText[] =>
  textElements()
    .filter((el) => textsBefore.get(el) !== ownText(el))
    .map((el) => ({ key: keyOf(el), text: ownText(el), field: ownerField(el, fields) }))

const valueOf = (el: Element) => (el instanceof HTMLInputElement || el instanceof HTMLSelectElement || el instanceof HTMLTextAreaElement ? el.value : '')

const messageOf = (el: Element) => (el instanceof HTMLInputElement || el instanceof HTMLSelectElement || el instanceof HTMLTextAreaElement ? el.validationMessage : '')

export const states = (fields: number[]): FieldState[] =>
  fields.flatMap((key) => {
    const el = elementOf(key)

    if (el === null) return []


    return [{ key, value: valueOf(el), invalid: el.getAttribute('aria-invalid') === 'true', description: descriptionOf(el), message: messageOf(el) }]
  })

// The focused element, through open shadow roots, as a key; null when focus is on the page itself.
export const activeKey = () => {
  let active = document.activeElement

  while (active !== null && active.shadowRoot !== null && active.shadowRoot.activeElement !== null) active = active.shadowRoot.activeElement

  if (active === null || active === document.body) return null


  return keyOf(active)
}

// Focus sits on one of these texts or on an element that holds one: a focused error summary holds its messages.
export const focusOnTexts = (keys: number[]) => {
  const active = document.activeElement

  if (active === null || active === document.body) return false


  return keys.some((key) => {
    const el = elementOf(key)

    return el !== null && (el === active || active.contains(el))
  })
}

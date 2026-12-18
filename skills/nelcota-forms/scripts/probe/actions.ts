// Small moves the CLI asks for before it presses real keys or clicks: focus a field, empty it, find where to click.

import { elementOf } from './registry.ts'

type Editable = HTMLInputElement | HTMLTextAreaElement

const isEditable = (el: Element | null): el is Editable => el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement

export const focusKey = (key: number) => {
  const el = elementOf(key)

  if (!(el instanceof HTMLElement)) return false

  el.scrollIntoView({ block: 'center', inline: 'nearest' })
  el.focus()

  return document.activeElement === el
}

// Selects the whole value, so the next typed or pasted text replaces it the way a person's Ctrl+A would.
export const selectKey = (key: number) => {
  const el = elementOf(key)

  if (!isEditable(el)) return false

  focusKey(key)
  el.select()

  return true
}

// The center of the element in the viewport, scrolled into view first: where a real click lands.
export const pointOf = (key: number) => {
  const el = elementOf(key)

  if (el === null) return null

  el.scrollIntoView({ block: 'center', inline: 'nearest' })

  const rect = el.getBoundingClientRect()

  return { x: Math.round(rect.left + rect.width / 2), y: Math.round(rect.top + rect.height / 2) }
}

// Dates, numbers and times take a value in their own format, with nothing to type: it is set and announced.
export const setValue = (key: number, value: string) => {
  const el = elementOf(key)

  if (!(el instanceof HTMLInputElement)) return false

  el.value = value
  el.dispatchEvent(new Event('input', { bubbles: true }))
  el.dispatchEvent(new Event('change', { bubbles: true }))

  return el.value === value
}

// What autofill and the sample values cannot fill: a required checkbox (terms) and a select left on its empty option.
export const fillRest = (formKey: number) => {
  const root = elementOf(formKey)

  if (root === null) return 0


  let changed = 0

  for (const box of root.querySelectorAll('input[type="checkbox"][required]:not(:checked)')) {
    if (box instanceof HTMLInputElement) box.click()

    changed += 1
  }

  for (const select of root.querySelectorAll('select')) {
    const option = [...select.options].find((entry) => entry.value !== '' && !entry.disabled)

    if (select.value !== '' || option === undefined) continue

    select.value = option.value
    select.dispatchEvent(new Event('change', { bubbles: true }))
    changed += 1
  }

  return changed
}

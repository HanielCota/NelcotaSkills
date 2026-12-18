// Shapes the probe returns to the CLI. Types only: this file is never injected into the page.

import type { Kind } from './kinds.ts'

export type Box = { x: number; y: number; w: number; h: number }

// Where the field's accessible name comes from: a placeholder vanishes as soon as the person types.
export type NameSource = 'label' | 'aria' | 'title' | 'placeholder' | 'none'

export type Field = {
  key: number
  form: number
  sel: string
  tag: string
  type: string
  inputmode: string
  autocomplete: string
  label: string
  nameFrom: NameSource
  kind: Kind | null
  fontSize: number
  maxLength: number
  // Sits in the viewport's layout: drawn, not hidden. Hidden fields (honeypots, steps not shown) are left alone.
  shown: boolean
  // The page's language where the field sits (its closest lang attribute): masks and samples differ by country.
  lang: string
  box: Box
}

export type Form = {
  key: number
  sel: string
  // A real <form>: Enter submits it and the browser validates it. A group of fields without one is neither.
  native: boolean
  // What a person clicks to send it, and whether that is a real submit button (Enter submits through it).
  submit: number | null
  realSubmit: boolean
  fields: number[]
}

export type FieldState = { key: number; value: string; invalid: boolean; description: string; message: string }

// Text that appeared after an action, the field it belongs to, if any, and whether that field names it (its label,
// aria-describedby or aria-errormessage), so a screen reader reads it there.
export type NewText = { key: number; text: string; field: number | null; linked: boolean }

export type Watched = { submits: number; navigations: number; invalids: string[] }

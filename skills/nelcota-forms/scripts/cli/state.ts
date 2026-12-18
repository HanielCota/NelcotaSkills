// Typed reads of what the probe returns: what comes back from the page is checked, never cast.

import { isRecord } from '../kit/result.ts'
import type { Field, FieldState, Form, NewText, Watched } from '../probe/types.ts'
import type { Page } from './page.ts'

const isNumberList = (value: unknown): value is number[] => Array.isArray(value) && value.every((entry) => typeof entry === 'number')

const isField = (value: unknown): value is Field => isRecord(value) && typeof value['key'] === 'number' && typeof value['sel'] === 'string' && typeof value['type'] === 'string' && isRecord(value['box'])

const isForm = (value: unknown): value is Form => isRecord(value) && typeof value['key'] === 'number' && typeof value['native'] === 'boolean' && isNumberList(value['fields'])

const isState = (value: unknown): value is FieldState => isRecord(value) && typeof value['key'] === 'number' && typeof value['value'] === 'string' && typeof value['description'] === 'string'

const isNewText = (value: unknown): value is NewText => isRecord(value) && typeof value['key'] === 'number' && typeof value['text'] === 'string' && typeof value['linked'] === 'boolean'

const isWatched = (value: unknown): value is Watched => isRecord(value) && typeof value['submits'] === 'number' && typeof value['navigations'] === 'number' && Array.isArray(value['invalids'])

const call = (name: string, ...args: unknown[]) => `globalThis.__forms.${name}(${args.map((arg) => JSON.stringify(arg)).join(', ')})`

export type Collected = { forms: Form[]; fields: Field[] }

export const readCollected = async (page: Page, scope: string): Promise<Collected> => {
  const value = await page.evaluate(call('collect', scope))

  if (!isRecord(value)) return { forms: [], fields: [] }


  const forms = Array.isArray(value['forms']) ? value['forms'].filter(isForm) : []
  const fields = Array.isArray(value['fields']) ? value['fields'].filter(isField) : []

  return { forms, fields }
}

export const readStates = async (page: Page, keys: number[]): Promise<FieldState[]> => {
  const value = await page.evaluate(call('states', keys))

  return Array.isArray(value) ? value.filter(isState) : []
}

export const readNewTexts = async (page: Page, formKey: number, keys: number[]): Promise<NewText[]> => {
  const value = await page.evaluate(call('newTexts', formKey, keys))

  return Array.isArray(value) ? value.filter(isNewText) : []
}

export const readSeen = async (page: Page): Promise<Watched> => {
  const value = await page.evaluate(call('seen'))

  return isWatched(value) ? value : { submits: 0, navigations: 0, invalids: [] }
}

export const readActive = async (page: Page): Promise<number | null> => {
  const value = await page.evaluate(call('activeKey'))

  return typeof value === 'number' ? value : null
}

const isPoint = (value: unknown): value is { x: number; y: number } => isRecord(value) && typeof value['x'] === 'number' && typeof value['y'] === 'number'

// Where a click on this element lands, in the viewport, after it is scrolled into view.
export const readPoint = async (page: Page, key: number) => {
  const value = await page.evaluate(call('pointOf', key))

  return isPoint(value) ? value : null
}

export const probeCall = (page: Page, name: string, ...args: unknown[]) => page.evaluate(call(name, ...args))

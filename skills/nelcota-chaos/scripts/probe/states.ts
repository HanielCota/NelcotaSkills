// Screens without data. The baseline remembers each repeated collection (rows, cards, list items) and the text
// around it; when the API answers an empty list or fails, the same place must show something new: an empty state,
// an error, a retry. A section that only loses its rows, or a page with no text at all, fails.

import { elementBox } from './geometry.ts'
import type { Finding } from './group.ts'
import { describe, signature } from './selector.ts'
import type { Collection, Snapshot } from './types.ts'
import { containsComposed, type PageModel } from './walk.ts'

const MAX_COLLECTIONS = 8
const MAX_TEXTS = 3000
const MAX_TEXT_LENGTH = 200
const MIN_REPEAT = 2
const SECTION = 'section, article, main, aside, dialog, [role="region"], [role="main"], [class*="card"], [class*="panel"]'
const LOADING_TEXT = /^(?:loading|carregando|cargando|chargement|aguarde|please wait|wird geladen)\b|(?:\.\.\.|…)$/i

export const isLoadingText = (text: string) => text.length <= 40 && LOADING_TEXT.test(text)

const textsIn = (model: PageModel, scope: Element, skip: Element | null) =>
  model.texts.filter((node) => containsComposed(scope, node) && (skip === null || !containsComposed(skip, node))).map((node) => node.data.trim())

const uniqueTexts = (texts: readonly string[]) => [...new Set(texts.filter((text) => text.length <= MAX_TEXT_LENGTH))].slice(0, MAX_TEXTS)

// The children sharing the most common component signature: the rows of a table, the cards of a grid.
export const repeatedCount = (container: Element) => {
  const counts = new Map<string, number>()

  for (const child of container.children) counts.set(signature(child), (counts.get(signature(child)) ?? 0) + 1)

  return Math.max(0, ...counts.values())
}

// One of the repeated items of its parent (a card in a grid, a row in a table): its own children are its fields.
const isItem = (el: Element) => {
  const parent = el.parentElement
  const own = signature(el)

  return parent !== null && [...parent.children].filter((sibling) => signature(sibling) === own).length >= MIN_REPEAT
}

const NOT_LISTS = 'nav, header, footer, [role="navigation"], [role="menubar"], [role="tablist"]'

export const isCollection = (el: Element, model: PageModel) => {
  if (!model.visible.has(el) || el.closest(NOT_LISTS) !== null || el.matches('thead, tfoot, tr') || isItem(el)) return false


  const repeated = repeatedCount(el)

  return repeated >= MIN_REPEAT && repeated / el.children.length >= 0.6 && el.textContent.trim() !== ''
}

// The nearest section around a collection, or its grandparent: where an empty state would appear.
const isDocumentLevel = (el: Element | null) => el === null || el === document.body || el === document.documentElement

const sectionOf = (el: Element) => {
  const parent = el.parentElement
  const section = parent?.closest(SECTION) ?? parent?.parentElement ?? null

  if (section === null || isDocumentLevel(section)) return parent ?? el


  return section
}

export const outermost = (elements: readonly Element[]) => elements.filter((el) => !elements.some((other) => other !== el && other.contains(el)))

export const takeSnapshot = (model: PageModel): Snapshot => {
  // Nested ones count too: a grid of cards holds the data lists that go empty.
  const found = model.elements.filter((el) => isCollection(el, model))
  const largest = found.sort((a, b) => repeatedCount(b) - repeatedCount(a)).slice(0, MAX_COLLECTIONS)
  const collections: Collection[] = largest.map((el) => {
    const section = sectionOf(el)

    return { sel: describe(el), section: describe(section), texts: uniqueTexts(textsIn(model, section, el)) }
  })

  return { texts: uniqueTexts(model.texts.map((node) => node.data.trim())), collections }
}

const query = (selector: string) => {
  if (selector.includes('>>')) return null


  try {
    return document.querySelector(selector)
  } catch {
    return null
  }
}

// Text that was not there before and is not a loading message: the feedback the screen gives.
export const newTexts = (texts: readonly string[], known: ReadonlySet<string>) => texts.filter((text) => !known.has(text) && !isLoadingText(text))

const emptyFinding = (collection: Collection, model: PageModel): Finding | null => {
  const container = query(collection.sel)
  const section = query(collection.section)

  if (section === null || (container !== null && repeatedCount(container) >= 1)) return null


  const added = newTexts(textsIn(model, section, null), new Set(collection.texts))

  if (added.length > 0) return null


  const el = container ?? section

  return { kind: 'blank-empty-state', sev: 'major', el, box: elementBox(section), cause: { kind: 'no-empty-state', el } }
}

export const findBlankEmptyStates = (model: PageModel, baseline: Snapshot) => baseline.collections.flatMap((collection) => emptyFinding(collection, model) ?? [])

// No visible text in the page, or in its main region: a white screen, whatever the cause.
export const findWhiteScreen = (model: PageModel): Finding[] => {
  const main = document.querySelector('main, [role="main"]')
  const scope = main !== null && model.visible.has(main) ? main : document.body
  const hasText = model.texts.some((node) => containsComposed(scope, node) && elementBox(node.parentElement ?? scope).r > 0)

  if (hasText) return []


  return [{ kind: 'white-screen', sev: 'critical', el: scope, box: elementBox(scope), cause: { kind: 'blank-screen', el: scope } }]
}

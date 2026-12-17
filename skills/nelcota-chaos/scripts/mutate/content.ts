// Content chaos in the live DOM: hostile strings in data positions and pseudo-localized labels. Each change is
// remembered and undone by undoAll(), which puts the page back: the CLI runs the next scenario on it, no reload.

import { readPage, visibleMatching, type PageModel } from '../probe/walk.ts'
import { classifyText, hostileFor, pseudoExpand } from './hostile.ts'
import { createRandom, seedFor } from './random.ts'
import { remember } from './undo.ts'

const NAME_POSITION = 'td, dd, li, [class*="name"], [class*="user"], [class*="author"], [class*="member"], [class*="customer"], [class*="client"], [class*="owner"], [class*="person"], [class*="contact"], [class*="profile"]'
const NOT_CONTENT = 'input, textarea, select, option, code, pre, kbd, samp, [contenteditable="true"]'
const MAX_LABEL = 80

const editableTextsOf = (model: PageModel) => model.texts.filter((node) => node.parentElement?.closest(NOT_CONTENT) === null)

const editableTexts = (ignore: readonly string[]) => editableTextsOf(readPage(ignore))

const replaceText = (node: Text, value: string) => {
  const original = node.data

  node.data = value
  remember(() => {
    node.data = original
  })
}

// E-mails, money, numbers, URLs, tokens and names become their worst realistic case.
export const mutateStrings = (seed: number, ignore: readonly string[]) => {
  const random = createRandom(seedFor(seed, 'strings'))
  let changed = 0

  for (const node of editableTexts(ignore)) {
    const kind = classifyText(node.data, node.parentElement?.closest(NAME_POSITION) !== null)

    if (kind === null) continue

    replaceText(node, hostileFor(kind, node.data, random))
    changed += 1
  }

  return changed
}

const isLabel = (text: string) => {
  const value = text.trim()

  return value.length <= MAX_LABEL && /\p{L}/u.test(value) && classifyText(value, false) === null
}

const expandAttribute = (el: Element, name: string, random: () => number) => {
  const original = el.getAttribute(name)

  if (original === null || !isLabel(original)) return 0


  el.setAttribute(name, pseudoExpand(original, random))
  remember(() => el.setAttribute(name, original))

  return 1
}

// Labels, tabs, buttons, menus and headings grow about 40%, as a translation from English would.
export const mutateI18n = (seed: number, ignore: readonly string[]) => {
  const random = createRandom(seedFor(seed, 'i18n'))
  const model = readPage(ignore)
  let changed = 0

  for (const node of editableTextsOf(model)) {
    if (!isLabel(node.data)) continue

    replaceText(node, pseudoExpand(node.data, random))
    changed += 1
  }

  for (const el of visibleMatching(model, 'input[type="submit"], input[type="button"]')) changed += expandAttribute(el, 'value', random)

  for (const el of visibleMatching(model, '[placeholder]')) changed += expandAttribute(el, 'placeholder', random)


  return changed
}

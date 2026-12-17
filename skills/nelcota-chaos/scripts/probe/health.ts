// Runtime health you can see: failures with no message, loading that never ends, raw null/undefined/NaN on screen
// and images that broke with no fallback.

import { elementBox } from './geometry.ts'
import type { Finding } from './group.ts'
import { isLoadingText, newTexts, outermost } from './states.ts'
import type { Snapshot } from './types.ts'
import { containsComposed, textOf, visibleMatching, type PageModel } from './walk.ts'

const ANNOUNCED = '[role="alert"], [role="alertdialog"], [role="status"], [aria-live]:not([aria-live="off"]), dialog[open]'
const LOADING = '[aria-busy="true"], [role="progressbar"]'
const LOADING_CLASS = /(?:^|[\s_-])(?:skeleton|spinner|loader|loading|shimmer)(?:$|[\s_-])/i
const RAW_VALUE = /(?:^|[^\p{L}\p{N}_])(?:undefined|null|NaN|\[object Object\]|Invalid Date)(?:$|[^\p{L}\p{N}_])/u

const isAnnounced = (model: PageModel) => visibleMatching(model, ANNOUNCED).some((el) => textOf(el) !== '')

const mainOf = (model: PageModel) => {
  const main = document.querySelector('main, [role="main"]')

  return main !== null && model.visible.has(main) ? main : document.body
}

// The data failed: the screen must say so, with an alert, a live region, a dialog or any new text.
export const findSilentError = (model: PageModel, baseline: Snapshot): Finding[] => {
  if (isAnnounced(model)) return []


  const known = new Set(baseline.texts)
  const loaders = findLoaders(model).map((finding) => finding.el)
  const texts = model.texts.filter((node) => !loaders.some((loader) => containsComposed(loader, node))).map((node) => node.data.trim())

  if (newTexts(texts, known).length > 0) return []


  const el = mainOf(model)

  return [{ kind: 'silent-error', sev: 'major', el, box: elementBox(el), cause: { kind: 'no-error-state', el } }]
}

const isLoader = (el: Element) => el.matches(LOADING) || LOADING_CLASS.test(el.getAttribute('class') ?? '') || (el.children.length === 0 && isLoadingText(textOf(el)))


const findLoaders = (model: PageModel): Finding[] =>
  outermost(model.visibleList.filter(isLoader)).map((el) => ({ kind: 'stuck-loading', sev: 'major', el, box: elementBox(el), cause: { kind: 'endless-loading', el } }))

// Still loading long after every request settled or failed.
export const findStuckLoading = (model: PageModel): Finding[] => findLoaders(model)

export const findRawValues = (model: PageModel): Finding[] =>
  model.texts.flatMap((node) => {
    const el = node.parentElement

    if (el === null || !RAW_VALUE.test(node.data)) return []


    return [{ kind: 'bad-text' as const, sev: 'major' as const, el, box: elementBox(el), cause: { kind: 'raw-value' as const, el, is: node.data.trim().slice(0, 40) } }]
  })

const SVG_SOURCE = /^data:image\/svg\+xml|\.svg(?:[?#]|$)/i

const hasSource = (img: HTMLImageElement) => (img.getAttribute('src') ?? '') + (img.getAttribute('srcset') ?? '') !== ''

const imageUrl = (img: HTMLImageElement) => (img.currentSrc === '' ? (img.getAttribute('src') ?? '') : img.currentSrc)

const hasNoPixels = (el: Element): el is HTMLImageElement => el instanceof HTMLImageElement && el.complete && el.naturalWidth === 0 && hasSource(el)

// A loaded SVG with no width, height or viewBox has no natural size either: only decode() tells it from a failure.
const isBroken = async (img: HTMLImageElement) => {
  if (!SVG_SOURCE.test(imageUrl(img))) return true


  return img.decode().then(
    () => false,
    () => true,
  )
}

export const findBrokenImages = async (model: PageModel): Promise<Finding[]> => {
  const candidates = model.visibleList.filter(hasNoPixels)
  const verdicts = await Promise.all(candidates.map(isBroken))

  return candidates.filter((_, index) => verdicts[index] === true).map((el) => ({ kind: 'broken-image', sev: 'major', el, box: elementBox(el), cause: { kind: 'no-image-fallback', el } }))
}

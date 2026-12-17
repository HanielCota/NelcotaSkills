// Text contrast against the background people actually see: semi-transparent layers are composited from the
// first opaque ancestor up, text alpha and every ancestor's opacity count. Text over an image or a gradient has
// no single background, so it is flagged for review instead of passed or failed.

import { alphaOf, BLACK, blend, contrastRatio, parseRgb, requiredRatio, toHex, WHITE, type Rgba } from './color.ts'
import { elementBox } from './geometry.ts'
import type { Finding } from './group.ts'
import { composedParent, styleOf, type PageModel } from './walk.ts'

const MAX_DEPTH = 40

const canvasContext: { value: CanvasRenderingContext2D | null } = { value: null }

const context = () => {
  canvasContext.value ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true })

  return canvasContext.value
}

// Chrome returns oklch(), lab() and color() as written: let a 1×1 canvas convert them to sRGB.
const toRgba = (text: string): Rgba | null => {
  const parsed = parseRgb(text)
  const ctx = parsed === null ? context() : null

  if (parsed !== null || ctx === null) return parsed


  ctx.clearRect(0, 0, 1, 1)
  ctx.fillStyle = '#000'
  ctx.fillStyle = text
  ctx.fillRect(0, 0, 1, 1)

  const [r = 0, g = 0, b = 0] = ctx.getImageData(0, 0, 1, 1).data

  return { r, g, b, a: alphaOf(text) }
}

type Backdrop = { color: Rgba; review: boolean }

// "dark" alone paints a dark canvas; "light dark" follows the user's preference.
const isDarkCanvas = () => {
  const schemes = getComputedStyle(document.documentElement).colorScheme.split(' ')

  if (!schemes.includes('dark')) return false

  if (!schemes.includes('light')) return true


  return matchMedia('(prefers-color-scheme: dark)').matches
}

const canvasColor = () => (isDarkCanvas() ? { ...BLACK } : { ...WHITE })

const backdropOf = (el: Element, model: PageModel): Backdrop => {
  const layers: Rgba[] = []
  let current: Element | null = el

  for (let depth = 0; current !== null && depth < MAX_DEPTH; depth += 1) {
    const style = styleOf(model, current)
    const color = toRgba(style.backgroundColor)

    if (style.backgroundImage !== 'none') return { color: canvasColor(), review: true }

    if (color !== null && color.a > 0) layers.push(color)

    if (color !== null && color.a >= 1) break

    current = composedParent(current)
  }

  return { color: layers.reduceRight((under, layer) => blend(layer, under), canvasColor()), review: false }
}

const opacityOf = (el: Element, model: PageModel) => {
  let opacity = 1
  let current: Element | null = el

  for (let depth = 0; current !== null && depth < MAX_DEPTH; depth += 1) {
    opacity *= Number(styleOf(model, current).opacity)
    current = composedParent(current)
  }

  return opacity
}

const isExempt = (el: Element, style: CSSStyleDeclaration) =>
  el.matches(':disabled') || el.closest('[aria-disabled="true"], [aria-hidden="true"], [inert]') !== null || style.textShadow !== 'none'

const contrastFinding = (el: Element, model: PageModel): Finding | null => {
  const style = styleOf(model, el)
  const text = toRgba(style.color)

  if (text === null || isExempt(el, style)) return null


  const backdrop = backdropOf(el, model)

  if (backdrop.review) return { kind: 'low-contrast', sev: 'warning', el, box: elementBox(el), cause: { kind: 'contrast-review', el, prop: 'background-image', is: 'image or gradient' } }


  const seen = blend({ ...text, a: text.a * opacityOf(el, model) }, backdrop.color)
  const ratio = contrastRatio(seen, backdrop.color)
  const required = requiredRatio(Number.parseFloat(style.fontSize), Number(style.fontWeight))

  if (ratio >= required) return null


  return { kind: 'low-contrast', sev: 'major', el, box: elementBox(el), cause: { kind: 'low-contrast', el, prop: 'color', is: `${String(ratio)}:1 ${toHex(seen)} on ${toHex(backdrop.color)}, needs ${String(required)}:1` }, metric: ratio }
}

export const findLowContrast = (model: PageModel): Finding[] => {
  const parents = new Set(model.texts.map((node) => node.parentElement).filter((el) => el !== null))

  return [...parents].flatMap((el) => contrastFinding(el, model) ?? [])
}

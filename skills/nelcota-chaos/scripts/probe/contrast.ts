// Text contrast against the background people actually see: semi-transparent layers are composited from the
// first opaque ancestor up, text alpha and every ancestor's opacity count. Text over an image or a gradient has
// no single background, so it is flagged for review instead of passed or failed.

import { alphaOf, BLACK, blend, contrastRatio, parseRgb, requiredRatio, toHex, WHITE, type Rgba } from './color.ts'
import { elementBox } from './geometry.ts'
import type { Finding } from './group.ts'
import { climbWithin, type Climbed, type ClimbStep } from './memo.ts'
import { composedParent, isVisuallyHidden, styleOf, type PageModel } from './walk.ts'

const MAX_DEPTH = 40
// Pages use a few dozen colours: each string is converted once, up to this many.
const MAX_COLORS = 2000

const colorCache = new Map<string, Rgba | null>()

const canvasContext: { value: CanvasRenderingContext2D | null } = { value: null }

const context = () => {
  canvasContext.value ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true })

  return canvasContext.value
}

// Chrome returns oklch(), lab() and color() as written: let a 1×1 canvas convert them to sRGB.
const convertColor = (text: string): Rgba | null => {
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

const toRgba = (text: string): Rgba | null => {
  const known = colorCache.get(text)

  if (known !== undefined) return known


  const color = convertColor(text)

  if (colorCache.size < MAX_COLORS) colorCache.set(text, color)


  return color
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

// Climbs shared by every text of one measurement: siblings reuse their parents' backdrop and opacity.
type Climbs = { model: PageModel; canvas: Rgba; backdrops: Map<Element, Climbed<Backdrop>>; opacities: Map<Element, Climbed<number>> }

// Layers are composited from the first opaque one up; an image or gradient anywhere below it means review.
const backdropStep = (climbs: Climbs) => (el: Element): ClimbStep<Backdrop> => {
  const style = styleOf(climbs.model, el)
  const color = toRgba(style.backgroundColor)

  if (style.backgroundImage !== 'none') return { done: { color: climbs.canvas, review: true } }

  if (color === null || color.a <= 0) return { through: (above) => above }

  if (color.a >= 1) return { done: { color: blend(color, climbs.canvas), review: false } }


  return { through: (above) => (above.review ? above : { color: blend(color, above.color), review: false }) }
}

const backdropOf = (el: Element, climbs: Climbs): Backdrop =>
  climbWithin(el, climbs.backdrops, { parentOf: composedParent, step: backdropStep(climbs), root: { color: climbs.canvas, review: false }, limit: MAX_DEPTH }).value

const opacityStep = (climbs: Climbs) => (el: Element): ClimbStep<number> => {
  const opacity = Number(styleOf(climbs.model, el).opacity)

  return { through: (above) => opacity * above }
}

const opacityOf = (el: Element, climbs: Climbs) => climbWithin(el, climbs.opacities, { parentOf: composedParent, step: opacityStep(climbs), root: 1, limit: MAX_DEPTH }).value

const isExempt = (model: PageModel, el: Element, style: CSSStyleDeclaration) =>
  el.closest(':disabled, [aria-disabled="true"], [aria-hidden="true"], [inert]') !== null || style.textShadow !== 'none' || isVisuallyHidden(model, el)

const contrastFinding = (el: Element, climbs: Climbs): Finding | null => {
  const style = styleOf(climbs.model, el)
  const text = toRgba(style.color)

  if (text === null || isExempt(climbs.model, el, style)) return null


  const backdrop = backdropOf(el, climbs)

  if (backdrop.review) return { kind: 'low-contrast', sev: 'warning', el, box: elementBox(el), cause: { kind: 'contrast-review', el, prop: 'background-image', is: 'image or gradient' } }


  const seen = blend({ ...text, a: text.a * opacityOf(el, climbs) }, backdrop.color)
  const ratio = contrastRatio(seen, backdrop.color)
  const required = requiredRatio(Number.parseFloat(style.fontSize), Number(style.fontWeight))

  if (ratio >= required) return null


  return { kind: 'low-contrast', sev: 'major', el, box: elementBox(el), cause: { kind: 'low-contrast', el, prop: 'color', is: `${String(ratio)}:1 ${toHex(seen)} on ${toHex(backdrop.color)}, needs ${String(required)}:1` }, metric: ratio }
}

export const findLowContrast = (model: PageModel): Finding[] => {
  const parents = new Set(model.texts.map((node) => node.parentElement).filter((el) => el !== null))
  const climbs: Climbs = { model, canvas: canvasColor(), backdrops: new Map(), opacities: new Map() }

  return [...parents].flatMap((el) => contrastFinding(el, climbs) ?? [])
}

// WCAG 2.2 contrast: sRGB relative luminance, alpha compositing and the AA thresholds. Pure math: the canvas
// fallback for oklch(), lab() and color() lives in contrast.ts, which runs in the page.

export type Rgba = { r: number; g: number; b: number; a: number }

const RGB = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,/]\s*([\d.]+)(%?))?\s*\)$/

// Large text is 24px, or 18.66px (14pt) when bold.
const LARGE_TEXT = 24
const LARGE_BOLD_TEXT = 18.66
const BOLD = 700

export const AA_TEXT = 4.5
export const AA_LARGE_TEXT = 3

export const WHITE: Rgba = { r: 255, g: 255, b: 255, a: 1 }
export const BLACK: Rgba = { r: 0, g: 0, b: 0, a: 1 }

const alphaValue = (value: string | undefined, percent: string | undefined) => {
  if (value === undefined) return 1


  return percent === '%' ? Number(value) / 100 : Number(value)
}

export const parseRgb = (text: string): Rgba | null => {
  if (text === 'transparent') return { r: 0, g: 0, b: 0, a: 0 }


  const match = RGB.exec(text.trim())

  if (match === null) return null


  return { r: Number(match[1]), g: Number(match[2]), b: Number(match[3]), a: alphaValue(match[4], match[5]) }
}

// The alpha written in any color syntax: "oklch(0.7 0.1 200 / 0.5)" is half transparent.
export const alphaOf = (text: string) => {
  const match = /\/\s*([\d.]+)(%?)\s*\)$/.exec(text)

  return match === null ? 1 : alphaValue(match[1], match[2])
}

// Source over: a color with alpha painted on another color.
export const blend = (top: Rgba, bottom: Rgba): Rgba => {
  const a = top.a + bottom.a * (1 - top.a)

  if (a === 0) return { r: 0, g: 0, b: 0, a: 0 }


  const mix = (front: number, back: number) => (front * top.a + back * bottom.a * (1 - top.a)) / a

  return { r: mix(top.r, bottom.r), g: mix(top.g, bottom.g), b: mix(top.b, bottom.b), a }
}

const channel = (value: number) => {
  const c = value / 255

  return c <= 0.040_45 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

export const luminance = (color: Rgba) => 0.2126 * channel(color.r) + 0.7152 * channel(color.g) + 0.0722 * channel(color.b)

// Float noise in the luminance math can land a hair under an exact threshold (2.9999999999 for 3).
const RATIO_EPSILON = 1e-6

// Floored to two decimals, like the checkers people compare with: 4.499 fails 4.5.
export const floorRatio = (ratio: number) => Math.floor(ratio * 100 + RATIO_EPSILON) / 100

export const contrastRatio = (a: Rgba, b: Rgba) => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x)

  return floorRatio(((light ?? 0) + 0.05) / ((dark ?? 0) + 0.05))
}

export const requiredRatio = (fontSize: number, fontWeight: number) => {
  const isLarge = fontSize >= LARGE_TEXT || (fontSize >= LARGE_BOLD_TEXT && fontWeight >= BOLD)

  return isLarge ? AA_LARGE_TEXT : AA_TEXT
}

const hexPart = (value: number) => Math.round(value).toString(16).padStart(2, '0')

export const toHex = (color: Rgba) => `#${hexPart(color.r)}${hexPart(color.g)}${hexPart(color.b)}`

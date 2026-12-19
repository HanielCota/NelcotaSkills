// Text the page wrote (error messages, class names, ids) comes from whoever wrote the page, not from
// this script. It reaches the report short, on one line and quoted, so it can never pass for the
// report's own words or for instructions to the agent reading it.

const MAX_TEXT = 160
const MAX_NAME = 40

// Control and format characters (newlines, bidi overrides, zero-width marks) become one space.
const INVISIBLE = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}\s]+/gu

// Cut between characters as the eye sees them, so an emoji or an accent is never split in half.
const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' })

export const pageText = (text: string) => {

  const chars = Array.from(graphemes.segment(text.replace(INVISIBLE, ' ').trim()), (part) => part.segment)
  const line = chars.length > MAX_TEXT ? `${chars.slice(0, MAX_TEXT).join('')}…` : chars.join('')


  return JSON.stringify(line)
}

// A class, id or tag names an element: letters, digits, `.`, `_` and `-` are all it needs.
export const pageName = (name: string) => {

  const kept = name.replace(/[^\w.-]/g, '').slice(0, MAX_NAME)


  return kept === '' ? '?' : kept
}

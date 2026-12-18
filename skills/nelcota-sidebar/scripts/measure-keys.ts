// Parses shortcut chords like "ControlOrMeta+B", "Escape", "Tab", "Control+\\" into CDP key events.

import type { Cdp } from './kit/cdp.ts'

export type KeyEventSpec = {
  key: string
  code: string
  windowsVirtualKeyCode: number
  modifiers: number
  text?: string
}

type KeyDef = { key: string; code: string; vk: number }

const MODIFIERS: Record<string, number> = {
  alt: 1,
  control: 2,
  ctrl: 2,
  meta: 4,
  cmd: 4,
  command: 4,
  shift: 8,
}

const SPECIAL_KEYS: Record<string, KeyDef> = {
  tab: { key: 'Tab', code: 'Tab', vk: 9 },
  enter: { key: 'Enter', code: 'Enter', vk: 13 },
  escape: { key: 'Escape', code: 'Escape', vk: 27 },
  esc: { key: 'Escape', code: 'Escape', vk: 27 },
  space: { key: ' ', code: 'Space', vk: 32 },
  backspace: { key: 'Backspace', code: 'Backspace', vk: 8 },
  delete: { key: 'Delete', code: 'Delete', vk: 46 },
  home: { key: 'Home', code: 'Home', vk: 36 },
  end: { key: 'End', code: 'End', vk: 35 },
  arrowleft: { key: 'ArrowLeft', code: 'ArrowLeft', vk: 37 },
  arrowup: { key: 'ArrowUp', code: 'ArrowUp', vk: 38 },
  arrowright: { key: 'ArrowRight', code: 'ArrowRight', vk: 39 },
  arrowdown: { key: 'ArrowDown', code: 'ArrowDown', vk: 40 },
  backslash: { key: '\\', code: 'Backslash', vk: 220 },
  '\\': { key: '\\', code: 'Backslash', vk: 220 },
  slash: { key: '/', code: 'Slash', vk: 191 },
  '/': { key: '/', code: 'Slash', vk: 191 },
  bracketleft: { key: '[', code: 'BracketLeft', vk: 219 },
  '[': { key: '[', code: 'BracketLeft', vk: 219 },
  bracketright: { key: ']', code: 'BracketRight', vk: 221 },
  ']': { key: ']', code: 'BracketRight', vk: 221 },
  minus: { key: '-', code: 'Minus', vk: 189 },
  '-': { key: '-', code: 'Minus', vk: 189 },
  equal: { key: '=', code: 'Equal', vk: 187 },
  '=': { key: '=', code: 'Equal', vk: 187 },
  period: { key: '.', code: 'Period', vk: 190 },
  '.': { key: '.', code: 'Period', vk: 190 },
  comma: { key: ',', code: 'Comma', vk: 188 },
  ',': { key: ',', code: 'Comma', vk: 188 },
  backquote: { key: '`', code: 'Backquote', vk: 192 },
  '`': { key: '`', code: 'Backquote', vk: 192 },
}

const splitChord = (input: string) => {
  if (input === '+') return ['+']

  const parts = input.split('+')

  if (parts.at(-1) === '' && parts.at(-2) === '') return [...parts.slice(0, -2), '+']

  return parts.filter((part) => part !== '')
}

const modifierBit = (token: string, isMac: boolean) => {
  const lower = token.toLowerCase()

  if (lower === 'controlormeta') return isMac ? 4 : 2

  return MODIFIERS[lower] ?? 0
}

const isModifier = (token: string) => token.toLowerCase() === 'controlormeta' || Object.hasOwn(MODIFIERS, token.toLowerCase())

// A chord whose modifier is misspelled ("Ctl+B", "Mod+B") would press the bare key and report a
// broken shortcut: it stops the run instead.
export const findChordError = (chord: string): string | null => {
  const parts = splitChord(chord)

  if (parts.length === 0) return `--shortcut needs a key, e.g. ControlOrMeta+B`

  const unknown = parts.slice(0, -1).find((token) => !isModifier(token))

  if (unknown === undefined) return null

  return `--shortcut: unknown modifier "${unknown}" in ${chord} (use Control, Meta, Alt, Shift or ControlOrMeta)`
}

const resolveKey = (raw: string, hasShift: boolean): KeyDef => {
  const special = SPECIAL_KEYS[raw.toLowerCase()]

  if (special !== undefined) return special

  if (/^[a-zA-Z]$/.test(raw)) {
    const upper = raw.toUpperCase()
    const key = hasShift ? upper : raw.toLowerCase()

    return { key, code: `Key${upper}`, vk: upper.charCodeAt(0) }
  }

  if (/^\d$/.test(raw)) return { key: raw, code: `Digit${raw}`, vk: raw.charCodeAt(0) }

  return { key: raw, code: raw, vk: raw.length === 1 ? raw.toUpperCase().charCodeAt(0) : 0 }
}

export const parseKeyChord = (chord: string, isMac = process.platform === 'darwin'): KeyEventSpec => {
  const parts = splitChord(chord)
  const keyToken = parts.at(-1) ?? chord
  let modifiers = 0

  for (const token of parts.slice(0, -1)) modifiers |= modifierBit(token, isMac)

  const hasShift = (modifiers & 8) !== 0
  const def = resolveKey(keyToken, hasShift)
  const isPrintable = def.key.length === 1 && (modifiers & 7) === 0

  if (isPrintable) return { key: def.key, code: def.code, windowsVirtualKeyCode: def.vk, modifiers, text: def.key }

  return { key: def.key, code: def.code, windowsVirtualKeyCode: def.vk, modifiers }
}

export const dispatchKeyPress = async (cdp: Cdp, chord: string) => {
  const spec = parseKeyChord(chord)
  const base = {
    key: spec.key,
    code: spec.code,
    windowsVirtualKeyCode: spec.windowsVirtualKeyCode,
    nativeVirtualKeyCode: spec.windowsVirtualKeyCode,
    modifiers: spec.modifiers,
  }
  const down = spec.text === undefined ? { type: 'rawKeyDown', ...base } : { type: 'keyDown', ...base, text: spec.text }

  await cdp.send('Input.dispatchKeyEvent', down)
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', ...base })
}

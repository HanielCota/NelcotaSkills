import { expect, test } from 'bun:test'

import { findChordError, parseKeyChord } from '#skills/nelcota-sidebar/scripts/measure-keys.ts'

test('parses ControlOrMeta according to platform', () => {
  expect(parseKeyChord('ControlOrMeta+B', false)).toEqual({
    key: 'b',
    code: 'KeyB',
    windowsVirtualKeyCode: 66,
    modifiers: 2,
  })
  expect(parseKeyChord('ControlOrMeta+B', true)).toEqual({
    key: 'b',
    code: 'KeyB',
    windowsVirtualKeyCode: 66,
    modifiers: 4,
  })
})

test('parses special keys, backslash and combined modifiers', () => {
  expect(parseKeyChord('Tab', false)).toEqual({
    key: 'Tab',
    code: 'Tab',
    windowsVirtualKeyCode: 9,
    modifiers: 0,
  })
  expect(parseKeyChord('Escape', false)).toEqual({
    key: 'Escape',
    code: 'Escape',
    windowsVirtualKeyCode: 27,
    modifiers: 0,
  })
  expect(parseKeyChord('Control+\\', false)).toEqual({
    key: '\\',
    code: 'Backslash',
    windowsVirtualKeyCode: 220,
    modifiers: 2,
  })
  expect(parseKeyChord('Control+Shift+B', false)).toEqual({
    key: 'B',
    code: 'KeyB',
    windowsVirtualKeyCode: 66,
    modifiers: 10,
  })
})

test('a misspelled modifier is an error, not a bare key press', () => {
  expect(findChordError('ControlOrMeta+B')).toBeNull()
  expect(findChordError('Control+Shift+\\')).toBeNull()
  expect(findChordError('Escape')).toBeNull()
  expect(findChordError('Ctl+B')).toContain('unknown modifier "Ctl"')
  expect(findChordError('Mod+B')).toContain('unknown modifier "Mod"')
  expect(findChordError('CmdOrCtrl+B')).toContain('unknown modifier "CmdOrCtrl"')
})

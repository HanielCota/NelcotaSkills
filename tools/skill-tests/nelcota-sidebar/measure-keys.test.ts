import { expect, test } from 'bun:test'

import { parseKeyChord } from '../../../skills/nelcota-sidebar/scripts/measure-keys.ts'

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

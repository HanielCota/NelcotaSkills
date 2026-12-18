// Key events Chrome acts on, not only reports. Its own handling (Escape closing a dialog or popover, Enter
// submitting a form or pressing a button) reads the virtual key code, and typing needs the text: a key name alone
// reaches the page's listeners and nothing else.

type KeyInfo = { code: string; keyCode: number; text?: string }

const NAMED: Readonly<Record<string, KeyInfo>> = {
  Escape: { code: 'Escape', keyCode: 27 },
  Enter: { code: 'Enter', keyCode: 13, text: '\r' },
  Tab: { code: 'Tab', keyCode: 9 },
  Backspace: { code: 'Backspace', keyCode: 8 },
  Delete: { code: 'Delete', keyCode: 46 },
  ' ': { code: 'Space', keyCode: 32, text: ' ' },
  ArrowLeft: { code: 'ArrowLeft', keyCode: 37 },
  ArrowUp: { code: 'ArrowUp', keyCode: 38 },
  ArrowRight: { code: 'ArrowRight', keyCode: 39 },
  ArrowDown: { code: 'ArrowDown', keyCode: 40 },
  Home: { code: 'Home', keyCode: 36 },
  End: { code: 'End', keyCode: 35 },
  PageUp: { code: 'PageUp', keyCode: 33 },
  PageDown: { code: 'PageDown', keyCode: 34 },
}

const characterInfo = (key: string): KeyInfo => {
  if (/^[a-z]$/i.test(key)) return { code: `Key${key.toUpperCase()}`, keyCode: key.toUpperCase().charCodeAt(0), text: key }

  if (/^\d$/.test(key)) return { code: `Digit${key}`, keyCode: key.charCodeAt(0), text: key }


  return key.length === 1 ? { code: '', keyCode: 0, text: key } : { code: key, keyCode: 0 }
}

// The keyDown and keyUp of one press: a key with text types it, a key without one is a raw key down.
export const keyEvents = (key: string) => {
  const info = NAMED[key] ?? characterInfo(key)
  const common = { key, code: info.code, windowsVirtualKeyCode: info.keyCode, nativeVirtualKeyCode: info.keyCode }
  const down = info.text === undefined ? { ...common, type: 'rawKeyDown' } : { ...common, type: 'keyDown', text: info.text, unmodifiedText: info.text }

  return [down, { ...common, type: 'keyUp' }]
}

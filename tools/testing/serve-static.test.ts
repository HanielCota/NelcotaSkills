import { expect, test } from 'bun:test'
import { resolve } from 'node:path'

import { readPort, resolveStaticPath } from './serve-static'

const ROOT = resolve('dist', 'client')

test('PORT is used only when it is a real port', () => {
  expect(readPort('5000')).toBe(5000)
  expect(readPort(undefined)).toBe(4173)
  expect(readPort('')).toBe(4173)
  expect(readPort('abc')).toBe(4173)
  expect(readPort('0')).toBe(4173)
  expect(readPort('70000')).toBe(4173)
})

test('resolves normal paths inside the static root', () => {
  expect(resolveStaticPath(ROOT, '/')).toBe(ROOT)
  expect(resolveStaticPath(ROOT, '/skills/nelcota-sidebar')).toBe(
    resolve(ROOT, 'skills', 'nelcota-sidebar'),
  )
})

test('blocks traversal, hidden files, backslashes and null bytes', () => {
  expect(resolveStaticPath(ROOT, '/../package.json')).toBeNull()
  expect(resolveStaticPath(ROOT, '/%2e%2e/%2e%2e/package.json')).toBeNull()
  expect(resolveStaticPath(ROOT, '/skills/../../package.json')).toBeNull()
  expect(resolveStaticPath(ROOT, '/.env')).toBeNull()
  expect(resolveStaticPath(ROOT, '/assets/.secret')).toBeNull()
  expect(resolveStaticPath(ROOT, '/..\\package.json')).toBeNull()
  expect(resolveStaticPath(ROOT, '/index.html%00.png')).toBeNull()
  expect(resolveStaticPath(ROOT, '/C:/Windows/win.ini')).toBeNull()
})

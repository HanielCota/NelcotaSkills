import { expect, test } from 'bun:test'

import { polygonCentroid } from '#skills/nelcota-inkline/scripts/probe/ink.ts'
import {
  isOnScale,
  isSpaceToken,
  isSpacingUnit,
  pickBase,
} from '#skills/nelcota-inkline/scripts/probe/scale.ts'
import { frameFromStack } from '#skills/nelcota-inkline/scripts/probe/source.ts'

test('the centroid of a right-pointing triangle sits a third in from its flat side', () => {
  const centroid = polygonCentroid([
    { x: 8, y: 5.5 },
    { x: 20, y: 12 },
    { x: 8, y: 18.5 },
  ])

  expect(centroid?.x).toBeCloseTo(12, 5)
  expect(centroid?.y).toBeCloseTo(12, 5)
})

test('an open stroke has no area, so its centroid is the mean of its points', () => {
  const centroid = polygonCentroid([
    { x: 0, y: 0 },
    { x: 10, y: 0 },
  ])

  expect(centroid).toMatchObject({ x: 5, y: 0 })
})

test('the spacing base is the largest step that divides the tokens', () => {
  expect(pickBase([4, 8, 12, 16, 24], 0.9)).toBe(4)
  expect(pickBase([8, 16, 24, 32, 48], 0.9)).toBe(8)
  expect(pickBase([5, 7, 13, 21], 0.9)).toBeNull()
  expect(pickBase([4, 8], 0.9)).toBeNull()
})

test('a value is on the scale when it is a whole multiple of the base', () => {
  expect(isOnScale(12, 4)).toBe(true)
  expect(isOnScale(13, 4)).toBe(false)
  expect(isOnScale(3, 4)).toBe(false)
})

test('a React 19 debug stack points at the app frame, without host or query', () => {
  const stack = [
    'Error: react-stack-top-frame',
    '    at exports.jsxDEV (http://localhost:5173/node_modules/.vite/deps/react_jsx-dev-runtime.js?v=1a2b:250:30)',
    '    at NavItem (http://localhost:5173/src/components/nav-item.tsx?t=1700:12:7)',
    '    at Sidebar (http://localhost:5173/src/components/sidebar.tsx:40:5)',
  ].join('\n')

  expect(frameFromStack(stack)).toBe('src/components/nav-item.tsx:12')
  expect(frameFromStack('Error\n    at node_modules/react-dom/x.js:1:1')).toBeNull()
})

test('letter, word and line spacing are type, never spacing tokens', () => {
  expect(isSpaceToken('--space-4')).toBe(true)
  expect(isSpaceToken('--spacing')).toBe(true)
  expect(isSpaceToken('--letter-spacing-wide')).toBe(false)
  expect(isSpaceToken('--line-spacing')).toBe(false)
  expect(isSpaceToken('--word-spacing')).toBe(false)
})

test("--spacing is Tailwind's unit only when it is a small step, not one project's gap", () => {
  expect(isSpacingUnit(4)).toBe(true)
  expect(isSpacingUnit(8)).toBe(true)
  expect(isSpacingUnit(24)).toBe(false)
  expect(isSpacingUnit(0)).toBe(false)
})

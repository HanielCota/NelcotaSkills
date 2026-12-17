import { expect, test } from 'bun:test'

import { profileSchema } from './typecheck'

const compilerOptions = {
  strict: true,
  strictNullChecks: true,
  noImplicitAny: true,
  noEmit: true,
  skipLibCheck: false,
  exactOptionalPropertyTypes: true,
  noUncheckedIndexedAccess: true,
  allowJs: false,
  verbatimModuleSyntax: true,
  noImplicitOverride: true,
}

const profile = (options: Record<string, unknown>) => ({
  compilerOptions: { ...compilerOptions, ...options },
  files: ['./src/router.tsx'],
})

test('a profile with every required flag is accepted', () => {
  expect(profileSchema.safeParse(profile({})).success).toBe(true)
  expect(profileSchema.safeParse(profile({ useUnknownInCatchVariables: true })).success).toBe(
    true,
  )
})

test('strict does not hide a flag that turns part of it off', () => {
  for (const option of ['strictNullChecks', 'noImplicitAny', 'useUnknownInCatchVariables']) {
    expect(profileSchema.safeParse(profile({ [option]: false })).success).toBe(false)
  }
})

test('the required flags cannot be left to their defaults', () => {
  for (const option of [
    'strictNullChecks',
    'noImplicitAny',
    'skipLibCheck',
    'exactOptionalPropertyTypes',
  ]) {
    const rest = Object.fromEntries(
      Object.entries(compilerOptions).filter(([key]) => key !== option),
    )

    expect(profileSchema.safeParse({ compilerOptions: rest, files: ['./a.ts'] }).success).toBe(
      false,
    )
  }
})

test('a profile without source files is rejected', () => {
  expect(profileSchema.safeParse({ compilerOptions, files: [] }).success).toBe(false)
})

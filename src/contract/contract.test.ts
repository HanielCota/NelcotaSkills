import { expect, test } from 'bun:test'

import { isSkillName, publicUrl, skillParamsSchema, skillPath } from './index'

test('a skill name is lowercase words joined by single hyphens, up to 64 characters', () => {
  expect(isSkillName('nelcota-sidebar')).toBe(true)
  expect(isSkillName('a1')).toBe(true)
  expect(isSkillName('Nelcota')).toBe(false)
  expect(isSkillName('double--hyphen')).toBe(false)
  expect(isSkillName('-leading')).toBe(false)
  expect(isSkillName('')).toBe(false)
  expect(isSkillName('a'.repeat(65))).toBe(false)
})

test('the server functions accept only a valid name and nothing else', () => {
  expect(skillParamsSchema.safeParse({ name: 'email-writer' }).success).toBe(true)
  expect(skillParamsSchema.safeParse({ name: '../etc' }).success).toBe(false)
  expect(skillParamsSchema.safeParse({ name: 'ok', extra: 1 }).success).toBe(false)
})

test('paths are site-relative addresses', () => {
  expect(skillPath('email-writer')).toBe('/skills/email-writer')
  expect(publicUrl('showcase/a/b.webp')).toBe('/showcase/a/b.webp')
})

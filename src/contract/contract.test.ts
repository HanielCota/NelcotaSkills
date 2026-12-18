import { expect, test } from 'bun:test'

import {
  installCommand,
  isSkillName,
  publicUrl,
  skillParamsSchema,
  skillPath,
  skillSourceUrl,
} from './index'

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

test('the command installs one skill from this repository', () => {
  expect(installCommand('email-writer')).toBe(
    'npx skills add Nelcota/NelcotaSkills --skill email-writer',
  )
})

test('an agent makes the command skip the question of where to install', () => {
  expect(installCommand('email-writer', 'codex')).toBe(
    'npx skills add Nelcota/NelcotaSkills --skill email-writer -a codex',
  )
})

test('a skill source points to its raw SKILL.md in the public repository', () => {
  expect(skillSourceUrl('email-writer')).toBe(
    'https://raw.githubusercontent.com/Nelcota/NelcotaSkills/main/skills/email-writer/SKILL.md',
  )
})

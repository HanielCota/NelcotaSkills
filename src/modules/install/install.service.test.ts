import { expect, test } from 'bun:test'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { AGENTS, commandWords, installCommand } from './install.service'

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

test('a command splits into whole words, with unique keys even when a word repeats', () => {
  expect(commandWords('npx skills add  x --skill skills')).toEqual([
    { key: '0:npx', word: 'npx' },
    { key: '1:skills', word: 'skills' },
    { key: '2:add', word: 'add' },
    { key: '3:x', word: 'x' },
    { key: '4:--skill', word: '--skill' },
    { key: '5:skills', word: 'skills' },
  ])
})

test('every agent has a distinct skills CLI id and a logo from public/brands', () => {
  const ids = AGENTS.map((agent) => agent.id)

  expect(new Set(ids).size).toBe(ids.length)
  expect(AGENTS.every((agent) => agent.logo.startsWith('/brands/'))).toBe(true)
})

const SKILLS = fileURLToPath(new URL('../../../skills', import.meta.url))

const skillNames = () =>
  readdirSync(SKILLS, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(SKILLS, entry.name, 'SKILL.md')))
    .map((entry) => entry.name)

test('every skill README installs with the same command as the site', () => {
  for (const name of skillNames()) {
    const readme = join(SKILLS, name, 'README.md')

    if (!existsSync(readme)) continue

    const commands = readFileSync(readme, 'utf8')
      .split('\n')
      .filter((line) => line.includes('npx skills add'))
      .map((line) => line.trim())

    expect({ name, commands }).toEqual({ name, commands: [installCommand(name)] })
  }
})

import { expect, test } from 'bun:test'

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

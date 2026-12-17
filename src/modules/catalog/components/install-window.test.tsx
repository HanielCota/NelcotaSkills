import { afterEach, expect, test } from 'bun:test'

import { cleanup, render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'

import { InstallWindow } from './install-window'

afterEach(cleanup)

test('Claude Code is shown first, with its skills folder', () => {
  render(<InstallWindow />)

  const tab = screen.getByRole('tab', { name: 'Claude Code' })

  expect(tab.getAttribute('aria-selected')).toBe('true')
  expect(screen.getByText('unzip nome-da-skill.zip -d ~/.claude/skills/')).toBeDefined()
})

test('clicking a tab shows that agent folder', async () => {
  const user = userEvent.setup()

  render(<InstallWindow />)
  await user.click(screen.getByRole('tab', { name: 'Codex' }))

  expect(screen.getByText('unzip nome-da-skill.zip -d ~/.codex/skills/')).toBeDefined()
  expect(screen.getByRole('tabpanel').getAttribute('aria-labelledby')).toBe('install-tab-codex')
})

test('arrow keys move between agents and End reaches the app', async () => {
  const user = userEvent.setup()

  render(<InstallWindow />)
  await user.click(screen.getByRole('tab', { name: 'Claude Code' }))
  await user.keyboard('{ArrowRight}')

  expect(document.activeElement).toBe(screen.getByRole('tab', { name: 'Codex' }))

  await user.keyboard('{End}')

  expect(screen.getByText('Configurações › Capacidades')).toBeDefined()
  expect(screen.queryByText(/unzip/)).toBeNull()
})

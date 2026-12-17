import { afterEach, expect, test } from 'bun:test'

import { cleanup, render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'

import { CopyButton } from './copy-button'
import { InstallCommand } from './install-command'

const COMMAND = 'npx skills add HanielCota/NelcotaSkills --skill email-writer'

afterEach(cleanup)

test('the command shows in full and copies without the prompt sign', async () => {
  const user = userEvent.setup()

  render(<InstallCommand command={COMMAND} />)

  expect(screen.getByText(COMMAND)).toBeDefined()

  await user.click(screen.getByRole('button', { name: 'Copiar comando' }))

  expect(await navigator.clipboard.readText()).toBe(COMMAND)
  expect(await screen.findByRole('button', { name: 'Copiado' })).toBeDefined()
})

test('the short button copies the same command and says so', async () => {
  const user = userEvent.setup()

  render(<CopyButton command={COMMAND} />)
  await user.click(screen.getByRole('button', { name: 'Copiar comando' }))

  expect(await navigator.clipboard.readText()).toBe(COMMAND)
  expect(await screen.findByRole('button', { name: 'Copiado' })).toBeDefined()
})

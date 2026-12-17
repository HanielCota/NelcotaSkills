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

  const line = screen.getByText((_, element) => element?.tagName === 'CODE')

  expect(line.textContent).toBe(`$ ${COMMAND}`)

  await user.click(screen.getByRole('button', { name: 'Copiar comando' }))

  expect(await navigator.clipboard.readText()).toBe(COMMAND)
  expect(await screen.findByRole('button', { name: 'Copiado' })).toBeDefined()
})

test('each word of the command wraps whole, so --skill never splits at its hyphens', () => {
  render(<InstallCommand command={COMMAND} />)

  expect(screen.getByText('--skill').className).toContain('inline-block')
  expect(screen.getByText('email-writer').className).toContain('inline-block')
})

test('without a clipboard, as outside HTTPS, the button stays as it was', async () => {
  const user = userEvent.setup()

  const clipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard')

  Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true })
  render(<CopyButton command={COMMAND} />)
  await user.click(screen.getByRole('button', { name: 'Copiar comando' }))

  expect(screen.getByRole('button', { name: 'Copiar comando' })).toBeDefined()

  if (clipboard !== undefined) Object.defineProperty(navigator, 'clipboard', clipboard)
})

test('the short button copies the same command and says so', async () => {
  const user = userEvent.setup()

  render(<CopyButton command={COMMAND} />)
  await user.click(screen.getByRole('button', { name: 'Copiar comando' }))

  expect(await navigator.clipboard.readText()).toBe(COMMAND)
  expect(await screen.findByRole('button', { name: 'Copiado' })).toBeDefined()
})

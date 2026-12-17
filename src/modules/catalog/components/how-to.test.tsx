import { afterEach, expect, test } from 'bun:test'

import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { cleanup, render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'

import { HowTo } from './how-to'

const renderHowTo = async () => {
  const rootRoute = createRootRoute({ component: HowTo })
  const router = createRouter({
    routeTree: rootRoute,
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })

  render(<RouterProvider router={router} />)
  await screen.findByRole('tablist', { name: 'Passos da instalação' })
}

const stepTab = (name: string) => screen.getByRole('tab', { name: new RegExp(name) })

afterEach(cleanup)

test('the first step shows the archive and the way to the catalog', async () => {
  await renderHowTo()

  expect(stepTab('Baixe o .zip').getAttribute('aria-selected')).toBe('true')
  expect(screen.getByText('nome-da-skill.zip')).toBeDefined()
  expect(screen.getByRole('link', { name: 'Escolher uma skill' }).getAttribute('href')).toBe(
    '/#skills',
  )
})

test('picking a step and an agent shows that agent command', async () => {
  const user = userEvent.setup()

  await renderHowTo()
  await user.click(stepTab('Extraia na pasta'))
  await user.click(screen.getByRole('tab', { name: 'Codex' }))

  expect(screen.getByText('unzip nome-da-skill.zip -d ~/.codex/skills/')).toBeDefined()
  expect(screen.getByText('Passo 2 de 3')).toBeDefined()
})

test('the Claude app gets the settings path instead of a command', async () => {
  const user = userEvent.setup()

  await renderHowTo()
  await user.click(stepTab('Extraia na pasta'))
  await user.click(screen.getByRole('tab', { name: 'Claude Code' }))
  await user.keyboard('{End}')

  expect(screen.getByText('Configurações › Capacidades')).toBeDefined()
  expect(screen.queryByRole('button', { name: 'Copiar comando' })).toBeNull()
})

test('the command can be copied', async () => {
  const user = userEvent.setup()

  await renderHowTo()
  await user.click(stepTab('Extraia na pasta'))
  await user.click(screen.getByRole('button', { name: 'Copiar comando' }))

  expect(await navigator.clipboard.readText()).toBe(
    'unzip nome-da-skill.zip -d ~/.claude/skills/',
  )
  expect(await screen.findByRole('button', { name: 'Copiado' })).toBeDefined()
})

test('next walks through the steps, the arrows too, and the last one starts over', async () => {
  const user = userEvent.setup()

  await renderHowTo()
  await user.click(screen.getByRole('button', { name: 'Próximo passo' }))

  expect(stepTab('Extraia na pasta').getAttribute('aria-selected')).toBe('true')

  await user.click(stepTab('Extraia na pasta'))
  await user.keyboard('{ArrowDown}')

  expect(document.activeElement).toBe(stepTab('Peça como sempre'))
  expect(screen.getByText('Usando nome-da-skill')).toBeDefined()

  await user.click(screen.getByRole('button', { name: 'Ver de novo' }))

  expect(stepTab('Baixe o .zip').getAttribute('aria-selected')).toBe('true')
})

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

test('the first step shows what a skill is and the way to the catalog', async () => {
  await renderHowTo()

  expect(stepTab('Escolha uma skill').getAttribute('aria-selected')).toBe('true')
  expect(screen.getByText('Uma skill é uma pasta')).toBeDefined()
  expect(screen.getByRole('link', { name: 'Escolher uma skill' }).getAttribute('href')).toBe(
    '/#skills',
  )
})

test('picking a step and an agent shows the command for that agent and its folder', async () => {
  const user = userEvent.setup()

  await renderHowTo()
  await user.click(stepTab('Rode o comando'))
  await user.click(screen.getByRole('tab', { name: 'Codex' }))

  const line = screen.getByText((_, element) => element?.tagName === 'CODE')

  expect(line.textContent).toBe(
    '$ npx skills add HanielCota/NelcotaSkills --skill nome-da-skill -a codex',
  )
  expect(screen.getByText('.agents/skills/')).toBeDefined()
  expect(screen.getByText('Passo 2 de 3')).toBeDefined()
})

test('the command can be copied', async () => {
  const user = userEvent.setup()

  await renderHowTo()
  await user.click(stepTab('Rode o comando'))
  await user.click(screen.getByRole('button', { name: 'Copiar comando' }))

  expect(await navigator.clipboard.readText()).toBe(
    'npx skills add HanielCota/NelcotaSkills --skill nome-da-skill -a claude-code',
  )
  expect(await screen.findByRole('button', { name: 'Copiado' })).toBeDefined()
})

test('next walks through the steps, the arrows too, and the last one starts over', async () => {
  const user = userEvent.setup()

  await renderHowTo()
  await user.click(screen.getByRole('button', { name: 'Próximo passo' }))

  expect(stepTab('Rode o comando').getAttribute('aria-selected')).toBe('true')

  await user.click(stepTab('Rode o comando'))
  await user.keyboard('{ArrowDown}')

  expect(document.activeElement).toBe(stepTab('Peça como sempre'))
  expect(screen.getByText('Usando nome-da-skill')).toBeDefined()

  await user.click(screen.getByRole('button', { name: 'Ver de novo' }))

  expect(stepTab('Escolha uma skill').getAttribute('aria-selected')).toBe('true')
})

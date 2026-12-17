import { afterEach, expect, test } from 'bun:test'

import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { cleanup, render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'

import type { SkillSummary } from '../catalog.types'
import { SkillBrowser } from './skill-browser'

const SKILLS: SkillSummary[] = [
  {
    name: 'email-writer',
    description: 'Escreve cobranças.',
    headline: null,
    summary: null,
    fileCount: 3,
    showcaseCount: 1,
  },
  {
    name: 'ui-designer',
    description: 'Refina telas.',
    headline: null,
    summary: null,
    fileCount: 1,
    showcaseCount: 0,
  },
]

const renderBrowser = async (skills: SkillSummary[]) => {
  const rootRoute = createRootRoute({ component: () => <SkillBrowser skills={skills} /> })
  const skillRoute = createRoute({ getParentRoute: () => rootRoute, path: '/skills/$name' })
  const router = createRouter({
    routeTree: rootRoute.addChildren([skillRoute]),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })

  render(<RouterProvider router={router} />)
  await screen.findByRole('searchbox')
}

afterEach(cleanup)

test('every skill gets a card that links to its page', async () => {
  await renderBrowser(SKILLS)

  const link = screen.getByRole('link', { name: 'Abrir email-writer' })

  expect(link.getAttribute('href')).toBe('/skills/email-writer')
  expect(screen.getByText('email-writer/')).toBeDefined()
  expect(screen.getByText('+ 2 arquivos')).toBeDefined()
  expect(screen.getAllByText('Antes e depois')).toHaveLength(1)
})

test('typing filters the cards and announces the count', async () => {
  const user = userEvent.setup()

  await renderBrowser(SKILLS)
  await user.type(screen.getByRole('searchbox'), 'telas')

  expect(await screen.findByText('1 resultado')).toBeDefined()
  expect(screen.queryByRole('link', { name: 'Abrir email-writer' })).toBeNull()
  expect(screen.getByRole('link', { name: 'Abrir ui-designer' })).toBeDefined()
})

test('a card shows the plain headline of the page, and search finds its words', async () => {
  const user = userEvent.setup()
  const plain = SKILLS.map((skill) =>
    skill.name === 'email-writer' ? { ...skill, headline: 'Cobranças sem rodeio.' } : skill,
  )

  await renderBrowser(plain)

  expect(screen.getByText('Cobranças sem rodeio.')).toBeDefined()
  expect(screen.queryByText('Escreve cobranças.')).toBeNull()

  await user.type(screen.getByRole('searchbox'), 'rodeio')

  expect(await screen.findByText('1 resultado')).toBeDefined()
  expect(screen.getByRole('link', { name: 'Abrir email-writer' })).toBeDefined()
})

test('a search without matches can be cleared from the keyboard', async () => {
  const user = userEvent.setup()

  await renderBrowser(SKILLS)
  await user.type(screen.getByRole('searchbox'), 'nada')

  expect(await screen.findByText('Nada encontrado para “nada”')).toBeDefined()

  await user.tab()
  await user.keyboard('{Enter}')

  expect(screen.getByRole<HTMLInputElement>('searchbox').value).toBe('')
  expect(screen.getAllByRole('link')).toHaveLength(2)
})

test('an empty catalog explains how to add the first skill', async () => {
  const rootRoute = createRootRoute({ component: () => <SkillBrowser skills={[]} /> })
  const router = createRouter({
    routeTree: rootRoute,
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })

  render(<RouterProvider router={router} />)

  expect(await screen.findByText('Ainda não há skills publicadas')).toBeDefined()
  expect(screen.getByText('skills/minha-skill/SKILL.md')).toBeDefined()
  expect(screen.queryByRole('searchbox')).toBeNull()
})

test('a single skill gets a wide card and no search box', async () => {
  const rootRoute = createRootRoute({
    component: () => <SkillBrowser skills={SKILLS.slice(0, 1)} />,
  })
  const skillRoute = createRoute({ getParentRoute: () => rootRoute, path: '/skills/$name' })
  const router = createRouter({
    routeTree: rootRoute.addChildren([skillRoute]),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })

  render(<RouterProvider router={router} />)

  expect(await screen.findByRole('link', { name: 'Abrir email-writer' })).toBeDefined()
  expect(screen.queryByRole('searchbox')).toBeNull()
})

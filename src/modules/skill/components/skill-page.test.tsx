import { afterEach, expect, test } from 'bun:test'

import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { cleanup, render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'

import type { SkillDetail } from '../skill.types'
import { SkillPage } from './skill-page'

const SKILL: SkillDetail = {
  name: 'email-writer',
  description: 'Escreve e-mails curtos.',
  headline: null,
  summary: null,
  html: '<h1>Email writer</h1><p>Uma pergunta por mensagem.</p>',
  files: [
    { path: 'SKILL.md', size: 1536 },
    { path: 'templates/base.md', size: 12 },
  ],
  totalSize: 1548,
}

afterEach(cleanup)

test('the page shows the instructions, the files and a working download link', async () => {
  const root = createRootRoute({ component: () => <SkillPage skill={SKILL} /> })
  const router = createRouter({
    routeTree: root,
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })

  render(<RouterProvider router={router} />)

  const [download] = await screen.findAllByRole('link', { name: 'Baixar .zip' })

  expect(
    screen.getByRole('heading', { level: 1, name: 'Veja o que muda com esta skill' }),
  ).toBeDefined()
  expect(screen.getAllByText('email-writer').length).toBeGreaterThan(0)
  expect(download?.getAttribute('href')).toBe('/downloads/email-writer.zip')
  expect(download?.getAttribute('download')).toBe('email-writer.zip')
  expect(screen.getAllByText('2 arquivos · 1,5 KB').length).toBeGreaterThan(0)
  expect(screen.getByText('templates/base.md')).toBeDefined()
  expect(screen.getByText('Uma pergunta por mensagem.')).toBeDefined()
})

const renderPage = async (skill: SkillDetail) => {
  const root = createRootRoute({ component: () => <SkillPage skill={skill} /> })
  const router = createRouter({
    routeTree: root,
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })

  render(<RouterProvider router={router} />)
  await screen.findAllByRole('link', { name: 'Baixar .zip' })
}

test('a short description shows whole, with nothing to unfold', async () => {
  await renderPage(SKILL)

  expect(screen.queryByRole('button', { name: 'Ler a descrição inteira' })).toBeNull()
})

test('a long description starts folded and opens on request', async () => {
  const user = userEvent.setup()

  await renderPage({ ...SKILL, description: 'Escreve e-mails de cobrança. '.repeat(12) })

  const more = screen.getByRole('button', { name: 'Ler a descrição inteira' })

  expect(more.getAttribute('aria-expanded')).toBe('false')

  await user.click(more)

  expect(
    screen.getByRole('button', { name: 'Mostrar menos' }).getAttribute('aria-expanded'),
  ).toBe('true')
})

test('the SKILL.md starts folded and unfolds whole', async () => {
  const user = userEvent.setup()

  await renderPage(SKILL)
  await user.click(screen.getByRole('button', { name: 'Ler o SKILL.md inteiro' }))

  const less = screen.getByRole('button', { name: 'Recolher o SKILL.md' })

  expect(less.getAttribute('aria-expanded')).toBe('true')
  expect(document.getElementById('skill-instructions')?.className).not.toContain('max-h')
})

test('a skill with its own headline and summary leads the page with them', async () => {
  await renderPage({
    ...SKILL,
    headline: 'Peça um e-mail. Ele já sai curto.',
    summary: 'Uma frase.',
  })

  expect(
    screen.getByRole('heading', { level: 1, name: 'Peça um e-mail. Ele já sai curto.' }),
  ).toBeDefined()
  expect(screen.getByText('Uma frase.')).toBeDefined()
  expect(screen.queryByText('Escreve e-mails curtos.')).toBeNull()
})

test('install lists the folder of every agent at once, and the app menu', async () => {
  await renderPage(SKILL)

  const install = screen.getByRole('region', { name: 'Como instalar' })

  expect(install.textContent).toContain('~/.claude/skills/')
  expect(install.textContent).toContain('~/.codex/skills/')
  expect(install.textContent).toContain('Configurações › Capacidades')
  expect(screen.getByRole('link', { name: 'Como instalar' }).getAttribute('href')).toBe(
    '#instalar',
  )
})

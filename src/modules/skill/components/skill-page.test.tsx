import { afterEach, expect, test } from 'bun:test'

import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { cleanup, render, screen } from '@testing-library/react'

import type { SkillDetail } from '../skill.types'
import { SkillPage } from './skill-page'

const SKILL: SkillDetail = {
  name: 'email-writer',
  description: 'Escreve e-mails curtos.',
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

  const download = await screen.findByRole('link', { name: 'Baixar .zip' })

  expect(screen.getByRole('heading', { level: 1, name: 'email-writer' })).toBeDefined()
  expect(download.getAttribute('href')).toBe('/downloads/email-writer.zip')
  expect(download.getAttribute('download')).toBe('email-writer.zip')
  expect(screen.getByText('2 arquivos · 1,5 KB')).toBeDefined()
  expect(screen.getByText('templates/base.md')).toBeDefined()
  expect(screen.getByText('Uma pergunta por mensagem.')).toBeDefined()
})

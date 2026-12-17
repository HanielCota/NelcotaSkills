import { afterEach, expect, test } from 'bun:test'

import { cleanup, render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'

import type { ShowcaseView } from '../showcase.types'
import { ShowcaseSection } from './showcase-section'

const TEXT: ShowcaseView = {
  slug: 'cobranca',
  title: 'E-mail de cobrança',
  prompt: 'Escreva um e-mail cobrando a fatura.',
  before: { kind: 'markdown', html: '<p>Prezado cliente</p>', text: 'Prezado cliente' },
  after: { kind: 'markdown', html: '<p>Oi, Ana.</p>', text: 'Oi, Ana.' },
}

const IMAGES: ShowcaseView = {
  slug: 'tela',
  title: 'Tela de login',
  prompt: 'Refaça a tela.',
  before: { kind: 'image', src: '/showcase/a/tela/antes.png' },
  after: { kind: 'image', src: '/showcase/a/tela/depois.png' },
}

afterEach(cleanup)

test('the prompt and both results are shown, the side with the skill marked', () => {
  render(<ShowcaseSection showcases={[TEXT]} />)

  expect(screen.getByText('Escreva um e-mail cobrando a fatura.')).toBeDefined()
  expect(screen.getByRole('region', { name: 'Sem a skill' }).textContent).toContain(
    'Prezado cliente',
  )
  expect(screen.getByRole('region', { name: 'Com a skill' })).toBeDefined()
})

test('both results show at once, with nothing to toggle', () => {
  render(<ShowcaseSection showcases={[TEXT]} />)

  expect(screen.getByRole('region', { name: 'Sem a skill' }).className).not.toContain('hidden')
  expect(screen.getByRole('region', { name: 'Com a skill' }).className).not.toContain('hidden')
  expect(screen.queryByRole('button', { name: 'Sem a skill' })).toBeNull()
})

test('picking an image example shows both pictures, each opening in full size', async () => {
  const user = userEvent.setup()

  render(<ShowcaseSection showcases={[TEXT, IMAGES]} />)
  await user.click(screen.getByRole('button', { name: 'Tela de login' }))

  expect(screen.getByAltText('Resultado sem a skill: Tela de login')).toBeDefined()
  expect(
    screen
      .getByRole('link', {
        name: 'Resultado com a skill: Tela de login, abrir em tamanho real',
      })
      .getAttribute('href'),
  ).toBe('/showcase/a/tela/depois.png')
  expect(screen.queryByRole('slider')).toBeNull()
})

test('without showcases the section renders nothing', () => {
  const { container } = render(<ShowcaseSection showcases={[]} />)

  expect(container.innerHTML).toBe('')
})

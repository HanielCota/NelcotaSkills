import { afterEach, expect, test } from 'bun:test'

import { cleanup, render, screen, within } from '@testing-library/react'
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

  expect(screen.getByText('O pedido:').closest('p')?.textContent).toBe(
    'O pedido: “Escreva um e-mail cobrando a fatura.”',
  )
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

test('a picture opens large on the page and flips between both results', async () => {
  const user = userEvent.setup()

  render(<ShowcaseSection showcases={[TEXT, IMAGES]} />)
  await user.click(screen.getByRole('button', { name: 'Tela de login' }))

  expect(screen.getByAltText('Resultado sem a skill: Tela de login')).toBeDefined()

  await user.click(
    screen.getByRole('button', { name: 'Ampliar: Resultado com a skill: Tela de login' }),
  )

  const viewer = screen.getByRole('dialog', { name: 'Tela de login' })

  const shown = () => viewer.querySelector('img')?.getAttribute('alt')

  expect(shown()).toBe('Resultado com a skill: Tela de login')

  await user.click(within(viewer).getByRole('button', { name: 'Sem a skill' }))

  expect(shown()).toBe('Resultado sem a skill: Tela de login')

  await user.keyboard('{ArrowRight}')

  expect(shown()).toBe('Resultado com a skill: Tela de login')

  await user.click(within(viewer).getByRole('button', { name: 'Fechar' }))

  expect(screen.queryByRole('dialog')).toBeNull()
})

test('without showcases the section renders nothing', () => {
  const { container } = render(<ShowcaseSection showcases={[]} />)

  expect(container.innerHTML).toBe('')
})

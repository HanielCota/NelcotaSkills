import { afterEach, expect, test } from 'bun:test'

import { cleanup, fireEvent, render, screen } from '@testing-library/react'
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

test('the toggle chooses which result small screens show', async () => {
  const user = userEvent.setup()

  render(<ShowcaseSection showcases={[TEXT]} />)

  const without = screen.getByRole('button', { name: 'Sem a skill' })

  expect(without.getAttribute('aria-pressed')).toBe('false')

  await user.click(without)

  expect(without.getAttribute('aria-pressed')).toBe('true')
  expect(screen.getByRole('region', { name: 'Com a skill' }).className).toContain(
    'max-lg:hidden',
  )
  expect(screen.getByRole('region', { name: 'Sem a skill' }).className).not.toContain('hidden')
})

test('the image slider moves and announces the share shown', async () => {
  const user = userEvent.setup()

  render(<ShowcaseSection showcases={[TEXT, IMAGES]} />)
  await user.click(screen.getByRole('button', { name: 'Tela de login' }))

  const slider = screen.getByRole('slider', { name: 'Arraste para comparar antes e depois' })

  expect(slider.getAttribute('aria-valuetext')).toBe('50% mostrando o resultado com a skill')

  // happy-dom has no native range stepping; arrow keys were checked in a real browser.
  fireEvent.change(slider, { target: { value: '52' } })

  expect(slider.getAttribute('aria-valuetext')).toBe('48% mostrando o resultado com a skill')
  expect(screen.getByAltText('Resultado com a skill: Tela de login')).toBeDefined()
})

test('without showcases the section renders nothing', () => {
  const { container } = render(<ShowcaseSection showcases={[]} />)

  expect(container.innerHTML).toBe('')
})

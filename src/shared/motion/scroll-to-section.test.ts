import { afterEach, expect, mock, test } from 'bun:test'

import { scrollToSection } from './scroll-to-section'

afterEach(() => {
  document.body.innerHTML = ''
})

test('glides to the section and keeps its hash in the address', () => {
  document.body.innerHTML = '<section id="instalar"></section>'

  const target = document.getElementById('instalar')

  if (target === null) throw new Error('no section')

  const scroll = mock()

  target.scrollIntoView = scroll

  expect(scrollToSection('instalar')).toBe(true)
  expect(scroll).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' })
  expect(window.location.hash).toBe('#instalar')
})

test('a missing section leaves the link to the browser', () => {
  expect(scrollToSection('nada')).toBe(false)
})

import { afterEach, expect, mock, test } from 'bun:test'

import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'

import { SiteHeader } from './site-header'

type Watcher = (entries: { isIntersecting: boolean; target: Element }[]) => void

const watchers: Watcher[] = []
const observed: Element[] = []
const RealObserver = globalThis.IntersectionObserver

class FakeObserver {
  constructor(callback: Watcher) {
    watchers.push(callback)
  }

  observe(target: Element) {
    observed.push(target)
  }

  disconnect() {
    observed.length = 0
  }
}

const Page = () => {
  return (
    <>
      <SiteHeader />

      <section id="skills" />

      <section id="como-usar" />
    </>
  )
}

const renderHeader = async () => {
  globalThis.IntersectionObserver = FakeObserver as unknown as typeof IntersectionObserver

  const router = createRouter({
    routeTree: createRootRoute({ component: Page }),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })

  render(<RouterProvider router={router} />)
  await screen.findByRole('navigation', { name: 'Principal' })
}

const cross = (id: string, isIntersecting: boolean) => {
  const target = document.getElementById(id)

  if (target === null) throw new Error(`missing section ${id}`)

  act(() => {
    for (const watch of watchers) watch([{ isIntersecting, target }])
  })
}

afterEach(() => {
  cleanup()
  watchers.length = 0
  observed.length = 0
  globalThis.IntersectionObserver = RealObserver
})

test('the link of the section in the middle of the screen is marked as current', async () => {
  await renderHeader()

  const skills = screen.getByRole('link', { name: 'Skills' })

  expect(skills.getAttribute('aria-current')).toBeNull()

  cross('skills', true)

  expect(skills.getAttribute('aria-current')).toBe('location')

  cross('skills', false)
  cross('como-usar', true)

  expect(skills.getAttribute('aria-current')).toBeNull()
  expect(screen.getByRole('link', { name: 'Como instalar' }).getAttribute('aria-current')).toBe(
    'location',
  )
})

test('leaving every section clears the mark', async () => {
  await renderHeader()

  cross('como-usar', true)
  cross('como-usar', false)

  expect(
    screen.getByRole('link', { name: 'Como instalar' }).getAttribute('aria-current'),
  ).toBeNull()
})

test('on a phone, Menu opens a panel with every section, and picking one closes it', async () => {
  await renderHeader()

  const button = screen.getByRole('button', { name: 'Menu' })
  const menu = document.getElementById(button.getAttribute('popovertarget') ?? '')

  if (menu === null) throw new Error('missing menu')

  const hide = mock(() => undefined)

  menu.hidePopover = hide

  const rows = within(menu)

  expect(rows.getByRole('link', { name: 'Baixar uma skill' })).toBeDefined()

  fireEvent.click(rows.getByRole('link', { name: /Como instalar/ }))

  expect(hide).toHaveBeenCalledTimes(1)
  expect(rows.getByRole('button', { name: 'Fechar' }).getAttribute('popovertargetaction')).toBe(
    'hide',
  )
})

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

const MENU_LINK = 'email-writer'

const OUTSIDE = 'outside'

const renderWithMenu = async () => {
  const router = createRouter({
    routeTree: createRootRoute({
      component: () => (
        <>
          <SiteHeader menu={<a href="/skills/email-writer">{MENU_LINK}</a>} />

          <button type="button">{OUTSIDE}</button>
        </>
      ),
    }),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })

  render(<RouterProvider router={router} />)

  const trigger = await screen.findByRole('button', { name: 'Skills' })
  const panel = document.getElementById(trigger.getAttribute('aria-controls') ?? '')

  if (panel === null) throw new Error('missing panel')

  return { trigger, panel }
}

const expectOpen = (trigger: HTMLElement, panel: HTMLElement, isOpen: boolean) => {
  expect(trigger.getAttribute('aria-expanded')).toBe(String(isOpen))
  expect(panel.hasAttribute('inert')).toBe(!isOpen)
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

test('with a menu, Skills opens it when the mouse rests on it and closes it once the mouse leaves', async () => {
  const { trigger, panel } = await renderWithMenu()

  expectOpen(trigger, panel, false)

  fireEvent.pointerEnter(trigger, { pointerType: 'mouse' })

  expectOpen(trigger, panel, true)

  fireEvent.pointerLeave(trigger, { pointerType: 'mouse' })

  expectOpen(trigger, panel, true)

  await act(() => wait(200))

  expectOpen(trigger, panel, false)
})

test('a touch does not open the menu by hover, only the tap does', async () => {
  const { trigger, panel } = await renderWithMenu()

  fireEvent.pointerEnter(trigger, { pointerType: 'touch' })

  expectOpen(trigger, panel, false)

  fireEvent.click(trigger)

  expectOpen(trigger, panel, true)

  fireEvent.pointerDown(screen.getByRole('button', { name: 'outside' }))

  expectOpen(trigger, panel, false)
})

test('a click right after the hover keeps the menu open, a second click closes it', async () => {
  const { trigger, panel } = await renderWithMenu()

  fireEvent.pointerEnter(trigger, { pointerType: 'mouse' })
  fireEvent.click(trigger)

  expectOpen(trigger, panel, true)

  fireEvent.click(trigger)

  expectOpen(trigger, panel, false)
})

test('Escape closes the menu and gives the focus back to Skills', async () => {
  const { trigger, panel } = await renderWithMenu()

  fireEvent.click(trigger)
  within(panel).getByRole('link', { name: 'email-writer' }).focus()
  fireEvent.keyDown(panel, { key: 'Escape' })

  expectOpen(trigger, panel, false)
  expect(document.activeElement).toBe(trigger)
})

test('picking a link or moving the focus out of the menu closes it', async () => {
  const { trigger, panel } = await renderWithMenu()

  fireEvent.click(trigger)
  fireEvent.click(within(panel).getByRole('link', { name: 'email-writer' }))

  expectOpen(trigger, panel, false)

  fireEvent.click(trigger)
  fireEvent.blur(trigger, { relatedTarget: screen.getByRole('button', { name: 'outside' }) })

  expectOpen(trigger, panel, false)
})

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
  // The fake covers only what the header calls, so it is installed without its type.
  Reflect.set(globalThis, 'IntersectionObserver', FakeObserver)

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

  expect(skills.hasAttribute('data-active')).toBe(false)

  cross('skills', true)

  expect(skills.hasAttribute('data-active')).toBe(true)

  cross('skills', false)
  cross('como-usar', true)

  expect(skills.hasAttribute('data-active')).toBe(false)
  expect(screen.getByRole('link', { name: 'Como instalar' }).hasAttribute('data-active')).toBe(
    true,
  )
})

test('leaving every section clears the mark', async () => {
  await renderHeader()

  cross('como-usar', true)
  cross('como-usar', false)

  expect(screen.getByRole('link', { name: 'Como instalar' }).hasAttribute('data-active')).toBe(
    false,
  )
})

test('on a phone, Menu opens a modal dialog with every section, and picking one closes it', async () => {
  await renderHeader()

  const button = screen.getByRole('button', { name: 'Menu' })
  const menu = document.getElementById(button.getAttribute('commandfor') ?? '')

  if (!(menu instanceof HTMLDialogElement)) throw new Error('missing menu')

  const close = mock(() => undefined)

  menu.close = close

  // The dialog is closed, so its content counts as hidden until it opens.
  const rows = within(menu)
  const nav = rows.getByRole('navigation', { name: 'Principal', hidden: true })

  expect(button.getAttribute('command')).toBe('show-modal')
  expect(
    within(nav).getByRole('link', { name: 'Instalar uma skill', hidden: true }),
  ).toBeDefined()

  fireEvent.click(rows.getByRole('link', { name: /Como instalar/, hidden: true }))

  expect(close).toHaveBeenCalledTimes(1)
  expect(
    rows.getByRole('button', { name: 'Fechar', hidden: true }).getAttribute('command'),
  ).toBe('close')
})

const BRAND = 'NelcotaSkills'

/** Swaps window.scrollTo for a spy during one test. */
const spyScroll = () => {
  const realScroll = window.scrollTo
  const scroll = mock((_options?: ScrollToOptions | number) => undefined)

  window.scrollTo = scroll

  return { scroll, restore: () => (window.scrollTo = realScroll) }
}

test('on the home page the logo takes the visitor back to the top', async () => {
  await renderHeader()

  const { scroll, restore } = spyScroll()

  fireEvent.click(screen.getByRole('link', { name: BRAND }))
  restore()

  expect(scroll).toHaveBeenCalledWith({ top: 0 })
})

test('the logo inside the phone menu also closes the menu', async () => {
  await renderHeader()

  const menu = document.getElementById('site-menu')

  if (!(menu instanceof HTMLDialogElement)) throw new Error('missing menu')

  const close = mock(() => undefined)
  const { restore } = spyScroll()

  menu.close = close
  fireEvent.click(within(menu).getByRole('link', { name: BRAND, hidden: true }))
  restore()

  expect(close).toHaveBeenCalledTimes(1)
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

const expectOpen = (trigger: HTMLElement, isOpen: boolean) => {
  expect(trigger.getAttribute('aria-expanded')).toBe(String(isOpen))
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

test('the panel is a native popover of the Skills button, so the browser handles Escape and a tap outside', async () => {
  const { trigger, panel } = await renderWithMenu()

  expect(panel.getAttribute('popover')).toBe('auto')
  expect(trigger.getAttribute('popovertarget')).toBe(panel.id)
})

test('with a menu, Skills opens it when the mouse rests on it and closes it once the mouse leaves', async () => {
  const { trigger } = await renderWithMenu()

  expectOpen(trigger, false)

  fireEvent.pointerEnter(trigger, { pointerType: 'mouse' })

  expectOpen(trigger, false)

  await act(() => wait(200))

  expectOpen(trigger, true)

  fireEvent.pointerLeave(trigger, { pointerType: 'mouse' })

  expectOpen(trigger, true)

  await act(() => wait(200))

  expectOpen(trigger, false)
})

test('a mouse only passing over Skills on the way to another link never opens the menu', async () => {
  const { trigger } = await renderWithMenu()

  fireEvent.pointerEnter(trigger, { pointerType: 'mouse' })
  fireEvent.pointerLeave(trigger, { pointerType: 'mouse' })

  await act(() => wait(200))

  expectOpen(trigger, false)
})

test('a touch does not open the menu by hover, only the tap does', async () => {
  const { trigger } = await renderWithMenu()

  fireEvent.pointerEnter(trigger, { pointerType: 'touch' })

  expectOpen(trigger, false)

  fireEvent.click(trigger)

  expectOpen(trigger, true)
})

test('a click right after the hover keeps the menu open, a second click closes it', async () => {
  const { trigger } = await renderWithMenu()

  fireEvent.pointerEnter(trigger, { pointerType: 'mouse' })
  fireEvent.click(trigger)

  expectOpen(trigger, true)

  fireEvent.click(trigger)

  expectOpen(trigger, false)
})

test('picking a link or moving the focus out of the menu closes it', async () => {
  const { trigger, panel } = await renderWithMenu()

  fireEvent.click(trigger)
  fireEvent.click(within(panel).getByRole('link', { name: MENU_LINK }))

  expectOpen(trigger, false)

  fireEvent.click(trigger)

  expectOpen(trigger, true)

  fireEvent.blur(trigger, { relatedTarget: screen.getByRole('button', { name: OUTSIDE }) })

  expectOpen(trigger, false)
})

// The phone run: the page at 390 × 844 with touch, where the sidebar has to be a drawer (mobile.md).

import { mkdirSync } from 'node:fs'
import { join } from 'node:path'

import { clickToggle, measure, settle, withPage, type Page, type Session } from './measure-browser.ts'
import { findBugs } from './measure-bugs.ts'
import { shoot } from './measure-states.ts'

const PHONE = { width: 390, height: 844 }
const SETTINGS = { viewport: PHONE, isMobile: true, hasTouch: true, deviceScaleFactor: 3 }
const DRAWER = 'dialog[open], [role="dialog"][aria-modal="true"]'
const TAP = 43.5

export type DrawerState = { isModal: boolean; hasFocus: boolean; expanded: string | null; smallest: number | null; focusable: number }

type Phone = { page: Page; menu: string; found: string[]; skipped: string[] }

// Defined in the page by the snippets of measure.md; they exist only there.
declare global {
  var SELECTORS: Record<string, string>
}

// The width the columns still take beside the content, outside any drawer.
const readInline = (page: Page) =>
  page.evaluate(
    (drawer) => {
      const selectors = globalThis.SELECTORS
      const columns = [...document.querySelectorAll(selectors['columns'] ?? '.sidebar')].filter((el) => el.closest(drawer) === null && el.checkVisibility())

      // Only the part on screen counts: a column moved off-canvas takes no room from the content.
      const onScreen = (el: Element) => {
        const box = el.getBoundingClientRect()

        return Math.max(0, Math.min(box.right, innerWidth) - Math.max(box.left, 0))
      }

      return columns.reduce((sum, el) => sum + onScreen(el), 0)
    },
    DRAWER,
  )

const readDrawer = (page: Page, menu: string) =>
  page.evaluate(
    ({ drawer, button }): DrawerState | null => {
      const dialog = document.querySelector(drawer)

      if (dialog === null) return null

      const selectors = globalThis.SELECTORS
      const active = document.activeElement
      const heights = [...dialog.querySelectorAll(selectors['targets'] ?? 'a, button')]
        .filter((el) => el.checkVisibility() && el.getBoundingClientRect().width > 0)
        .map((el) => Math.round(el.getBoundingClientRect().height * 10) / 10)
      const focusable = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])'

      return {
        isModal: dialog.matches(':modal') || dialog.getAttribute('aria-modal') === 'true',
        hasFocus: active !== null && dialog.contains(active),
        expanded: document.querySelector(button)?.getAttribute('aria-expanded') ?? null,
        smallest: heights.length > 0 ? Math.min(...heights) : null,
        focusable: dialog.querySelectorAll(focusable).length,
      }
    },
    { drawer: DRAWER, button: menu },
  )

// What is wrong with an open drawer, from what the page reported.
export const judgeDrawer = (drawer: DrawerState | null) => {
  if (drawer === null) return ['the menu button opened no dialog (mobile.md: a <dialog> opened with showModal())']

  const found: string[] = []

  if (!drawer.isModal) found.push('the drawer is not modal: open it with showModal(), so the page behind it is inert')

  if (!drawer.hasFocus) found.push('focus did not move into the drawer')

  if (drawer.expanded === 'false') found.push('the menu button still says aria-expanded="false" with the drawer open')

  if (drawer.smallest === null) found.push('no tap targets found in the drawer: pass --set targets=<selector of its rows>')

  if (drawer.smallest !== null && drawer.smallest < TAP) found.push(`tap targets are ${drawer.smallest}px tall: raise --sb-row to 2.75rem on touch screens (mobile.md)`)

  return found
}

// Tab may leave the page for the browser's own controls, but never reach the page behind the drawer.
const focusBehind = (page: Page) =>
  page.evaluate((drawer) => {
    const dialog = document.querySelector(drawer)
    const active = document.activeElement

    if (dialog === null || active === null || active === document.body) return false

    return !dialog.contains(active)
  }, DRAWER)

const checkTab = async (phone: Phone, presses: number) => {
  for (let press = 0; press < presses; press += 1) {
    await phone.page.keyboard.press('Tab')

    if (await focusBehind(phone.page)) {
      phone.found.push('Tab moves focus out of the drawer to the page behind it')

      return
    }
  }
}

const readClosed = (page: Page, menu: string) =>
  page.evaluate(
    ({ drawer, button }) => ({
      isOpen: document.querySelector(drawer) !== null,
      isMenuFocused: document.querySelector(button)?.contains(document.activeElement) ?? false,
    }),
    { drawer: DRAWER, button: menu },
  )

const checkEscape = async ({ page, menu, found }: Phone) => {
  await page.keyboard.press('Escape')
  await settle(page)
  const state = await readClosed(page, menu)

  if (state.isOpen) found.push('Esc does not close the drawer')

  if (!state.isOpen && !state.isMenuFocused) found.push('after the drawer closes, focus is not back on the menu button')
}

// Narrower free strips than this are the drawer's own edge, not room to tap beside it.
const MIN_TAP_ROOM = 16

// Where to tap beside the open drawer: the middle of the wider free strip, or null when the drawer
// covers (nearly) the whole width and there is nothing outside it to tap.
export const tapOutsideX = (drawer: { left: number; right: number }, width: number) => {
  const roomLeft = Math.max(0, drawer.left)
  const roomRight = Math.max(0, width - drawer.right)

  if (Math.max(roomLeft, roomRight) < MIN_TAP_ROOM) return null

  return roomRight >= roomLeft ? width - roomRight / 2 : roomLeft / 2
}

const readDrawerEdges = (page: Page) =>
  page.evaluate((drawer) => {
    const box = document.querySelector(drawer)?.getBoundingClientRect()

    return box === undefined ? null : { left: box.left, right: box.right }
  }, DRAWER)

const checkTapOutside = async ({ page, menu, found, skipped }: Phone) => {
  const clickError = await clickToggle(page, menu)

  if (clickError !== null) return

  await settle(page)
  const edges = await readDrawerEdges(page)

  if (edges === null) return

  const x = tapOutsideX(edges, PHONE.width)

  if (x === null) {
    skipped.push('tap outside skipped (the drawer covers the whole width)')

    return
  }

  await page.mouse.click(x, PHONE.height / 2)
  await settle(page)

  if ((await readClosed(page, menu)).isOpen) found.push('a tap outside the drawer does not close it')
}

const checkGeometry = async ({ page, found }: Phone) => {
  const result = await measure(page)

  if (result.error !== undefined) found.push(result.error)

  for (const failure of result.failures ?? []) found.push(`in the drawer, ${failure}`)
}

// Open the drawer and check it as a dialog, as a column, and on the way out.
const checkDrawer = async (phone: Phone) => {
  const clickError = await clickToggle(phone.page, phone.menu)

  if (clickError !== null) {
    phone.found.push(clickError.replace('the toggle', 'the menu button'))

    return
  }

  await settle(phone.page)
  const drawer = await readDrawer(phone.page, phone.menu)
  phone.found.push(...judgeDrawer(drawer))

  if (drawer === null) return

  await checkGeometry(phone)
  await checkTab(phone, Math.min(drawer.focusable + 2, 40))
  await checkEscape(phone)
  await checkTapOutside(phone)
}

const checkPhone = async (page: Page, session: Session) => {
  const { menu } = session.options
  const found = await findBugs(page, { toggle: '', columns: '', state: 'loaded' })
  const skipped: string[] = []
  const inline = await readInline(page)

  if (inline > PHONE.width / 2) found.push(`columns take ${Math.round(inline)}px of a ${PHONE.width}px screen: below 48rem the sidebar becomes a drawer (mobile.md)`)

  if (menu === null && inline === 0) found.push('no sidebar on a phone and no --menu: pass --menu <the button that opens the drawer>')

  if (menu !== null) await checkDrawer({ page, menu, found, skipped })

  return { found, skipped }
}

export const runMobile = async (session: Session, failures: string[]) => {
  if (!session.options.hasMobile) return 'phone: skipped (--no-mobile)'

  const { found, skipped } = await withPage(session, { row: null, settings: SETTINGS }, (page) => checkPhone(page, session))

  for (const problem of found) failures.push(`phone: ${problem}`)

  return [`phone ${found.length === 0 ? '✓' : '✗'}`, ...skipped.map((note) => `phone: ${note}`)].join('\n')
}

// phone.png with the drawer closed, phone-drawer.png with it open.
export const runPhoneShots = async (session: Session) => {
  const { shots, menu, hasMobile, isRtl } = session.options

  if (shots === null || menu === null || !hasMobile) return []


  mkdirSync(shots, { recursive: true })

  return withPage(session, { row: null, settings: SETTINGS }, async (page) => {
    await shoot(page, join(shots, 'phone.png'), { ...PHONE, isRtl })
    const clickError = await clickToggle(page, menu)

    if (clickError !== null) return [`shots: drawer skipped, ${clickError}`]

    await page.mouse.move(isRtl ? 0 : PHONE.width - 1, PHONE.height - 1)
    await settle(page)
    await page.screenshot({ path: join(shots, 'phone-drawer.png'), animations: 'disabled', caret: 'hide' })

    return [`shots: ${join(shots, 'phone.png')}, ${join(shots, 'phone-drawer.png')}`]
  })
}

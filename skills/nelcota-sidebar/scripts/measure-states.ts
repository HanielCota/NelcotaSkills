// The runs outside the three densities: reduced motion, a reload, the shortcut and the screenshots.

import { mkdirSync } from 'node:fs'
import { join } from 'node:path'

import { clickToggle, settle, waitForShell, withPage, type Page, type Session } from './measure-browser.ts'

const SAME = 0.5
const NO_COLUMN = 'no column to follow'

// The curve covers about a third one frame into the transition. Under 15% there means it idles first.
// A second frame later than 50ms (a cold start) says nothing about the curve, so it is not judged.
export const startsSlowly = (progress: string) => {
  const match = /^(-?\d+)% at (\d+)ms$/.exec(progress)

  if (match === null) return false

  return Number(match[2]) <= 50 && Number(match[1]) < 15
}

// The column a toggle moves most visibly: the last one found outside a closed dialog (the panel beside a rail, or the sidebar).
const findTarget = async (page: Page, columns: string[]): Promise<string | null> => {
  const raw = await page.evaluate(
    (wanted) =>
      wanted.findLast((column) =>
        [...document.querySelectorAll(column)].some((el) => el.closest('dialog:not([open])') === null),
      ) ?? null,
    columns,
  )

  return typeof raw === 'string' ? raw : null
}

// The width of that one column, after two frames if asked. A column removed from the page on close
// is 0 wide: falling back to another column would compare two different elements.
const readWidth = async (page: Page, target: string, afterTwoFrames = false): Promise<number> => {
  const raw = await page.evaluate(
    async ({ column, wait }) => {
      if (wait) {
        await new Promise(requestAnimationFrame)
        await new Promise(requestAnimationFrame)
      }

      const matches = [...document.querySelectorAll(column)].filter((el) => el.closest('dialog:not([open])') === null)
      const picked = matches.find((el) => el.checkVisibility()) ?? matches[0] ?? null

      return picked?.getBoundingClientRect().width ?? 0
    },
    { column: target, wait: afterTwoFrames },
  )

  return typeof raw === 'number' ? raw : 0
}

// With reduced motion the toggle lands in its final state at once: two frames after
// the click the width must already be the one it ends on.
export const runReducedMotion = async (session: Session, failures: string[]) => {
  const { toggle, columns } = session.options

  if (toggle === null) return 'reduced motion: skipped (no --toggle)'

  const result = await withPage(session, { row: null, settings: { reducedMotion: 'reduce' } }, async (page) => {
    const target = await findTarget(page, columns)

    if (target === null) return { error: NO_COLUMN, before: 0, early: 0, final: 0 }

    const before = await readWidth(page, target)
    const clickError = await clickToggle(page, toggle)

    if (clickError !== null) return { error: clickError, before, early: 0, final: 0 }

    const early = await readWidth(page, target, true)
    await settle(page)

    return { error: null, before, early, final: await readWidth(page, target) }
  })

  if (result.error !== null) {
    failures.push(`reduced motion: ${result.error}`)

    return 'reduced motion ✗'
  }

  // Start and end equal would pass the check below while proving nothing.
  if (Math.abs(result.final - result.before) <= SAME) {
    failures.push(`reduced motion: the toggle did not change the column (${result.before}px)`)

    return 'reduced motion ✗'
  }

  const isInstant = Math.abs(result.early - result.final) <= SAME

  if (!isInstant) failures.push('reduced motion: the column still animates (two frames after the click it had not reached its final width)')

  return `reduced motion ${isInstant ? '✓' : '✗'}`
}

// Records the column's width on every frame from the very start of the next load.
const recordWidths = (column: string) => {
  const widths: number[] = []
  Object.assign(globalThis, { __sbWidths: widths })

  const sample = () => {
    const matches = [...document.querySelectorAll(column)].filter((el) => el.closest('dialog:not([open])') === null)
    const el = matches.find((node) => node.checkVisibility()) ?? matches[0] ?? null

    if (el !== null) widths.push(Math.round(el.getBoundingClientRect().width * 10) / 10)

    if (widths.length < 30 && performance.now() < 5000) requestAnimationFrame(sample)
  }

  requestAnimationFrame(sample)
}

// Defined in the page by recordWidths; exists only there.
declare global {
  var __sbWidths: number[] | undefined
}

const isNumberList = (value: unknown): value is number[] => Array.isArray(value) && value.every((item) => typeof item === 'number')

const collectWidths = async (page: Page, expectAbsent: boolean): Promise<number[]> => {
  const raw = await page.evaluate(
    (allowEmpty) =>
      new Promise<number[]>((done) => {
        const widths = globalThis.__sbWidths ?? []
        let frames = 0

        const wait = () => {
          frames += 1

          if (widths.length >= 30 || (allowEmpty && frames >= 30) || performance.now() > 5000) {
            done(widths)

            return
          }

          requestAnimationFrame(wait)
        }

        wait()
      }),
    expectAbsent,
  )

  return isNumberList(raw) ? raw : []
}

// What a reload did to a column that was closed before it.
export const judgeReload = (closed: number, widths: number[]) => {
  const final = widths.at(-1)

  // A column removed from the page on close is 0 wide, and staying absent after the reload keeps that state.
  if (final === undefined) return closed <= SAME ? null : 'the column did not come back within 5s'

  if (Math.abs(final - closed) > SAME) return `the state is forgotten: ${final}px instead of ${closed}px (collapse.md, "Remembering the state"; --no-persist if that is on purpose)`

  const moved = widths.find((width) => Math.abs(width - final) > SAME)

  if (moved !== undefined) return `the first frames show ${moved}px, then it moves to ${final}px: apply the saved state before the first paint`

  return null
}

// Close, reload, and watch the width from the first frame of the new load.
export const runPersist = async (session: Session, failures: string[]) => {
  const { toggle, columns, shouldPersist, selectors } = session.options

  if (toggle === null) return 'reload: skipped (no --toggle)'

  if (!shouldPersist) return 'reload: skipped (--no-persist)'

  const problem = await withPage(session, { row: null, settings: {} }, async (page) => {
    const target = await findTarget(page, columns)

    if (target === null) return NO_COLUMN

    const open = await readWidth(page, target)
    const clickError = await clickToggle(page, toggle)

    if (clickError !== null) return clickError

    await settle(page)
    const closed = await readWidth(page, target)

    if (Math.abs(closed - open) <= SAME) return `the toggle did not change the column (${open}px), so a reload proves nothing`

    await page.addInitScript(recordWidths, target)
    await page.reload({ waitUntil: 'load' })
    await waitForShell(page, selectors)

    return judgeReload(closed, await collectWidths(page, closed <= SAME))
  })

  if (problem !== null) failures.push(`reload: ${problem}`)

  return `reload ${problem === null ? '✓' : '✗'}`
}

const pressAndRead = async (page: Page, keys: string, target: string) => {
  await page.keyboard.press(keys)
  await settle(page)

  return readWidth(page, target)
}

const readExpanded = async (page: Page, toggle: string | null): Promise<string | null> => {
  const raw = await page.evaluate(
    (selector) => (selector === null ? null : ([...document.querySelectorAll(selector)].find((el) => el.checkVisibility())?.getAttribute('aria-expanded') ?? null)),
    toggle,
  )

  return typeof raw === 'string' ? raw : null
}

// The shortcut toggles the same state as the button, and a second press undoes it.
export const runShortcut = async (session: Session, failures: string[]) => {
  const { shortcut, columns, toggle } = session.options

  if (shortcut === null) return null

  const problems = await withPage(session, { row: null, settings: {} }, async (page) => {
    const target = await findTarget(page, columns)

    if (target === null) return [NO_COLUMN]

    const before = await readWidth(page, target)
    const closed = await pressAndRead(page, shortcut, target)

    if (Math.abs(closed - before) <= SAME) return [`${shortcut} did not change the column (${before}px)`]

    const expanded = await readExpanded(page, toggle)
    const back = await pressAndRead(page, shortcut, target)
    const found: string[] = []

    if (expanded === 'true') found.push(`after ${shortcut} the toggle still says aria-expanded="true"`)

    if (Math.abs(back - before) > SAME) found.push(`a second ${shortcut} left the column at ${back}px instead of ${before}px`)

    return found
  })

  for (const problem of problems) failures.push(`shortcut: ${problem}`)

  return `shortcut ${problems.length === 0 ? '✓' : '✗'}`
}

// The pointer goes to the main view's bottom corner (the left one right-to-left) and focus is
// dropped, so no hover, tooltip or focus ring ends up in the picture. animations: 'disabled'
// finishes what is left.
export const shoot = async (page: Page, path: string, view: { width: number; height: number; isRtl: boolean }) => {
  await page.mouse.move(view.isRtl ? 0 : view.width - 1, view.height - 1)
  await page.evaluate(() => {
    const active = document.activeElement

    if (active instanceof HTMLElement) active.blur()
  }, null)
  await settle(page)
  await page.screenshot({ path, animations: 'disabled', caret: 'hide' })
}

export const runShots = async (session: Session) => {
  const { shots, toggle, viewport, isRtl } = session.options

  if (shots === null) return []

  mkdirSync(shots, { recursive: true })

  return withPage(session, { row: null, settings: { deviceScaleFactor: 2 } }, async (page) => {
    await shoot(page, join(shots, 'open.png'), { ...viewport, isRtl })

    if (toggle === null) return [`shots: ${join(shots, 'open.png')}`]

    const clickError = await clickToggle(page, toggle)

    if (clickError !== null) return [`shots: closed state skipped, ${clickError}`]

    await shoot(page, join(shots, 'closed.png'), { ...viewport, isRtl })

    return [`shots: ${join(shots, 'open.png')}, ${join(shots, 'closed.png')}`]
  })
}

// Loads Playwright from the project, opens pages and injects the snippets of measure.md.

import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { stripVTControlCharacters } from 'node:util'

import type { Options } from './measure-options.ts'

type PageEvent = { type: () => string; text: () => string; message: string }
type Locator = {
  click: (settings: { timeout: number }) => Promise<void>
  waitFor: (settings: { state: 'visible'; timeout: number }) => Promise<void>
  filter: (settings: { visible: boolean }) => Locator
  first: () => Locator
}

export type Page = {
  goto: (url: string, settings: { waitUntil: 'load' }) => Promise<unknown>
  locator: (selector: string) => Locator
  mouse: { move: (x: number, y: number) => Promise<void>; click: (x: number, y: number) => Promise<void> }
  keyboard: { press: (key: string) => Promise<void> }
  addInitScript: <A>(fn: (arg: A) => void, arg: A) => Promise<void>
  reload: (settings: { waitUntil: 'load' }) => Promise<unknown>
  addStyleTag: (tag: { content: string }) => Promise<unknown>
  addScriptTag: (tag: { content: string }) => Promise<unknown>
  evaluate: <R, A>(fn: (arg: A) => R | Promise<R>, arg: A) => Promise<R>
  waitForTimeout: (ms: number) => Promise<void>
  setDefaultTimeout: (ms: number) => void
  screenshot: (shot: { path: string; animations: 'disabled'; caret: 'hide' }) => Promise<unknown>
  on: (event: string, handler: (value: PageEvent) => void) => void
}
type Context = { newPage: () => Promise<Page>; close: () => Promise<void> }
export type Browser = { newContext: (settings: object) => Promise<Context>; close: () => Promise<void> }
type Chromium = { launch: (settings?: object) => Promise<Browser> }

export type Session = { browser: Browser; options: Options; source: string; errors: string[] }
export type Measure = { pass?: boolean; failures?: string[]; error?: string }

// Defined in the page by the snippets of measure.md; they exist only there.
declare global {
  var measureSidebar: () => Measure
}

// Runs measureSidebar from measure.md in the page.
export const measure = (page: Page) =>
  page.evaluate(() => globalThis.measureSidebar(), null)

// The first line of an error, which is the part a person needs.
export const firstLine = (error: unknown) => (error instanceof Error ? error.message : String(error)).split('\n')[0] ?? ''

// The js blocks of measure.md, with the selectors open to overrides and the functions made global.
// Each block is found by what it defines, so new examples in the file never shift them.
// Line endings are normalised: an editor on Windows may save the file with CRLF.
const readMeasureDoc = () => readFileSync(new URL('../references/measure.md', import.meta.url), 'utf8').replaceAll('\r\n', '\n')

// The keys --set and --selectors may override: those of the SELECTORS object in measure.md.
export const readSelectorKeys = () => {
  const block = /const SELECTORS = \{([\s\S]*?)\n\}/.exec(readMeasureDoc())?.[1] ?? ''

  return [...block.matchAll(/^\s+(\w+):/gm)].map((match) => match[1] ?? '')
}

export const loadSnippets = () => {
  const markdown = readMeasureDoc()
  const blocks = [...markdown.matchAll(/```js\n([\s\S]*?)```/g)].map((match) => match[1] ?? '')

  const find = (name: string) => blocks.find((block) => block.includes(`const ${name} = `))

  const [snippet, tracker, map] = [find('measureSidebar'), find('armCollapseTracker'), find('mapSidebar')]

  if (snippet === undefined || tracker === undefined || map === undefined) throw new Error('measure.md has lost one of its js blocks')

  const selectors = /const SELECTORS = (\{[\s\S]*?\n\})/

  if (!selectors.test(snippet)) throw new Error('measure.md has lost its SELECTORS object')


  const open = snippet
    .replace(selectors, 'const SELECTORS = Object.assign($1, globalThis.__sbSelectors ?? {})')
    .replace(/measureSidebar\(\)\s*$/, '')
  const globals = ['SELECTORS', 'measureSidebar', 'armCollapseTracker', 'trackCollapse', 'mapSidebar'].map((name) => `globalThis.${name} = ${name}`)

  return [open, tracker, map, ...globals].join('\n')
}

const resolveFrom = (require: NodeJS.Require, name: string) => {
  try {
    return require.resolve(name)
  } catch {
    return null
  }
}

// A CommonJS entry may expose its exports only on default.
const pickChromium = (loaded: unknown): Chromium | null => {
  if (typeof loaded !== 'object' || loaded === null) return null

  const named = (loaded as { chromium?: Chromium }).chromium

  if (named !== undefined) return named

  return (loaded as { default?: { chromium?: Chromium } }).default?.chromium ?? null
}

// Playwright comes from the project being measured, never from the skill's folder.
export const loadChromium = async () => {
  const require = createRequire(join(process.cwd(), 'package.json'))

  for (const name of ['playwright', 'playwright-core', '@playwright/test']) {
    const path = resolveFrom(require, name)

    if (path === null) continue


    const loaded: unknown = await import(pathToFileURL(path).href)
    const chromium = pickChromium(loaded)

    if (chromium !== null) return chromium
  }

  return null
}

// Playwright's own Chromium first, then an installed Chrome or Edge. The last error explains a total failure.
export const launch = async (chromium: Chromium, executablePath: string | null) => {
  const tries: object[] = executablePath === null ? [{}, { channel: 'chrome' }, { channel: 'msedge' }] : [{ executablePath }]
  let lastError = ''

  for (const settings of tries) {
    const browser = await chromium.launch(settings).catch((error: unknown) => {
      lastError = firstLine(error)

      return null
    })

    if (browser !== null) return { browser, error: null }
  }

  return { browser: null, error: lastError }
}

// Waits for fonts, for finite animations already running, and for two frames:
// a condition, never a fixed delay. Infinite animations (spinners) are ignored.
export const settle = (page: Page) =>
  page.evaluate(async () => {
    await document.fonts.ready
    const running = document.getAnimations().filter((animation) => {
      const iterations = animation.effect?.getTiming().iterations ?? 1

      return animation.playState === 'running' && iterations !== Infinity
    })
    const limit = new Promise((done) => setTimeout(done, 3000))
    await Promise.race([Promise.allSettled(running.map((animation) => animation.finished)), limit])
    await new Promise(requestAnimationFrame)
    await new Promise(requestAnimationFrame)
  }, null)

// Playwright's call log names the cause ("<div> intercepts pointer events") below a generic timeout line.
const clickReason = (error: unknown) => {
  // The log is coloured for a terminal: drop the escape codes first.
  const message = stripVTControlCharacters(error instanceof Error ? error.message : String(error))
  const cause = message.split('\n').findLast((line) => /intercepts pointer events|not visible|not enabled|not stable|inert/.test(line))

  return cause?.replace(/^\s*-\s*/, '').trim() ?? firstLine(error)
}

// A real click: Playwright waits until the toggle is visible, stable, enabled and is the element
// under the pointer. A toggle covered by another element fails here instead of being clicked anyway.
export const clickToggle = async (page: Page, toggle: string) => {
  try {
    // The visible match: a selector may also match the copy in a closed drawer.
    await page.locator(toggle).filter({ visible: true }).first().click({ timeout: 5000 })

    return null
  } catch (error) {
    return `the toggle could not be clicked: ${clickReason(error)}`
  }
}

type PageSetup = { row: string | null; settings: object }

// Client-rendered apps draw the shell after load: wait for it, and let checkTokens report a missing one.
export const waitForShell = (page: Page, selectors: Record<string, string>) =>
  page.locator(selectors['shell'] ?? '.app-shell').waitFor({ state: 'visible', timeout: 10_000 }).catch(() => null)

// Set before the app's own scripts run, and again on every reload.
// The <html> element does not exist yet when an init script starts, so it waits for it.
const setRtl = () => {
  const root = (): Element | null => document.documentElement

  if (root() !== null) return root()?.setAttribute('dir', 'rtl')

  new MutationObserver((_, observer) => {
    if (root() === null) return

    root()?.setAttribute('dir', 'rtl')
    observer.disconnect()
  }).observe(document, { childList: true })
}

// One density for the whole page: every element gets it, whatever the app set.
const rowStyle = (row: string) => `:root, body, body * { --sb-row: ${row} !important; }`

// For a page loaded without a density: force one now, and let whatever it moves finish.
export const applyRow = async (page: Page, row: string) => {
  await page.addStyleTag({ content: rowStyle(row) })
  await settle(page)
}

const preparePage = async (session: Session, page: Page, row: string | null) => {
  const { options, source, errors } = session

  page.setDefaultTimeout(10_000)

  if (options.isRtl) await page.addInitScript(setRtl, null)

  page.on('pageerror', (error) => errors.push(`page error: ${error.message}`))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console error: ${message.text()}`)
  })
  await page.goto(options.url, { waitUntil: 'load' })
  await waitForShell(page, options.selectors)

  // --wait is the escape hatch for pages that keep changing with nothing to wait on.
  if (options.wait > 0) await page.waitForTimeout(options.wait)

  if (row !== null) await page.addStyleTag({ content: rowStyle(row) })

  await page.evaluate((selectors) => Object.assign(globalThis, { __sbSelectors: selectors }), options.selectors)
  await page.addScriptTag({ content: source })
  await settle(page)
}

// A fresh context per run keeps runs apart; it is always closed, even when the run throws.
export const withPage = async <T>(session: Session, setup: PageSetup, run: (page: Page) => Promise<T>) => {
  const { browser, options } = session
  const context = await browser.newContext({ viewport: options.viewport, bypassCSP: true, ...setup.settings })

  try {
    const page = await context.newPage()
    await preparePage(session, page, setup.row)

    return await run(page)
  } finally {
    await context.close()
  }
}

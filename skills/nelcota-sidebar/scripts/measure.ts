// Measures a sidebar, an app rail or a panel in a real browser with Playwright.
// Usage: node scripts/measure.ts <page> [options]   (or: bun scripts/measure.ts ...)
// Run it from the project folder: Playwright is loaded from that project.
// The checks are the snippets in references/measure.md, so the two never disagree.

import { existsSync } from 'node:fs'
import { resolve } from 'node:path'

import { clickToggle, firstLine, launch, loadChromium, loadSnippets, measure, readSelectorKeys, settle, withPage, type Measure, type Page, type Session } from './measure-browser.ts'
import { findBugs, type ToggleState } from './measure-bugs.ts'
import { runMap } from './measure-map.ts'
import { runMobile, runPhoneShots } from './measure-mobile.ts'
import { readOptions, USAGE } from './measure-options.ts'
import { runPersist, runReducedMotion, runShortcut, runShots, startsSlowly } from './measure-states.ts'

type Track = { maxDrift: number; maxJump: number; progressAfterOneFrame: string; changed?: boolean; error?: string }

// Defined in the page by the snippets of measure.md; they exist only there.
declare global {
  var armCollapseTracker: (toggle?: string, column?: string) => void
  var collapseTracker: Promise<Track>
}

const DENSITIES = ['1.75rem', '2rem', '2.5rem']
const COLUMNS = '.sidebar, .rail, .panel'

// Arm the tracker in the page, click like a user, then collect what the tracker saw.
const track = async (page: Page, toggle: string, column: string): Promise<Track> => {
  await page.evaluate(
    ([t, c]) => globalThis.armCollapseTracker(t, c),
    [toggle, column],
  )
  const clickError = await clickToggle(page, toggle)

  if (clickError !== null) return { maxDrift: 0, maxJump: 0, progressAfterOneFrame: '', error: clickError }

  const result = await page.evaluate(() => globalThis.collapseTracker, null)
  await settle(page)

  return result
}

const report = (label: string, result: Measure, failures: string[]) => {
  if (result.error !== undefined) {
    failures.push(`${label}: ${result.error}`)

    return `${label} ✗`
  }

  for (const failure of result.failures ?? []) failures.push(`${label}: ${failure}`)

  return `${label} ${result.pass === true ? '✓' : '✗'}`
}

const reportTrack = (label: string, result: Track, failures: string[]) => {
  if (result.error !== undefined) {
    failures.push(`${label}: ${result.error}`)

    return `${label} ✗`
  }

  const moved = result.maxDrift > 0.5 || result.maxJump > 0.5
  const slow = startsSlowly(result.progressAfterOneFrame)

  if (moved) failures.push(`${label}: icons moved during the animation (sideways ${result.maxDrift}px, up or down ${result.maxJump}px)`)

  if (slow) failures.push(`${label}: the width starts slowly (${result.progressAfterOneFrame}): an ease-in or ease-in-out instead of the curve in collapse.md`)

  // A column that keeps its width (a rail beside its panel) is not a failure on its own: runToggles judges that.
  const mark = result.changed === false ? '–' : '✓'

  return `${label} ${moved || slow ? '✗' : mark} (${result.progressAfterOneFrame})`
}

type Cycle = { page: Page; toggle: string; columns: string; failures: string[] }

const reportBugs = async (cycle: Cycle, state: ToggleState) => {
  const bugs = await findBugs(cycle.page, { toggle: cycle.toggle, columns: cycle.columns, state })

  for (const bug of bugs) cycle.failures.push(`${state}: ${bug}`)

  return `${state} behaviour ${bugs.length > 0 ? '✗' : '✓'}`
}

// One column: close, measure the closed state (first column only), check behaviour, reopen.
const runCycle = async (cycle: Cycle, column: string, isFirst: boolean) => {
  const { page, toggle, failures } = cycle
  const closing = await track(page, toggle, column)
  const parts = [reportTrack(`close ${column}`, closing, failures)]
  const changed = closing.changed === true

  // Nothing closed, so nothing after this would say anything new.
  if (closing.error !== undefined) return { parts, changed }

  if (isFirst) parts.push(report('closed', await measure(page), failures))

  parts.push(await reportBugs(cycle, 'closed'))
  parts.push(reportTrack(`reopen ${column}`, await track(page, toggle, column), failures))
  parts.push(await reportBugs(cycle, 'reopened'))

  return { parts, changed }
}

// The columns to follow that exist on this page. Columns the user named must all exist.
const findColumns = async (session: Session, page: Page, failures: string[]) => {
  const { columns, hasOwnColumns } = session.options
  const found = await page.evaluate((wanted) => wanted.filter((column) => document.querySelector(column) !== null), columns)
  const missing = columns.filter((column) => !found.includes(column))

  if (hasOwnColumns && missing.length > 0) failures.push(`column not found: ${missing.join(', ')}`)

  if (found.length === 0) failures.push(`no column to follow while toggling: pass --column <selector>`)

  return found
}

const runToggles = async (session: Session, page: Page, failures: string[]) => {
  const { toggle, selectors } = session.options

  if (toggle === null) return []

  const found = await findColumns(session, page, failures)
  const cycle = { page, toggle, columns: selectors['columns'] ?? COLUMNS, failures }
  const parts: string[] = []
  let hasChanged = false

  for (const [index, column] of found.entries()) {
    const result = await runCycle(cycle, column, index === 0)
    parts.push(...result.parts)
    hasChanged = hasChanged || result.changed
  }

  // A rail keeps its width while its panel closes, but some column has to move.
  if (found.length > 0 && !hasChanged) failures.push(`the toggle changed no column's width (${found.join(', ')}): check --toggle and the closed rule`)

  return parts
}

const runDensity = (session: Session, row: string, all: string[]) =>
  withPage(session, { row, settings: {} }, async (page) => {
    const failures: string[] = []
    const cycle = { page, toggle: session.options.toggle ?? '', columns: session.options.selectors['columns'] ?? COLUMNS, failures }
    const parts = [report('open', await measure(page), failures), await reportBugs(cycle, 'loaded'), ...(await runToggles(session, page, failures))]

    all.push(...failures.map((failure) => `--sb-row ${row} · ${failure}`))

    return `--sb-row ${row}: ${parts.join('  ')}`
  })

// The page has to use the skill's tokens before anything can be measured against them.
const checkTokens = (session: Session) =>
  withPage(session, { row: null, settings: {} }, (page) =>
    page.evaluate((shellSelector) => {
      const shell = document.querySelector(shellSelector)

      if (shell === null) return `no element matches the shell selector "${shellSelector}" (pass --set shell=<selector>, or run --map on a sidebar without tokens)`

      if (getComputedStyle(shell).getPropertyValue('--sb-row').trim() === '') {
        return 'the shell has no --sb-row token: run --map, then apply the tokens from SKILL.md (workflow step 2)'
      }

      return null
    }, session.options.selectors['shell'] ?? '.app-shell'),
  )

const measureAll = async (session: Session) => {
  const failures: string[] = []
  const lines: string[] = []
  const tokenProblem = await checkTokens(session)

  if (tokenProblem !== null) return { lines: [`Cannot measure: ${tokenProblem}`], problems: [tokenProblem], code: 2 }


  for (const row of DENSITIES) lines.push(await runDensity(session, row, failures))

  lines.push(await runReducedMotion(session, failures), await runPersist(session, failures))
  lines.push(...[await runShortcut(session, failures)].filter((part) => part !== null))
  lines.push(await runMobile(session, failures))
  lines.push(...(await runShots(session)), ...(await runPhoneShots(session)))

  const problems = [...new Set([...failures, ...session.errors])]
  lines.push(problems.length === 0 ? 'PASS' : `FAIL\n- ${problems.join('\n- ')}`)

  return { lines, problems, code: problems.length === 0 ? 0 : 1 }
}

const NO_PLAYWRIGHT = `Playwright not found in this project. Install it, then run again:
  npm i -D playwright && npx playwright install chromium
  (or: bun add -d playwright && bunx playwright install chromium)`

const startBrowser = async (browserPath: string | null) => {
  const chromium = await loadChromium()

  if (chromium === null) return { browser: null, error: NO_PLAYWRIGHT }

  const { browser, error } = await launch(chromium, browserPath)

  if (browser === null) return { browser: null, error: `No browser could be started (${error}).\nRun: npx playwright install chromium, or pass --browser <path to chrome>` }

  return { browser, error: null }
}

const main = async (args: string[]) => {
  if (args.includes('--help') || args.includes('-h')) {
    console.log(USAGE)

    return 0
  }

  const { options, error } = readOptions(args, { isFile: (file) => existsSync(file), absolute: (file) => resolve(file) })

  if (options === null) {
    console.log(`${error}\n\n${USAGE}`)

    return 2
  }

  const known = readSelectorKeys()
  const unknown = Object.keys(options.selectors).filter((key) => !known.includes(key))

  if (unknown.length > 0) {
    console.log(`unknown selector key: ${unknown.join(', ')} (keys: ${known.join(', ')})`)

    return 2
  }

  const started = await startBrowser(options.browser)

  if (started.browser === null) {
    console.log(started.error)

    return 2
  }


  // The browser is closed whatever happens, so a failed run never leaves a Chromium behind.
  try {
    const session = { browser: started.browser, options, source: loadSnippets(), errors: [] }
    const { lines, code } = options.isMap ? await runMap(session) : await measureAll(session)
    console.log([`Measuring ${options.url}`, ...lines].join('\n'))

    return code
  } catch (runError) {
    console.log(`Could not measure ${options.url}: ${firstLine(runError)}\n(Is the dev server running, and does the page load in a browser?)`)

    return 2
  } finally {
    await started.browser.close()
  }
}

process.exitCode = await main(process.argv.slice(2))

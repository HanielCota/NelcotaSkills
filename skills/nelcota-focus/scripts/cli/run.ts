// Runs the audit: one browser session, every viewport, the Tab walk, the openers, the screenshot.

import { mkdirSync } from 'node:fs'
import { join } from 'node:path'

import type { OrderCause, StaticFinding } from '../probe/types.ts'
import { findBrowser, launchBrowser, listTargets, pickTarget, type Target } from '../kit/browser.ts'
import { connectCdp } from '../kit/cdp.ts'
import { fail, firstLine, isRecord, ok, type Result } from '../kit/result.ts'
import { groupFindings, type Observation } from './findings.ts'
import { backwardPairs, walkObservations, type OrderJump } from './observe.ts'
import { testOpeners } from './openers.ts'
import { openPage, type Page } from './page.ts'
import type { Plan, Viewport } from './plan.ts'
import { buildReport, failedRun, toRunReport, type Report, type RunReport } from './report.ts'
import { buildSnippet } from './snippet.ts'
import type { Stop, Walk } from './walk.ts'
import { walkBack, walkTabs } from './walk.ts'

type Session = { page: Page; url: string; close: () => Promise<void> }

// Screenshots stop at a few screens: a long feed would make an image nobody reads.
const MAX_SHOT_SCREENS = 4

const loadPage = async (page: Page, url: string) => {
  await page.navigate(url)
  await page.evaluate(buildSnippet())
}

const noTabMessage = (http: string, tab: string | null) => (tab === null ? `no tab to audit at ${http}` : `no tab whose URL contains "${tab}"`)

// The user's own tab is brought to the front, and given back at the end with its viewport and styles restored.
const drive = async (target: Target, attached: boolean, stop: () => Promise<void>) => {
  const cdp = await connectCdp(target.webSocketDebuggerUrl)
  const page = await openPage(cdp)

  if (attached) await cdp.send('Page.bringToFront')


  const close = async () => {
    if (attached) await page.reset().catch(() => undefined)

    cdp.close()
    await stop()
  }

  return { page, close }
}

const attach = async (http: string, plan: Plan, stop: () => Promise<void>, attached: boolean): Promise<Result<Session>> => {
  const target = pickTarget(await listTargets(http), plan.tab, attached ? plan.target : null)
  const url = plan.target ?? target?.url ?? null

  if (target === null || url === null) {
    await stop()

    return fail(noTabMessage(http, plan.tab))
  }

  return ok({ ...(await drive(target, attached, stop)), url })
}

const openSession = async (plan: Plan): Promise<Result<Session>> => {
  if (plan.cdp !== null) {
    const http = plan.cdp.replace(/\/+$/, '')
    const reachable = await fetch(`${http}/json/version`).then((response) => response.ok, () => false)

    if (!reachable) return fail(`nothing answers at ${http}: start Chrome with --remote-debugging-port=9222 and its own --user-data-dir`)


    return attach(http, plan, () => Promise.resolve(), true)
  }

  const executable = findBrowser(plan.browser)

  if (executable === null) return fail('no Chromium found: pass --browser <path>, set CHROME_PATH, or run "npx playwright install chromium"')


  const browser = await launchBrowser(executable, 'nelcota-focus-')

  return attach(browser.http, plan, browser.close, false).catch(async (error: unknown) => {
    await browser.close()

    throw error
  })
}

const STATIC_RULES = new Set(['unreachable', 'positive-tabindex'])

const isStatic = (value: unknown): value is StaticFinding => isRecord(value) && STATIC_RULES.has(String(value['rule'])) && typeof value['sel'] === 'string'

const isOrderCause = (value: unknown): value is OrderCause => isRecord(value) && typeof value['sel'] === 'string' && typeof value['decl'] === 'string'

const staticFindings = async (page: Page, scope: string): Promise<StaticFinding[]> => {
  const found = await page.evaluate(`globalThis.__focus.statics(${JSON.stringify(scope)})`)

  return Array.isArray(found) ? found.filter(isStatic) : []
}

const ringCauses = async (page: Page, stops: Stop[]) => {
  const causes = new Map<number, string | null>()

  for (const stop of stops.filter((entry) => entry.ring === 'none')) {
    const cause = await page.evaluate(`globalThis.__focus.ringCause(${String(stop.key)})`)

    causes.set(stop.key, typeof cause === 'string' ? cause : null)
  }

  return causes
}

const orderJumps = async (page: Page, stops: Stop[]): Promise<OrderJump[]> => {
  const jumps: OrderJump[] = []

  for (const pair of backwardPairs(stops)) {
    const cause = await page.evaluate(`globalThis.__focus.orderCause(${String(pair.from.key)}, ${String(pair.to.key)})`)

    if (isOrderCause(cause)) jumps.push({ ...pair, cause })
  }

  return jumps
}

type Shot = { walk: Walk; observations: Observation[]; statics: StaticFinding[]; path: string; height: number }

const drawShot = async (page: Page, shot: Shot) => {
  const flagged = new Set(shot.observations.map((observation) => observation.sel))
  const marks = shot.walk.stops.map((stop) => ({ n: stop.n, box: stop.mark, bad: flagged.has(stop.sel) }))
  const misses = shot.statics.map((entry) => entry.box)

  await page.evaluate(`window.scrollTo(0, 0); globalThis.__focus.draw(${JSON.stringify(marks)}, ${JSON.stringify(misses)})`)
  await page.screenshot(shot.path, MAX_SHOT_SCREENS * shot.height)
  await page.evaluate('globalThis.__focus.clear()')
}

const auditOne = async (session: Session, plan: Plan, viewport: Viewport): Promise<RunReport> => {
  const vp = `${String(viewport.width)}x${String(viewport.height)}`
  const { page, url } = session

  try {
    await page.setViewport(viewport.width, viewport.height)
    await loadPage(page, url)

    const statics = await staticFindings(page, plan.scope)
    const walk = await walkTabs(page, plan.maxStops)
    const fromStatics: Observation[] = statics.map((entry) => ({ rule: entry.rule, sel: entry.sel, cause: entry.cause }))
    const jumps = await orderJumps(page, walk.stops)
    const seen = [...fromStatics, ...walkObservations(walk, await ringCauses(page, walk.stops), jumps, await walkBack(page, walk))]
    const shot = plan.shots ? join(plan.out, `${viewport.name}.png`) : null

    if (shot !== null) await drawShot(page, { walk, observations: seen, statics, path: shot, height: viewport.height })

    const opened = plan.openers ? await testOpeners(page, () => loadPage(page, url), plan.opener) : []
    const report = toRunReport(viewport.name, vp, { stops: walk.stops.length, ending: walk.ending }, groupFindings([...seen, ...opened]))

    return shot === null ? report : { ...report, shot }
  } catch (error) {
    return failedRun(viewport.name, vp, firstLine(error))
  }
}

export type AuditResult = { ok: true; value: Report } | { ok: false; error: string }

export const runAudit = async (plan: Plan): Promise<AuditResult> => {
  mkdirSync(plan.out, { recursive: true })

  const session = await openSession(plan).catch((error: unknown) => fail<Session>(firstLine(error)))

  if (!session.ok) return { ok: false, error: session.error }


  const runs: RunReport[] = []

  try {
    for (const viewport of plan.viewports) runs.push(await auditOne(session.value, plan, viewport))
  } finally {
    await session.value.close()
  }

  return { ok: true, value: buildReport(plan.label, runs) }
}

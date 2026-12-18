// One browser tab for the whole audit: a launched full Chromium, or a tab of the user's Chrome; a local file served
// over HTTP; the guard that answers every write request; and the probe injected after each load.

import { findFullBrowser, launchBrowser, listTargets, pickTarget, type Target } from '../kit/browser.ts'
import { connectCdp } from '../kit/cdp.ts'
import { fail, firstLine, ok, type Result } from '../kit/result.ts'
import { serveLocal } from '../kit/serve.ts'
import { startGuard, type Guard } from './guard.ts'
import { openPage, type Page } from './page.ts'
import type { Plan } from './plan.ts'
import { buildSnippet } from './snippet.ts'

export type Session = { page: Page; guard: Guard; url: string; load: () => Promise<void>; close: () => Promise<void> }

type Stop = () => Promise<void>

const noTabMessage = (http: string, tab: string | null) => (tab === null ? `no tab to audit at ${http}` : `no tab whose URL contains "${tab}"`)

const servedUrl = async (plan: Plan): Promise<{ url: string | null; stop: Stop }> => {
  if (plan.target.local === null) return { url: plan.target.url, stop: () => Promise.resolve() }


  const served = await serveLocal(plan.target.local)

  return { url: served.url, stop: served.close }
}

// The user's own tab is brought to the front, and given back at the end with its viewport restored.
const drive = async (target: Target, url: string, attached: boolean, stop: Stop): Promise<Session> => {
  const cdp = await connectCdp(target.webSocketDebuggerUrl)
  const page = await openPage(cdp)
  const guard = await startGuard(cdp)

  if (attached) await cdp.send('Page.bringToFront')


  const load = async () => {
    await page.navigate(url)
    await page.evaluate(buildSnippet())
  }

  const close = async () => {
    await guard.stop()

    if (attached) await page.reset().catch(() => undefined)

    cdp.close()
    await stop()
  }

  return { page, guard, url, load, close }
}

const attach = async (http: string, plan: Plan, stop: Stop, attached: boolean): Promise<Result<Session>> => {
  const served = await servedUrl(plan)

  const stopAll = async () => {
    await served.stop()
    await stop()
  }

  const target = pickTarget(await listTargets(http), plan.tab, attached ? served.url : null)
  const url = served.url ?? target?.url ?? null

  if (target === null || url === null) {
    await stopAll()

    return fail(noTabMessage(http, plan.tab))
  }

  return ok(await drive(target, url, attached, stopAll))
}

const attachRunning = async (cdpUrl: string, plan: Plan): Promise<Result<Session>> => {
  const http = cdpUrl.replace(/\/+$/, '')
  const reachable = await fetch(`${http}/json/version`).then((response) => response.ok, () => false)

  if (!reachable) return fail(`nothing answers at ${http}: start Chrome with --remote-debugging-port=9222 and its own --user-data-dir`)


  return attach(http, plan, () => Promise.resolve(), true)
}

export const openSession = async (plan: Plan): Promise<Result<Session>> => {
  if (plan.cdp !== null) return attachRunning(plan.cdp, plan)


  const executable = findFullBrowser(plan.browser)

  if (executable === null) return fail('no full Chromium found (the headless shell has no autofill): pass --browser <path>, set CHROME_PATH, or run "npx playwright install chromium"')


  const browser = await launchBrowser(executable, 'nelcota-forms-')

  return attach(browser.http, plan, browser.close, false).catch(async (error: unknown) => {
    await browser.close()

    return fail<Session>(firstLine(error))
  })
}

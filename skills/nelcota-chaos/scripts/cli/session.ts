// One browser session for the whole audit: a headless Chromium launched here, or a new tab in a running Chrome
// (--cdp). The tab gets the network interceptor, the runtime watcher and the stylesheet index before any run.

import { closeTab, findBrowser, launchBrowser, listTargets, openTab, pickTarget, type Target } from '../kit/browser.ts'
import { connectCdp, type Cdp } from '../kit/cdp.ts'
import { installNetwork, type Network } from './network.ts'
import { openPage, type Page } from './page.ts'
import type { Plan } from './plan.ts'
import { fail, ok, type Result } from '../kit/result.ts'
import { createRuleCache, watchSheets, type RuleCache } from './rules.ts'
import { watchRuntime } from './runtime.ts'
import { serveLocal } from '../kit/serve.ts'
import { buildSnippet } from './snippet.ts'

export type Session = {
  page: Page
  cdp: Cdp
  network: Network
  runtime: ReturnType<typeof watchRuntime>
  sheets: ReturnType<typeof watchSheets>
  rules: RuleCache
  target: string
  ensureProbe: () => Promise<void>
  close: () => Promise<void>
}

type Opened = { target: Target; stop: () => Promise<void>; url: string | null }

const noBrowserMessage = (named: string | null) => {
  const path = named ?? process.env['CHROME_PATH'] ?? ''

  if (path !== '') return `no browser executable at ${path}`


  return 'no Chromium found: pass --browser <path>, set CHROME_PATH, or run "npx playwright install chromium"'
}

const launched = async (plan: Plan): Promise<Result<Opened>> => {
  const executable = findBrowser(plan.browser)

  if (executable === null) return fail(noBrowserMessage(plan.browser))


  const browser = await launchBrowser(executable, 'nelcota-chaos-')
  const target = pickTarget(await listTargets(browser.http), null, null)

  if (target === null) {
    await browser.close()

    return fail('the launched browser has no tab')
  }

  return ok({ target, url: null, stop: browser.close })
}

const isWebPage = (target: Target) => /^(?:https?|file):/i.test(target.url)

// The tab whose URL the audit repeats: the one --tab names, none when a URL was given, else the first open web page.
const sourceTab = async (plan: Plan, http: string): Promise<Result<Target | null>> => {
  if (plan.tab !== null) {
    const named = pickTarget(await listTargets(http), plan.tab, null)

    return named === null ? fail(`no tab whose URL contains "${plan.tab}"`) : ok(named)
  }

  if (plan.target !== null || plan.local !== null) return ok(null)


  const first = pickTarget((await listTargets(http)).filter(isWebPage), null, null)

  return first === null ? fail('no open tab to audit: give a URL, or --tab <text> naming the tab') : ok(first)
}

// The user's tab is never driven: the audit opens its own tab, which shares the profile's cookies.
const attached = async (plan: Plan, http: string): Promise<Result<Opened>> => {
  const reachable = await fetch(`${http}/json/version`).then((response) => response.ok, () => false)

  if (!reachable) return fail(`nothing answers at ${http}: start Chrome with --remote-debugging-port=9222 and its own --user-data-dir`)


  const source = await sourceTab(plan, http)

  if (!source.ok) return fail(source.error)


  const target = await openTab(http)

  if (target === null) return fail(`${http} did not open a new tab (PUT /json/new)`)


  return ok({ target, url: source.value?.url ?? null, stop: () => closeTab(http, target) })
}

const targetUrl = async (plan: Plan, opened: Opened) => {
  if (plan.local !== null) return serveLocal(plan.local)


  return { url: plan.target ?? opened.url ?? 'about:blank', close: () => Promise.resolve() }
}

export const openSession = async (plan: Plan): Promise<Result<Session>> => {
  const opened = plan.cdp === null ? await launched(plan) : await attached(plan, plan.cdp.replace(/\/+$/, ''))

  if (!opened.ok) return fail(opened.error)


  try {
    const cdp = await connectCdp(opened.value.target.webSocketDebuggerUrl)
    const sheets = watchSheets(cdp)
    const runtime = watchRuntime(cdp)
    const page = await openPage(cdp)
    const network = await installNetwork(cdp, { seed: plan.seed, allowWrites: plan.allowWrites })
    const served = await targetUrl(plan, opened.value)

    const close = async () => {
      cdp.close()
      await opened.value.stop()
      await served.close()
    }

    const snippet = buildSnippet()

    // Every new document of the tab gets the probe before its own scripts run, once per navigation, not per run.
    // Frames are left alone: the audit measures the top document only.
    await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: `if (globalThis === globalThis.top) ${snippet}` })

    // A document the injection missed (one already open) still gets it before a measurement.
    const ensureProbe = async () => {
      if ((await page.evaluate('typeof globalThis.__chaos === "object"')) !== true) await page.evaluate(snippet)
    }

    return ok({ page, cdp, network, runtime, sheets, rules: createRuleCache(), target: served.url, ensureProbe, close })
  } catch (error) {
    await opened.value.stop()

    throw error
  }
}

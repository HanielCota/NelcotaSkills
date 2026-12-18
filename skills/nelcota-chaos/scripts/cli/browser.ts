// Finds a Chromium on this machine and starts it headless, or attaches to one already running (--cdp).
// Order: --browser, CHROME_PATH, Playwright's browser cache (newest first), then Chrome, Edge or Chromium installs.
// Against a running Chrome the audit opens its own tab (same cookies, so still signed in) and closes it at the end.

import { spawn, type ChildProcess } from 'node:child_process'
import { existsSync, globSync, mkdtempSync, readdirSync, statSync } from 'node:fs'
import { rm } from 'node:fs/promises'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'

import { isRecord } from '../kit/result.ts'

export type Target = { url: string; type: string; webSocketDebuggerUrl: string }
export type Launched = { http: string; close: () => void }

// Chrome prints its DevTools address on start. Its first start on a cold machine (a CI runner, a slow disk)
// has taken over 20 s, so the wait is long; a browser that never starts still fails with a clear message.
const LAUNCH_TIMEOUT = 60_000

const playwrightCache = () => {
  const custom = process.env['PLAYWRIGHT_BROWSERS_PATH']

  if (custom !== undefined && custom !== '' && custom !== '0') return custom

  if (process.platform === 'win32') return join(process.env['LOCALAPPDATA'] ?? join(homedir(), 'AppData', 'Local'), 'ms-playwright')

  if (process.platform === 'darwin') return join(homedir(), 'Library', 'Caches', 'ms-playwright')


  return join(homedir(), '.cache', 'ms-playwright')
}

// The executables inside each Playwright browser folder, for every platform and layout.
const PLAYWRIGHT_EXECUTABLES = [
  'chromium_headless_shell-*/chrome-headless-shell-*/chrome-headless-shell.exe',
  'chromium_headless_shell-*/chrome-headless-shell-*/chrome-headless-shell',
  'chromium-*/chrome-win*/chrome.exe',
  'chromium-*/chrome-linux*/chrome',
  'chromium-*/chrome-mac*/Chromium.app/Contents/MacOS/Chromium',
  'chromium-*/chrome-mac*/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing',
]

const revision = (path: string) => Number(/-(\d+)[\\/]/.exec(path)?.[1] ?? 0)

const playwrightBrowsers = () => {
  const cache = playwrightCache()

  if (!existsSync(cache)) return []


  return PLAYWRIGHT_EXECUTABLES.flatMap((pattern) => globSync(pattern, { cwd: cache }))
    .sort((a, b) => revision(b) - revision(a))
    .map((file) => join(cache, file))
}

const linuxDirs = () => {
  const fromPath = (process.env['PATH'] ?? '').split(':').filter((dir) => dir !== '')

  return [...new Set([...fromPath, '/usr/bin', '/usr/local/bin', '/snap/bin'])]
}

const systemBrowsers = () => {
  if (process.platform === 'win32') {
    const roots = [process.env['PROGRAMFILES'], process.env['PROGRAMFILES(X86)'], process.env['LOCALAPPDATA']].filter((root) => root !== undefined)

    return roots.flatMap((root) => [join(root, 'Google', 'Chrome', 'Application', 'chrome.exe'), join(root, 'Microsoft', 'Edge', 'Application', 'msedge.exe')])
  }

  if (process.platform === 'darwin') {
    const apps = ['Google Chrome.app/Contents/MacOS/Google Chrome', 'Microsoft Edge.app/Contents/MacOS/Microsoft Edge', 'Chromium.app/Contents/MacOS/Chromium']

    return ['/Applications', join(homedir(), 'Applications')].flatMap((root) => apps.map((app) => join(root, app)))
  }

  const names = ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge']

  return linuxDirs().flatMap((root) => names.map((name) => join(root, name)))
}

// A folder such as "Google Chrome.app" is not the executable inside it.
const isFile = (path: string) => existsSync(path) && statSync(path).isFile()

// A browser the user named must exist: falling back to another one would audit with a browser they did not choose.
export const findBrowser = (explicit: string | null): string | null => {
  const named = explicit ?? process.env['CHROME_PATH'] ?? ''

  if (named !== '') return isFile(named) ? named : null


  return [...playwrightBrowsers(), ...systemBrowsers()].find(isFile) ?? null
}

const LAUNCH_FLAGS = [
  '--headless',
  '--remote-debugging-port=0',
  '--no-first-run',
  '--no-default-browser-check',
  '--disable-extensions',
  '--hide-scrollbars',
  '--mute-audio',
  '--force-color-profile=srgb',
]

const waitForDevTools = (child: ChildProcess) =>
  new Promise<string>((resolve, reject) => {
    let output = ''
    const timer = setTimeout(() => reject(new Error('the browser did not open its DevTools port in time')), LAUNCH_TIMEOUT)

    child.stderr?.on('data', (chunk: Buffer) => {
      output += chunk.toString()

      const match = /DevTools listening on ws:\/\/([^/\s]+)\//.exec(output)

      if (match === null) return

      clearTimeout(timer)
      resolve(`http://${match[1] ?? ''}`)
    })
    child.once('error', (error) => {
      clearTimeout(timer)
      reject(new Error(`cannot start the browser: ${error.message}`))
    })
    child.once('exit', (code) => {
      clearTimeout(timer)
      reject(new Error(`the browser exited with code ${String(code)} before opening DevTools`))
    })
  })

const PROFILE_PREFIX = 'nelcota-chaos-'
const STALE_PROFILE = 60 * 60 * 1000

const launchFlags = () => {
  const isRoot = process.platform === 'linux' && typeof process.getuid === 'function' && process.getuid() === 0

  return isRoot ? [...LAUNCH_FLAGS, '--no-sandbox'] : LAUNCH_FLAGS
}

const activeClosers = new Set<() => void>()
const signals = { bound: false }

const bindSignals = () => {
  if (signals.bound) return

  signals.bound = true

  for (const signal of ['SIGINT', 'SIGTERM'] as const) {
    process.on(signal, () => {
      for (const stop of activeClosers) stop()

      process.exit(signal === 'SIGINT' ? 130 : 143)
    })
  }
}

const isStale = (path: string) => {
  try {
    const info = statSync(path, { throwIfNoEntry: false })

    return info !== undefined && Date.now() - info.mtimeMs > STALE_PROFILE
  } catch {
    return false
  }
}

// Profiles Windows kept locked when an earlier run ended; an hour later nothing uses them.
const removeStaleProfiles = () => {
  const root = tmpdir()
  let entries: string[] = []

  try {
    entries = readdirSync(root)
  } catch {
    return
  }

  const stale = entries.filter((name) => name.startsWith(PROFILE_PREFIX) && isStale(join(root, name)))

  for (const name of stale) void rm(join(root, name), { recursive: true, force: true }).catch(() => undefined)
}

export const launchBrowser = async (executable: string): Promise<Launched> => {
  removeStaleProfiles()
  bindSignals()

  const profile = mkdtempSync(join(tmpdir(), PROFILE_PREFIX))
  const child = spawn(executable, [...launchFlags(), `--user-data-dir=${profile}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] })

  // Windows keeps the profile locked for a moment after the kill; a leftover temp folder is harmless.
  const removeProfile = () => rm(profile, { recursive: true, force: true, maxRetries: 5 }).catch(() => undefined)

  const state = { closed: false }

  const close = () => {
    if (state.closed) return

    state.closed = true
    activeClosers.delete(close)
    child.once('exit', () => void removeProfile())
    child.kill()
  }

  activeClosers.add(close)

  try {
    return { http: await waitForDevTools(child), close }
  } catch (error) {
    close()

    throw error
  }
}

const isTarget = (value: unknown): value is Target =>
  isRecord(value) && typeof value['url'] === 'string' && typeof value['type'] === 'string' && typeof value['webSocketDebuggerUrl'] === 'string'

export const listTargets = async (http: string): Promise<Target[]> => {
  const response = await fetch(`${http}/json/list`)
  const body: unknown = await response.json()

  return Array.isArray(body) ? body.filter(isTarget) : []
}

const isUserPage = (target: Target) => target.type === 'page' && !/^(?:devtools|chrome-extension|chrome):\/\//.test(target.url)

const hostOf = (url: string | null) => {
  if (url === null || !URL.canParse(url)) return null


  const { host } = new URL(url)

  return host === '' ? null : host
}

const withoutHash = (url: string) => url.split('#')[0] ?? url

// Same host for web pages; the same file for file:// pages, which have no host.
const isSamePlace = (open: string, wanted: string) => {
  const host = hostOf(wanted)

  return host === null ? withoutHash(open) === withoutHash(wanted) : hostOf(open) === host
}

// The tab whose URL contains --tab, else the one on the audited URL's host. Without a URL, the first page.
// A URL with no tab on its host picks none: navigating some other tab of the user's would lose their work.
export const pickTarget = (targets: Target[], tab: string | null, url: string | null): Target | null => {
  const pages = targets.filter(isUserPage)

  if (tab !== null) return pages.find((target) => target.url.includes(tab)) ?? null


  if (url === null) return pages[0] ?? null


  return pages.find((target) => isSamePlace(target.url, url)) ?? null
}

// A new tab in the user's browser: it shares the profile's cookies, so a signed-in app stays signed in,
// and the chaos never touches a tab the user is working in.
export const openTab = async (http: string): Promise<Target | null> => {
  const response = await fetch(`${http}/json/new?about:blank`, { method: 'PUT' })
  const body: unknown = response.ok ? await response.json() : null

  return isTarget(body) ? body : null
}

export const closeTab = async (http: string, target: Target) => {
  const id = /\/devtools\/page\/([^/?#]+)/.exec(target.webSocketDebuggerUrl)?.[1]

  if (id === undefined) return


  await fetch(`${http}/json/close/${id}`).catch(() => undefined)
}

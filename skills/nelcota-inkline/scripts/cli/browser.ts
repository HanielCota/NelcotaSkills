// Finds a Chromium on this machine and starts it headless, or attaches to one already running (--cdp).
// Order: --browser, CHROME_PATH, Playwright's browser cache (newest first), then Chrome, Edge or Chromium installs.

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


  return PLAYWRIGHT_EXECUTABLES.flatMap((pattern) => globSync(pattern, { cwd: cache }).map((file) => join(cache, file))).sort((a, b) => revision(b) - revision(a))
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

  const names = ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge', 'microsoft-edge-stable']
  const pathDirs = (process.env['PATH'] ?? '').split(':').filter((dir) => dir !== '')
  const dirs = [...new Set([...pathDirs, '/usr/bin', '/usr/local/bin', '/snap/bin', '/opt/google/chrome'])]

  return dirs.flatMap((root) => names.map((name) => join(root, name)))
}

// A folder such as "Google Chrome.app" is not the executable inside it.
const isFile = (path: string) => {
  try {
    return statSync(path, { throwIfNoEntry: false })?.isFile() === true
  } catch {
    return false
  }
}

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

const launchFlags = () => {
  const isLinuxRoot = process.platform === 'linux' && typeof process.getuid === 'function' && process.getuid() === 0

  return isLinuxRoot ? [...LAUNCH_FLAGS, '--no-sandbox'] : LAUNCH_FLAGS
}

const PROFILE_PREFIX = 'inkline-profile-'
const STALE_PROFILE = 60 * 60 * 1000

const isStaleProfile = (root: string, name: string) => {
  if (!name.startsWith(PROFILE_PREFIX)) return false


  try {
    const info = statSync(join(root, name), { throwIfNoEntry: false })

    return info !== undefined && Date.now() - info.mtimeMs > STALE_PROFILE
  } catch {
    return false
  }
}

const listEntries = (root: string) => {
  try {
    return readdirSync(root)
  } catch {
    return []
  }
}

// Profiles Windows kept locked when an earlier run ended; an hour later nothing uses them.
const removeStaleProfiles = () => {
  const root = tmpdir()
  const stale = listEntries(root).filter((name) => isStaleProfile(root, name))

  for (const name of stale) rm(join(root, name), { recursive: true, force: true }).catch(() => undefined)
}

export const launchBrowser = async (executable: string): Promise<Launched> => {
  removeStaleProfiles()

  const profile = mkdtempSync(join(tmpdir(), PROFILE_PREFIX))
  const child = spawn(executable, [...launchFlags(), `--user-data-dir=${profile}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] })
  const state = { closed: false }

  // Windows keeps the profile locked for a moment after the kill; a leftover temp folder is harmless.
  const removeProfile = () => {
    rm(profile, { recursive: true, force: true, maxRetries: 5 }).catch(() => undefined)
  }

  const stopChild = () => {
    if (state.closed) return

    state.closed = true

    if (child.exitCode !== null || child.signalCode !== null) {
      removeProfile()

      return
    }

    child.once('exit', removeProfile)
    child.kill()
  }

  const onSignal = (signal: NodeJS.Signals) => {
    stopChild()
    process.kill(process.pid, signal)
  }

  const close = () => {
    process.off('SIGINT', onSignal)
    process.off('SIGTERM', onSignal)
    stopChild()
  }

  process.once('SIGINT', onSignal)
  process.once('SIGTERM', onSignal)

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

// The browser's own pages (new tab, settings, extensions) in Chrome, Edge and the other Chromium builds.
const BROWSER_PAGE = /^(?:devtools|chrome-extension|chrome|edge|brave|opera|vivaldi|extension):\/\//

const isUserPage = (target: Target) => target.type === 'page' && !BROWSER_PAGE.test(target.url)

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

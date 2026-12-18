// Finds a Chromium executable and launches it headless with an isolated temp profile.
// Order: --browser, CHROME_PATH, Playwright's browser cache (newest first), then system Chrome/Edge/Chromium.

import { spawn, type ChildProcess } from 'node:child_process'
import { existsSync, globSync, mkdtempSync, readdirSync, statSync } from 'node:fs'
import { rm } from 'node:fs/promises'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'

export type LaunchedChrome = { wsUrl: string; close: () => Promise<void> }

// Chrome's first start on a cold machine (a CI runner, a slow disk) has taken over 20 s.
const LAUNCH_TIMEOUT = 60_000
const PROFILE_PREFIX = 'nelcota-sidebar-'
const STALE_PROFILE_MS = 60 * 60 * 1000

const PLAYWRIGHT_EXECUTABLES = [
  'chromium_headless_shell-*/chrome-headless-shell-*/chrome-headless-shell.exe',
  'chromium_headless_shell-*/chrome-headless-shell-*/chrome-headless-shell',
  'chromium-*/chrome-win*/chrome.exe',
  'chromium-*/chrome-linux*/chrome',
  'chromium-*/chrome-mac*/Chromium.app/Contents/MacOS/Chromium',
  'chromium-*/chrome-mac*/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing',
]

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

const playwrightCache = () => {
  const custom = process.env['PLAYWRIGHT_BROWSERS_PATH']

  if (custom !== undefined && custom !== '' && custom !== '0') return custom

  if (process.platform === 'win32') return join(process.env['LOCALAPPDATA'] ?? join(homedir(), 'AppData', 'Local'), 'ms-playwright')

  if (process.platform === 'darwin') return join(homedir(), 'Library', 'Caches', 'ms-playwright')

  return join(homedir(), '.cache', 'ms-playwright')
}

const revisionOf = (path: string) => Number(/-(\d+)[\\/]/.exec(path)?.[1] ?? 0)

const playwrightBrowsers = () => {
  const cache = playwrightCache()

  if (!existsSync(cache)) return []

  return PLAYWRIGHT_EXECUTABLES.flatMap((pattern) => globSync(pattern, { cwd: cache }).map((file) => join(cache, file))).toSorted(
    (a, b) => revisionOf(b) - revisionOf(a),
  )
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

  return ['/usr/bin', '/snap/bin'].flatMap((root) => names.map((name) => join(root, name)))
}

const isFile = (path: string) => {
  try {
    return existsSync(path) && statSync(path).isFile()
  } catch {
    return false
  }
}

export const findBrowser = (explicit: string | null): string | null => {
  const named = explicit ?? process.env['CHROME_PATH'] ?? ''

  if (named !== '') return isFile(named) ? named : null

  return [...playwrightBrowsers(), ...systemBrowsers()].find(isFile) ?? null
}

const isStaleEntry = (root: string, name: string) => {
  if (!name.startsWith(PROFILE_PREFIX)) return false

  try {
    return Date.now() - statSync(join(root, name)).mtimeMs > STALE_PROFILE_MS
  } catch {
    return false
  }
}

const readDirSafe = (root: string) => {
  try {
    return readdirSync(root)
  } catch {
    return []
  }
}

const removeStaleProfiles = () => {
  const root = tmpdir()
  const stale = readDirSafe(root).filter((name) => isStaleEntry(root, name))

  for (const name of stale) void rm(join(root, name), { recursive: true, force: true }).catch(() => undefined)
}

const waitForDevToolsWs = (child: ChildProcess) =>
  new Promise<string>((resolve, reject) => {
    let output = ''
    const timer = setTimeout(() => reject(new Error('the browser did not open its DevTools port in time')), LAUNCH_TIMEOUT)

    child.stderr?.on('data', (chunk: Buffer) => {
      output += chunk.toString()

      const match = /DevTools listening on (ws:\/\/[^\s]+)/.exec(output)

      if (match === null) return

      clearTimeout(timer)
      resolve(match[1] ?? '')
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

const isLinuxRoot = () => process.platform === 'linux' && typeof process.getuid === 'function' && process.getuid() === 0

const waitForExit = (child: ChildProcess) =>
  new Promise<void>((resolve) => {
    if (child.exitCode !== null || child.signalCode !== null) {
      resolve()

      return
    }

    const timer = setTimeout(resolve, 2000)

    child.once('exit', () => {
      clearTimeout(timer)
      resolve()
    })
  })

export const launchChrome = async (executable: string): Promise<LaunchedChrome> => {
  removeStaleProfiles()

  const profile = mkdtempSync(join(tmpdir(), PROFILE_PREFIX))
  const extra = isLinuxRoot() ? ['--no-sandbox'] : []
  const child = spawn(executable, [...LAUNCH_FLAGS, ...extra, `--user-data-dir=${profile}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] })
  let closed = false

  const removeProfile = () => rm(profile, { recursive: true, force: true, maxRetries: 5 }).catch(() => undefined)

  const close = async () => {
    if (closed) return

    closed = true
    process.off('SIGINT', onSignal)
    process.off('SIGTERM', onSignal)
    child.kill()
    await waitForExit(child)
    await removeProfile()
  }

  const onSignal = () => {
    close().then(
      () => process.exit(1),
      () => process.exit(1),
    )
  }

  process.once('SIGINT', onSignal)
  process.once('SIGTERM', onSignal)

  try {
    return { wsUrl: await waitForDevToolsWs(child), close }
  } catch (error) {
    await close()

    throw error
  }
}

// One browser tab driven over CDP: viewport, media, navigation, real input events and screenshots.

import { writeFileSync } from 'node:fs'

import type { Cdp } from './cdp.ts'
import { isRecord } from './result.ts'

export type Page = {
  cdp: Cdp
  evaluate: (expression: string) => Promise<unknown>
  navigate: (url: string) => Promise<void>
  setViewport: (width: number, height: number) => Promise<void>
  setMedia: (colorScheme: string | null) => Promise<void>
  act: (step: Step) => Promise<void>
  settle: () => Promise<void>
  screenshot: (path: string, maxHeight: number) => Promise<void>
  reset: () => Promise<void>
}

export type Step = { click: string } | { hover: string } | { focus: string } | { press: string } | { wait: number } | { waitFor: string }

// The audit measures a still page: animations and transitions jump to their end state.
const FREEZE_ID = 'inkline-freeze'
const FREEZE_CSS = '*,*::before,*::after{animation-duration:0s!important;animation-delay:0s!important;transition-duration:0s!important;transition-delay:0s!important;caret-color:transparent!important}'
const NAVIGATION_TIMEOUT = 30_000
const WAIT_FOR_TIMEOUT = 5_000
const POLL_INTERVAL = 100
const SETTLE_DELAY = 120

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

const evaluateWith = (cdp: Cdp) => async (expression: string): Promise<unknown> => {
  const response = await cdp.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })

  if (!isRecord(response)) throw new Error('Runtime.evaluate returned nothing')


  const exception = response['exceptionDetails']

  if (isRecord(exception)) {
    const thrown = exception['exception']
    const description = isRecord(thrown) ? thrown['description'] : undefined

    throw new Error(typeof description === 'string' ? description.replace(/^Error: /, '') : String(exception['text']))
  }

  const result = response['result']

  return isRecord(result) ? result['value'] : undefined
}

const isPoint = (value: unknown): value is { x: number; y: number } => isRecord(value) && typeof value['x'] === 'number' && typeof value['y'] === 'number'

const isSize = (value: unknown): value is { width: number; height: number } => isRecord(value) && typeof value['width'] === 'number' && typeof value['height'] === 'number'

const centerOf = (selector: string) => `(() => {
  const el = document.querySelector(${JSON.stringify(selector)})
  if (el === null) return null
  el.scrollIntoView({ block: 'center', inline: 'center' })
  const rect = el.getBoundingClientRect()
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
})()`

const pointAt = async (evaluate: Page['evaluate'], selector: string) => {
  const point = await evaluate(centerOf(selector))

  if (!isPoint(point)) throw new Error(`no element matches ${selector}`)


  return point
}

const waitFor = async (evaluate: Page['evaluate'], selector: string) => {
  for (let waited = 0; waited < WAIT_FOR_TIMEOUT; waited += POLL_INTERVAL) {
    if ((await evaluate(`document.querySelector(${JSON.stringify(selector)}) !== null`)) === true) return

    await sleep(POLL_INTERVAL)
  }

  throw new Error(`waitFor: ${selector} did not appear in ${String(WAIT_FOR_TIMEOUT)} ms`)
}

const mouse = async (cdp: Cdp, point: { x: number; y: number }, isClick: boolean) => {
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...point })

  if (!isClick) return

  await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', button: 'left', clickCount: 1, ...point })
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', button: 'left', clickCount: 1, ...point })
}

const focus = async (evaluate: Page['evaluate'], selector: string) => {
  await evaluate(`document.querySelector(${JSON.stringify(selector)})?.focus()`)
}

const actWith = (cdp: Cdp, evaluate: Page['evaluate']) => async (step: Step): Promise<void> => {
  if ('click' in step) return mouse(cdp, await pointAt(evaluate, step.click), true)

  if ('hover' in step) return mouse(cdp, await pointAt(evaluate, step.hover), false)

  if ('focus' in step) return focus(evaluate, step.focus)

  if ('wait' in step) return sleep(step.wait)

  if ('waitFor' in step) return waitFor(evaluate, step.waitFor)


  await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: step.press })
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: step.press })
}

const freeze = (evaluate: Page['evaluate']) =>
  evaluate(`(() => {
    if (document.getElementById('${FREEZE_ID}') !== null) return
    const style = document.createElement('style')
    style.id = '${FREEZE_ID}'
    style.textContent = ${JSON.stringify(FREEZE_CSS)}
    document.head.append(style)
  })()`)

const screenshotWith = (cdp: Cdp, evaluate: Page['evaluate']) => async (path: string, maxHeight: number) => {
  const size = await evaluate('({ width: document.documentElement.scrollWidth, height: document.documentElement.scrollHeight })')

  if (!isSize(size)) throw new Error('could not read the page size')

  const clip = { x: 0, y: 0, width: size.width, height: Math.min(size.height, maxHeight), scale: 1 }
  const response = await cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip })
  const data = isRecord(response) ? response['data'] : undefined

  if (typeof data !== 'string') throw new Error('Page.captureScreenshot returned no image')


  writeFileSync(path, Buffer.from(data, 'base64'))
}

const HTTP_ERROR = 400

// The HTTP status of a document response of the top frame: an iframe's document must not stand for the page.
// undefined when the event is another response; null when the document has no status (file://, about:).
export const mainDocumentStatus = (params: unknown, mainFrame: string): number | null | undefined => {
  const response = isRecord(params) ? params['response'] : undefined

  if (!isRecord(params) || params['type'] !== 'Document' || params['frameId'] !== mainFrame || !isRecord(response)) return undefined


  return typeof response['status'] === 'number' && response['status'] > 0 ? response['status'] : null
}

const mainFrameOf = async (cdp: Cdp) => {
  const tree = await cdp.send('Page.getFrameTree')
  const frameTree = isRecord(tree) ? tree['frameTree'] : undefined
  const frame = isRecord(frameTree) ? frameTree['frame'] : undefined
  const id = isRecord(frame) ? frame['id'] : undefined

  if (typeof id !== 'string') throw new Error('Page.getFrameTree returned no main frame')


  return id
}

// The status of the latest main document response; file:// and about: pages have none.
const watchDocumentStatus = (cdp: Cdp, mainFrame: string) => {
  const status: { last: number | null } = { last: null }

  cdp.on('Network.responseReceived', (params) => {
    const code = mainDocumentStatus(params, mainFrame)

    if (code === undefined) return

    status.last = code
  })

  return {
    read: () => status.last,
    reset: () => {
      status.last = null
    },
  }
}

// Navigating to the URL already open, with only a different #fragment, stays in the document and fires no load event: reload instead.
const load = async (cdp: Cdp, url: string) => {
  const response = await cdp.send('Page.navigate', { url })
  const errorText = isRecord(response) ? response['errorText'] : undefined

  if (typeof errorText === 'string' && errorText !== '') throw new Error(`cannot open ${url}: ${errorText}`)

  if (isRecord(response) && typeof response['loaderId'] === 'string') return


  await cdp.send('Page.reload', { ignoreCache: true })
}

// alert(), confirm() and "Leave site?" prompts would block every later call: accept them.
const acceptDialogs = (cdp: Cdp) =>
  cdp.on('Page.javascriptDialogOpening', () => {
    cdp.send('Page.handleJavaScriptDialog', { accept: true }).catch(() => undefined)
  })

// Phones get touch input, so (hover: none) and (pointer: coarse) styles apply as on a real phone.
const PHONE_WIDTH = 600

const emulateTouch = async (cdp: Cdp, isPhone: boolean) => {
  await cdp.send('Emulation.setTouchEmulationEnabled', isPhone ? { enabled: true, maxTouchPoints: 5 } : { enabled: false })
  await cdp.send('Emulation.setEmitTouchEventsForMouse', { enabled: isPhone, configuration: 'mobile' })
}

export const openPage = async (cdp: Cdp): Promise<Page> => {
  await Promise.all(['Page.enable', 'Runtime.enable', 'DOM.enable', 'Network.enable'].map((method) => cdp.send(method)))
  await cdp.send('CSS.enable')

  acceptDialogs(cdp)

  const evaluate = evaluateWith(cdp)

  const settle = async () => {
    await freeze(evaluate)
    await evaluate(`document.fonts.ready.then(() => new Promise((resolve) => setTimeout(resolve, ${String(SETTLE_DELAY)})))`)
  }

  const status = watchDocumentStatus(cdp, await mainFrameOf(cdp))

  const navigate = async (url: string) => {
    const loaded = cdp.once('Page.loadEventFired', NAVIGATION_TIMEOUT)

    status.reset()

    try {
      await load(cdp, url)
      await loaded.done
    } finally {
      loaded.cancel()
    }

    const code = status.read()

    // A login redirect still loads; an error page is not the screen being audited.
    if (code !== null && code >= HTTP_ERROR) throw new Error(`${url} answered HTTP ${String(code)}`)


    await settle()
  }

  return {
    cdp,
    evaluate,
    navigate,
    setViewport: async (width, height) => {
      await cdp.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: width < PHONE_WIDTH })
      await emulateTouch(cdp, width < PHONE_WIDTH)
    },
    setMedia: async (colorScheme) => {
      const features = [{ name: 'prefers-reduced-motion', value: 'reduce' }, ...(colorScheme === null ? [] : [{ name: 'prefers-color-scheme', value: colorScheme }])]

      await cdp.send('Emulation.setEmulatedMedia', { features })
    },
    act: actWith(cdp, evaluate),
    settle,
    screenshot: screenshotWith(cdp, evaluate),
    reset: async () => {
      await evaluate(`document.getElementById('${FREEZE_ID}')?.remove()`)
      await cdp.send('Emulation.clearDeviceMetricsOverride')
      await emulateTouch(cdp, false)
      await cdp.send('Emulation.setEmulatedMedia', { features: [] })
    },
  }
}

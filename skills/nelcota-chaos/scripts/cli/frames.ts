// Out-of-process frames: under site isolation a cross-site iframe is its own CDP target, and the page's Fetch
// domain never sees its requests. Auto-attach holds each new target at its start; a frame is handed over (the
// network guard installs itself there) and watched for frames of its own, then every target is let go.

import type { Cdp } from '../kit/cdp.ts'
import { isRecord } from '../kit/result.ts'

const AUTO_ATTACH = { autoAttach: true, waitForDebuggerOnStart: true, flatten: true }

type Attached = { sessionId: string; type: string }

export const readAttached = (params: unknown): Attached | null => {
  if (!isRecord(params) || typeof params['sessionId'] !== 'string') return null


  const info = params['targetInfo']

  return { sessionId: params['sessionId'], type: isRecord(info) && typeof info['type'] === 'string' ? info['type'] : '' }
}

type Adopt = (frame: Cdp) => Promise<void>

const attachUnder = async (root: Cdp, parent: Cdp, adopt: Adopt): Promise<void> => {
  parent.on('Target.attachedToTarget', (params) => {
    onAttached(root, params, adopt).catch(() => undefined)
  })
  await parent.send('Target.setAutoAttach', AUTO_ATTACH)
}

// A target that fails to set up still runs: a frame held paused forever would hang the page.
const onAttached = async (root: Cdp, params: unknown, adopt: Adopt) => {
  const attached = readAttached(params)

  if (attached === null) return


  const child = root.session(attached.sessionId)

  if (attached.type === 'iframe') await adopt(child).then(() => attachUnder(root, child, adopt)).catch(() => undefined)

  await child.send('Runtime.runIfWaitingForDebugger').catch(() => undefined)
}

export const watchFrames = (cdp: Cdp, adopt: Adopt) => attachUnder(cdp, cdp, adopt)

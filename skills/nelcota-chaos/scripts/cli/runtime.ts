// Runtime health from the browser itself: uncaught exceptions and rejections, console.error, hydration mismatches.
// Collected per run and turned into groups the same shape as the probe's.

import { FIXES } from '../probe/cause.ts'
import type { CauseKind, FindingKind, RawGroup, Severity } from '../probe/types.ts'
import type { Cdp } from '../kit/cdp.ts'
import { isRecord } from '../kit/result.ts'

type Entry = { kind: FindingKind; sev: Severity; cause: CauseKind; text: string }

const HYDRATION = /hydrat\w*.*(?:mismatch|failed|didn't match)|Hydration (?:node|text|children|class|style|attribute|completed)/i
const MAX_TEXT = 160

const firstLine = (text: string) => (text.split('\n')[0] ?? '').trim().slice(0, MAX_TEXT)

// A RemoteObject as console.log would print it: strings as they are, numbers, booleans and null too
// (console.error(404) is "404"), objects and NaN by their description.
const describeValue = (value: unknown) => {
  if (!isRecord(value)) return ''


  const raw = value['value']
  const description = value['description']

  if (typeof raw === 'string') return raw

  if (typeof description === 'string') return description

  if (typeof raw === 'number' || typeof raw === 'boolean' || raw === null) return String(raw)


  return value['type'] === 'undefined' ? 'undefined' : ''
}

const exceptionText = (params: unknown) => {
  const details = isRecord(params) ? params['exceptionDetails'] : undefined

  if (!isRecord(details)) return ''


  const described = describeValue(details['exception'])

  return firstLine(described === '' ? String(details['text']) : described)
}

const consoleText = (params: unknown) => {
  const args = isRecord(params) && Array.isArray(params['args']) ? params['args'] : []

  return firstLine(args.map(describeValue).join(' '))
}

const classify = (text: string, isUncaught: boolean): Entry => {
  if (HYDRATION.test(text)) return { kind: 'hydration', sev: 'critical', cause: 'hydration-mismatch', text }

  if (isUncaught) return { kind: 'runtime-error', sev: 'critical', cause: 'uncaught-error', text }


  return { kind: 'console-error', sev: 'warning', cause: 'logged-error', text }
}

export const watchRuntime = (cdp: Cdp) => {
  const entries: Entry[] = []

  cdp.on('Runtime.exceptionThrown', (params) => entries.push(classify(exceptionText(params), true)))
  cdp.on('Runtime.consoleAPICalled', (params) => {
    if (isRecord(params) && params['type'] === 'error') entries.push(classify(consoleText(params), false))
  })

  return {
    reset: () => {
      entries.length = 0
    },
    entries: () => [...entries],
  }
}

// Numbers, ids and URLs vary between runs: the same error must group across them.
const normalize = (text: string) => text.replace(/https?:\/\/\S+/g, '<url>').replace(/\d+/g, '#')

// A failing request already logs in the console; in the network failure scenarios only uncaught errors count.
export const runtimeGroups = (entries: readonly Entry[], expectsFailures: boolean): RawGroup[] => {
  const groups = new Map<string, RawGroup>()

  for (const entry of entries) {
    if (expectsFailures && entry.kind === 'console-error') continue

    const sig = normalize(entry.text)
    const key = `${entry.cause}|${sig}`
    const known = groups.get(key)

    if (known !== undefined) {
      known.n += 1

      continue
    }

    groups.set(key, { key, kinds: [entry.kind], sev: entry.sev, n: 1, els: [entry.text], cause: { kind: entry.cause, el: 'console', sig, is: entry.text, fix: FIXES[entry.cause] } })
  }

  return [...groups.values()]
}

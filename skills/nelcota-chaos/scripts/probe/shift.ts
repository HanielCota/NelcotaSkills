// Cumulative Layout Shift as web.dev defines it: layout-shift entries without recent input, grouped in session
// windows (under 1s apart, at most 5s long); CLS is the largest window. The element that moved most is reported.

import { boxOf, elementBox } from './geometry.ts'
import type { Finding } from './group.ts'
import type { Severity } from './types.ts'

export type Shift = { value: number; time: number; node: Element | null; area: number }

export const CLS_WARNING = 0.1
export const CLS_MAJOR = 0.25

const WINDOW_GAP = 1000
const WINDOW_LENGTH = 5000
// Buffered entries arrive in a callback, after the observer is created.
const COLLECT_DELAY = 60

type Window = { value: number; start: number; last: number; shifts: Shift[] }

const isSameWindow = (window: Window, shift: Shift) => shift.time - window.last < WINDOW_GAP && shift.time - window.start < WINDOW_LENGTH

const extend = (window: Window | null, shift: Shift): Window => {
  if (window === null || !isSameWindow(window, shift)) return { value: shift.value, start: shift.time, last: shift.time, shifts: [shift] }


  return { ...window, value: window.value + shift.value, last: shift.time, shifts: [...window.shifts, shift] }
}

// The session window with the largest total. Entries must be in time order.
export const worstWindow = (shifts: readonly Shift[]): Window | null => {
  let worst: Window | null = null
  let current: Window | null = null

  for (const shift of shifts) {
    const next: Window = extend(current, shift)

    current = next

    if (worst === null || next.value > worst.value) worst = next
  }

  return worst
}

type LayoutShiftSource = { node: Node | null; currentRect: DOMRectReadOnly }
type LayoutShiftEntry = PerformanceEntry & { value: number; hadRecentInput: boolean; sources: readonly LayoutShiftSource[] }

const isLayoutShift = (entry: PerformanceEntry): entry is LayoutShiftEntry => entry.entryType === 'layout-shift' && 'value' in entry && 'hadRecentInput' in entry

const largestSource = (entry: LayoutShiftEntry) => {
  const sources = entry.sources.filter((source) => source.node instanceof Element)
  const sorted = sources.sort((a, b) => b.currentRect.width * b.currentRect.height - a.currentRect.width * a.currentRect.height)
  const node = sorted[0]?.node

  return { node: node instanceof Element ? node : null, area: sorted[0] === undefined ? 0 : sorted[0].currentRect.width * sorted[0].currentRect.height }
}

export const collectShifts = () =>
  new Promise<Shift[]>((resolve) => {
    const shifts: Shift[] = []
    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (isLayoutShift(entry) && !entry.hadRecentInput) shifts.push({ value: entry.value, time: entry.startTime, ...largestSource(entry) })
      }
    })

    observer.observe({ type: 'layout-shift', buffered: true })
    setTimeout(() => {
      observer.disconnect()
      resolve(shifts.sort((a, b) => a.time - b.time))
    }, COLLECT_DELAY)
  })

// web.dev's bands: good up to 0.1, poor above 0.25, so the limits themselves still pass a band.
export const clsSeverity = (value: number): Severity | null => {
  if (value <= CLS_WARNING) return null


  return value > CLS_MAJOR ? 'major' : 'warning'
}

// The element that moved the most in the worst window, or the body when it is gone.
const movedElement = (worst: Window) => {
  const moved = [...worst.shifts].sort((a, b) => b.value * b.area - a.value * a.area)[0]?.node ?? null

  return moved?.isConnected === true ? moved : document.body
}

export const findLayoutShift = async (): Promise<Finding[]> => {
  const worst = worstWindow(await collectShifts())

  const sev = worst === null ? null : clsSeverity(worst.value)

  if (worst === null || sev === null) return []


  const el = movedElement(worst)

  return [{ kind: 'layout-shift', sev, el, box: el === document.body ? boxOf(new DOMRect()) : elementBox(el), cause: { kind: 'unreserved-space', el, is: `CLS ${worst.value.toFixed(3)}` }, metric: worst.value }]
}

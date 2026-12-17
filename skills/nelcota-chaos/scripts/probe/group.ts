// Findings in, root-cause groups out: one group per cause and component, however many elements it breaks.

import { FIXES, type CauseRef } from './cause.ts'
import { round, toPage } from './geometry.ts'
import { describe, signaturePath } from './selector.ts'
import { sourceOf } from './source.ts'
import type { Box, Cause, FindingKind, RawGroup, Severity } from './types.ts'

// box is in viewport coordinates at the time of the finding; page is set by findings kept across a scroll.
export type Finding = { kind: FindingKind; sev: Severity; el: Element; box: Box; page?: Box; cause: CauseRef; metric?: number; note?: string }

// A mark's box is in page coordinates, so the overlay lands on the element wherever the page scrolled since.
export type Mark = { key: string; box: Box; sev: Severity }

export const SEVERITY_RANK: Record<Severity, number> = { critical: 0, major: 1, warning: 2 }

const MAX_ELEMENTS = 3

type Pending = { kinds: Set<FindingKind>; sev: Severity; els: Set<Element>; cause: CauseRef; metric: number | null; note: string | null }

export const keyOf = (cause: CauseRef) => `${cause.kind}|${signaturePath(cause.el)}`

export const worse = (a: Severity, b: Severity) => (SEVERITY_RANK[a] <= SEVERITY_RANK[b] ? a : b)

const serializeCause = (ref: CauseRef): Cause => {
  const src = sourceOf(ref.el)

  return {
    kind: ref.kind,
    el: describe(ref.el),
    sig: signaturePath(ref.el),
    ...(ref.prop === undefined ? {} : { prop: ref.prop }),
    ...(ref.is === undefined ? {} : { is: ref.is }),
    fix: FIXES[ref.kind],
    ...(src === null ? {} : { src }),
  }
}

const add = (pending: Pending, finding: Finding) => {
  pending.kinds.add(finding.kind)
  pending.sev = worse(pending.sev, finding.sev)
  pending.els.add(finding.el)

  if (finding.metric !== undefined) pending.metric = Math.max(pending.metric ?? finding.metric, finding.metric)

  if (finding.note !== undefined) pending.note ??= finding.note
}

const toGroup = (key: string, pending: Pending): RawGroup => ({
  key,
  kinds: [...pending.kinds],
  sev: pending.sev,
  n: pending.els.size,
  els: [...pending.els].slice(0, MAX_ELEMENTS).map(describe),
  cause: serializeCause(pending.cause),
  ...(pending.metric === null ? {} : { metric: round(pending.metric) }),
  ...(pending.note === null ? {} : { note: pending.note }),
})

export const groupFindings = (findings: readonly Finding[]) => {
  const pending = new Map<string, Pending>()
  const marks: Mark[] = []

  for (const finding of findings) {
    const key = keyOf(finding.cause)
    const known = pending.get(key) ?? { kinds: new Set(), sev: finding.sev, els: new Set(), cause: finding.cause, metric: null, note: null }

    add(known, finding)
    pending.set(key, known)
    marks.push({ key, box: finding.page ?? toPage(finding.box), sev: finding.sev })
  }

  const groups = [...pending].map(([key, value]) => toGroup(key, value))
  const causes = new Map([...pending].map(([key, value]) => [key, value.cause.el]))

  groups.sort((a, b) => (a.sev === b.sev ? b.n - a.n : SEVERITY_RANK[a.sev] - SEVERITY_RANK[b.sev]))

  return { groups, marks, causes }
}

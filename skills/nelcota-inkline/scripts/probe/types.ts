// Types shared by the probe and the CLI. Types only: nothing here reaches the page.

import type { Box } from './geometry.ts'

export type Axis = 'icon-x' | 'label-x' | 'label-end' | 'trail-x' | 'center-y' | 'box-center'

export type Severity = 'miss' | 'warn' | 'optical'

// Where the fix belongs, from the widest to the narrowest change.
export type Fix = 'token' | 'container' | 'component' | 'local'

export type Scale = { base: number | null; src: string }

export type ProbeOptions = {
  scope: string
  ignore: string[]
  subpixel: number
  miss: number
  window: number
  overlay: boolean
}

export type Item = { el: Element; kind: 'icon' | 'text'; region: Element | null }

// box: what the overlay draws for the sample, measured once with its value.
export type Sample = { axis: Axis; el: Element; value: number; region: Element | null; box: Box }

export type Cause = {
  el: string
  sig: string
  prop: string
  is: string
  peers: string
  partial?: true
  offScale?: true
  rule?: string
  css?: string
  at?: string
  token?: string
}

// One element off its axis, already serializable apart from the element keys.
export type Finding = {
  axis: Axis
  sev: Severity
  delta: number
  el: string
  elKey: number
  sig: string
  region: string
  size: number
  cause: Cause | null
  causeKey: number | null
  fix: Fix
  src: string | null
  hint: string | null
}

export type Cluster = {
  id: string
  sev: Severity
  axes: Axis[]
  delta: number
  n: number
  of: number
  region: string
  els: string[]
  cause: Cause | null
  fix: Fix
  src: string | null
  hint: string | null
  key: number
}

export type Summary = { miss: number; warn: number; optical: number; ok: number; ambiguous: number; clusters: number; capped?: boolean }

// items: how many icons and texts were found, judged or not; zero means there was nothing to audit.
export type ProbeResult = { v: 1; scale: Scale; sum: Summary; clusters: Cluster[]; items: number }

export type Mark = { box: Box; tone: 'ok' | Severity; key: number | null }

export type Guide = { x1: number; y1: number; x2: number; y2: number }

// What the checks hand to the clustering and to the overlay.
export type CheckOutput = { findings: Finding[]; ok: number; ambiguous: number; marks: Mark[]; guides: Guide[] }

export type CheckContext = { options: ProbeOptions; scale: Scale; keyOf: (el: Element) => number }

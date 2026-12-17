// Turns one measured deviation into a serializable finding, with its culprit, fix level and source.

import { fixLevel, type Culprit } from './cause.ts'
import { round2 } from './geometry.ts'
import { describe, signature } from './selector.ts'
import { sourceOf } from './source.ts'
import type { Axis, CheckContext, Finding, Severity } from './types.ts'
import { regionOf } from './walk.ts'

export type Deviation = {
  axis: Axis
  sev: Severity
  delta: number
  el: Element
  size: number
  culprit: Culprit | null
  hint: string | null
}

export const regionName = (el: Element) => {
  const region = regionOf(el)

  return region === null ? 'page' : describe(region)
}

const fixOf = (culprit: Culprit | null) => {
  if (culprit === null || culprit.cause.prop === 'artwork') return 'local'


  return fixLevel(culprit.el, culprit.cause.prop)
}

export const makeFinding = (deviation: Deviation, context: CheckContext): Finding => {
  const { culprit, el } = deviation
  const causeEl = culprit?.el ?? null

  return {
    axis: deviation.axis,
    sev: deviation.sev,
    delta: round2(deviation.delta),
    el: describe(el),
    elKey: context.keyOf(el),
    sig: signature(el),
    region: regionName(el),
    size: deviation.size,
    cause: culprit?.cause ?? null,
    causeKey: causeEl === null ? null : context.keyOf(causeEl),
    fix: fixOf(culprit),
    src: sourceOf(causeEl ?? el),
    hint: deviation.hint,
  }
}

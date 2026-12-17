import { expect, test } from 'bun:test'

import {
  buildClusters,
  groupKey,
} from '../../../../skills/nelcota-inkline/scripts/probe/cluster.ts'
import type { Cause, Finding } from '../../../../skills/nelcota-inkline/scripts/probe/types.ts'

const activeBorder: Cause = {
  el: 'a.nav-item.is-active',
  sig: 'a.nav-item',
  prop: 'border-left-width',
  is: '3px',
  peers: '0px',
}

const finding = (overrides: Partial<Finding>): Finding => ({
  axis: 'label-x',
  sev: 'miss',
  delta: 3,
  el: 'span.nav-label',
  elKey: 1,
  sig: 'span.nav-label',
  region: 'aside.sidebar',
  size: 8,
  cause: null,
  causeKey: null,
  fix: 'local',
  src: null,
  hint: null,
  ...overrides,
})

test('findings with the same culprit style become one cluster, across axes', () => {
  const { clusters, labels } = buildClusters([
    finding({
      axis: 'icon-x',
      el: 'svg',
      elKey: 1,
      cause: activeBorder,
      causeKey: 9,
      fix: 'component',
    }),
    finding({
      axis: 'label-x',
      el: 'span.nav-label',
      elKey: 2,
      cause: activeBorder,
      causeKey: 9,
      fix: 'component',
    }),
  ])

  expect(clusters).toHaveLength(1)
  expect(clusters[0]).toMatchObject({
    id: 'C1',
    axes: ['icon-x', 'label-x'],
    n: 1,
    of: 8,
    fix: 'component',
    key: 9,
  })
  expect(labels.get(1)).toBe('C1')
  expect(labels.get(2)).toBe('C1')
})

test('instances of one component with the same culprit count once each', () => {
  const header: Cause = { el: 'th', sig: 'th', prop: 'padding-left', is: '12px', peers: '16px' }
  const { clusters } = buildClusters(
    [1, 2, 3].map((key) =>
      finding({ delta: -4, elKey: key, cause: header, causeKey: key + 10 }),
    ),
  )

  expect(clusters[0]?.n).toBe(3)
})

test('misses come first, then the clusters that move the most elements', () => {
  const { clusters } = buildClusters([
    finding({ sev: 'warn', delta: 1, elKey: 1, sig: 'a' }),
    finding({ sev: 'miss', delta: 2, elKey: 2, sig: 'b' }),
    finding({ sev: 'optical', delta: 1.3, elKey: 3, sig: 'c', axis: 'box-center' }),
    finding({ sev: 'miss', delta: 2, elKey: 4, sig: 'd', cause: activeBorder, causeKey: 5 }),
    finding({ sev: 'miss', delta: 2, elKey: 6, sig: 'd', cause: activeBorder, causeKey: 7 }),
  ])

  expect(clusters.map((cluster) => [cluster.sev, cluster.n])).toEqual([
    ['miss', 2],
    ['miss', 1],
    ['warn', 1],
    ['optical', 1],
  ])
})

test('without a culprit, findings group by axis, region, rounded delta and signature', () => {
  expect(groupKey(finding({ delta: 2.2 }))).toBe(groupKey(finding({ delta: 1.9, elKey: 2 })))
  expect(groupKey(finding({ delta: 2 }))).not.toBe(groupKey(finding({ delta: 3 })))
})

test('an element in two clusters keeps the higher-priority cluster label', () => {
  const { clusters, labels } = buildClusters([
    finding({ sev: 'warn', delta: 1, elKey: 7, sig: 'a' }),
    finding({ sev: 'miss', delta: 4, elKey: 7, sig: 'b' }),
  ])

  expect(clusters.map((cluster) => [cluster.id, cluster.sev])).toEqual([
    ['C1', 'miss'],
    ['C2', 'warn'],
  ])
  expect(labels.get(7)).toBe('C1')
})

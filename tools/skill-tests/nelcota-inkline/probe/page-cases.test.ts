// The probe in a real Chromium on the pages that used to fool it: hidden and clipped content, labels centered by
// their parent, mixed fonts on one line, reversed rows, row spans, grid boxes and the tab left to the user.
// One browser runs every case (page-runner.ts). Skipped without a Chromium.

import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { findBrowser } from '#skills/nelcota-inkline/scripts/kit/browser.ts'
import { isRecord } from '#skills/nelcota-inkline/scripts/kit/result.ts'
import type { Cluster, ProbeResult } from '#skills/nelcota-inkline/scripts/probe/types.ts'

import type { PageCase } from './page-runner.ts'

const RUNNER = fileURLToPath(new URL('page-runner.ts', import.meta.url))
const CLI = fileURLToPath(
  new URL('../../../../skills/nelcota-inkline/scripts/inkline.ts', import.meta.url),
)
const TIMEOUT = 120_000

const doc = (body: string, head = '') =>
  `<!doctype html><html><head><meta name="viewport" content="width=device-width"><style>body{margin:0;font:14px/20px sans-serif}${head}</style></head><body>${body}</body></html>`

const square =
  '<svg width="16" height="16" viewBox="0 0 16 16"><rect x="2" y="2" width="12" height="12" fill="black"/></svg>'

const check = (style: string) =>
  `<svg width="16" height="16" viewBox="0 0 16 16" style="${style}"><path d="M3 8l3 3 7-7" stroke="white" fill="none" stroke-width="2"/></svg>`

const small =
  '<svg width="12" height="12" viewBox="0 0 12 12"><rect width="12" height="12"/></svg>'

const page = (name: string, body: string, head = ''): PageCase => ({
  name,
  html: doc(body, head),
  width: 1000,
  height: 800,
  action: 'probe',
})

const swatch = (color: string, isChosen: boolean) =>
  `<button class="swatch" style="display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border:0;padding:0;margin:4px;background:${color}">${check(isChosen ? '' : 'display:none')}</button>`

const trailingRow = (margin: number, index: number) =>
  `<a class="row" style="display:flex;justify-content:space-between;width:260px;margin:6px"><span class="lbl">Thread ${String(index)}</span><span class="meta" style="margin-right:${String(margin)}px">${small} ${String(index + 3)}</span></a>`

const CASES: PageCase[] = [
  page(
    'hidden-icon',
    `<main><p>Color</p>${swatch('red', true)}${swatch('blue', false)}${swatch('green', false)}</main>`,
  ),
  page(
    'collapsed-panel',
    `<main><h2>FAQ</h2><div style="height:0;overflow:hidden">${[0, 0, 0, 3].map((pad, index) => `<p style="margin:4px 0;padding-left:${String(pad)}px">Hidden item ${String(index)}</p>`).join('')}</div><p>Visible text</p></main>`,
  ),
  page(
    'centered-span',
    `<main>${['Save', 'Send', 'Save', 'Send', 'Sort'].map((label) => `<a class="btn"><span>${label}</span></a>`).join('')}</main>`,
    '.btn{display:flex;justify-content:center;width:240px;padding:8px 0;margin:8px;border:1px solid #ccc;background:#fff}',
  ),
  page(
    'mixed-font-row',
    `<main style="width:400px">${[0, 0, 0, 6].map((margin, index) => `<div class="row" style="display:flex;gap:8px;margin:8px"><span style="margin-top:${String(margin)}px;display:block">${square}</span><span>Total <b style="font-size:16px">${String(index)}</b> items</span></div>`).join('')}</main>`,
  ),
  page('trailing-icon-count', `<nav>${[0, 0, 0, 4].map(trailingRow).join('')}</nav>`),
  page(
    'row-reverse',
    `<main>${['A', 'B', 'C', 'D'].map((letter, index) => `<div class="row" style="display:flex;flex-direction:row-reverse;justify-content:space-between;width:300px;margin:6px"><span class="count">${String(index + 1)}</span><span class="lbl" style="padding-left:${index === 3 ? '3' : '0'}px">Label ${letter}</span></div>`).join('')}</main>`,
  ),
  page(
    'rowspan',
    `<table style="border-collapse:collapse"><tbody>
      <tr><td rowspan="2" style="padding-left:8px;width:120px">Group</td><td style="padding-left:8px">Alpha</td></tr>
      <tr><td style="padding-left:11px">Beta</td></tr>
      <tr><td style="padding-left:8px">X</td><td style="padding-left:8px">Gamma</td></tr>
      <tr><td style="padding-left:8px">Y</td><td style="padding-left:8px">Delta</td></tr>
    </tbody></table>`,
  ),
  page(
    'inset-auto',
    `<nav><ul style="list-style:none;padding:0;margin:0">${[0, 1, 2, 3].map((index) => (index === 3 ? '<li class="it" style="padding-left:2px"><a class="lk" style="position:relative;left:0;margin-left:1px">Item 3</a></li>' : `<li class="it"><a class="lk">Item ${String(index)}</a></li>`)).join('')}</ul></nav>`,
  ),
  page(
    'grid-items',
    `<button class="b" style="display:grid;place-items:center;width:32px;height:32px;padding:0;border:1px solid #888;background:#eee">${square.replace('<svg ', '<svg style="margin-left:6px" ')}</button>`,
  ),
  page(
    'grid-content',
    `<button class="b" style="display:grid;place-content:center;width:32px;height:32px;padding:0;border:1px solid #888;background:#eee">${square.replace('<svg ', '<svg style="display:block;margin-top:6px" ')}</button>`,
  ),
  page(
    'contents-text',
    `<nav>${[0, 0, 0, 3].map((pad, index) => `<div style="padding-left:${String(pad)}px"><span style="display:contents">Item ${String(index)}</span></div>`).join('')}</nav>`,
  ),
  {
    name: 'phone-hover',
    html: doc(
      '<nav class="desk"><a class="item">Menu</a></nav><p>Body</p>',
      '@media (max-width:599px){.desk{display:none}}',
    ),
    width: 390,
    height: 844,
    action: 'hover',
    target: '.desk .item',
  },
  {
    name: 'overlay-restored',
    html: doc(
      `<main>${[0, 0, 0, 3].map((pad, index) => `<p id="p${String(index)}" style="margin:4px auto;max-width:300px;padding-left:${String(pad)}px">Item ${String(index)}</p>`).join('')}</main>`,
    ),
    width: 390,
    height: 844,
    action: 'overlay',
    target: '#p3',
  },
]

const work = mkdtempSync(join(tmpdir(), 'inkline-cases-'))
const results = new Map<string, unknown>()

beforeAll(() => {
  if (findBrowser(null) === null) return

  const file = join(work, 'cases.json')

  writeFileSync(file, JSON.stringify(CASES))

  const run = spawnSync(process.execPath, [RUNNER, file], {
    encoding: 'utf8',
    timeout: TIMEOUT,
  })
  const parsed: unknown = JSON.parse(run.stdout === '' ? '{}' : run.stdout)

  if (!isRecord(parsed)) throw new Error(`the runner printed no results: ${run.stderr}`)

  for (const [name, value] of Object.entries(parsed)) results.set(name, value)
}, TIMEOUT)

afterAll(() => {
  rmSync(work, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 })
})

const isProbeResult = (value: unknown): value is ProbeResult =>
  isRecord(value) && isRecord(value['sum']) && Array.isArray(value['clusters'])

const resultOf = (name: string) => {
  const value = results.get(name)

  if (!isProbeResult(value)) throw new Error(`case ${name} returned no probe result`)

  return value
}

const clustersOn = (name: string, axis: Cluster['axes'][number]) =>
  resultOf(name).clusters.filter((cluster) => cluster.axes.includes(axis))

const hasBrowser = findBrowser(null) !== null

describe.skipIf(!hasBrowser)('the probe skips what is not drawn or not a line', () => {
  test('an icon hidden in its box (an unchosen swatch) is not measured at the corner of the page', () => {
    expect(clustersOn('hidden-icon', 'box-center')).toEqual([])
  })

  test('content clipped away by a collapsed panel is not measured', () => {
    expect(resultOf('collapsed-panel').sum.miss).toBe(0)
  })

  test('a label wrapped in a span and centered by its flex parent is skipped like centered text', () => {
    expect(resultOf('centered-span').sum.miss).toBe(0)
  })
})

describe.skipIf(!hasBrowser)('the probe reads lines as they are drawn', () => {
  test('a bold word of another size does not make a one-line label read as two lines', () => {
    expect(
      clustersOn('mixed-font-row', 'center-y').some(
        (cluster) => cluster.sev === 'miss' && cluster.delta >= 4,
      ),
    ).toBe(true)
  })

  test('a trailing count with an icon is still trailing, with its cause', () => {
    const [cluster] = clustersOn('trailing-icon-count', 'trail-x')

    expect(cluster?.delta).toBe(-4)
    expect(cluster?.cause?.prop).toBe('margin-right')
    expect(clustersOn('trailing-icon-count', 'icon-x')).toEqual([])
  })

  test('in a reversed row the trailing item is the one drawn last, and the label is still checked', () => {
    const [cluster] = clustersOn('row-reverse', 'label-x')

    expect(cluster?.delta).toBe(3)
    expect(cluster?.els[0]).toContain('span.lbl')
  })

  test('a cell after a rowspan is compared with the column it sits in', () => {
    const [cluster] = clustersOn('rowspan', 'label-x')

    expect(cluster?.delta).toBe(3)
  })

  test('left: 0 against left: auto moves nothing and is never the cause', () => {
    const [cluster] = clustersOn('inset-auto', 'label-x')

    expect(cluster?.cause?.prop).toBe('padding-left')
  })
})

describe.skipIf(!hasBrowser)('the probe finds the cause and leaves the tab as it was', () => {
  test('a grid box that centers its icon blames the icon margin, not the alignment', () => {
    expect(clustersOn('grid-items', 'box-center')[0]?.cause?.prop).toBe('margin-left')
    expect(clustersOn('grid-content', 'box-center')[0]?.cause?.prop).toBe('margin-top')
  })

  test('the words of a display: contents element are measured', () => {
    const [cluster] = clustersOn('contents-text', 'label-x')

    expect(resultOf('contents-text').items).toBe(4)
    expect(cluster?.delta).toBe(3)
  })

  test('a hover step does nothing on a phone, even when its target is hidden there', () => {
    expect(results.get('phone-hover')).toBe('done')
  })

  test('--overlay is drawn again for the tab as the user sees it once the viewport is restored', () => {
    const value = results.get('overlay-restored')

    if (
      !isRecord(value) ||
      typeof value['mark'] !== 'number' ||
      typeof value['el'] !== 'number'
    ) {
      throw new Error('no overlay position')
    }

    // The mark outlines the label's ink, 3px into its padded box.
    expect(Math.abs(value['mark'] - value['el'] - 3)).toBeLessThan(1)
  })

  test(
    'a selector the browser cannot parse is a usage error (exit 2), found before any run',
    () => {
      const file = join(work, 'plain.html')

      writeFileSync(file, doc('<p>One</p><p>Two</p><p>Three</p>'))

      const run = spawnSync(
        process.execPath,
        [CLI, 'audit', file, '--scope', 'main[', '--no-shots', '--out', join(work, 'out')],
        { encoding: 'utf8', timeout: TIMEOUT },
      )

      expect(run.status).toBe(2)
      expect(run.stderr).toContain('not a valid CSS selector: main[')
    },
    TIMEOUT,
  )
})
